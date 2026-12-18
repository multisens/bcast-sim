import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { test } from 'node:test';
import { buildEntryPackage, stsidSchema } from '../src/modules/emission';
import {
    APP_CONTEXT_ID, SERVICE_ID, applicationDeclaration, carouselDeclaration, load, serviceDirOf, writeEmission,
    writeJson,
} from './helpers/emission-fixtures';

const PACKAGE_LOCATION = 'app.pkg';
const OTHER_CONTEXT_ID = 'urn:sbtvd:app:1001:other';
const LIVE_INIT_LOCATION = 'live/video/init.mp4';

test('an entry package is the files of its folder, a part per file with a relative Content-Location', () => {
    const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pkg-')), PACKAGE_LOCATION);
    fs.mkdirSync(path.join(dir, 'js'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), '<p>ola</p>');
    fs.writeFileSync(path.join(dir, 'js', 'app.js'), 'run();');
    fs.writeFileSync(path.join(dir, 'logo.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]));
    fs.writeFileSync(path.join(dir, '.hidden'), 'x');

    const built = buildEntryPackage(dir);
    const boundary = /boundary=(\S+)$/.exec(built.contentType)?.[1];
    assert.ok(built.contentType.startsWith('multipart/related; type="text/html"'));
    assert.ok(boundary !== undefined);
    const text = built.body.toString('latin1');
    const locations = [...text.matchAll(/Content-Location: (\S+)/g)].map((match) => match[1]);
    assert.deepEqual(locations, ['index.html', 'js/app.js', 'logo.png']);
    assert.match(text, /Content-Type: text\/javascript\r\nContent-Location: js\/app\.js/);
    assert.ok(built.body.includes(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a])));
    assert.ok(text.endsWith(`--${boundary}--\r\n`));
    assert.deepEqual(buildEntryPackage(dir).body, built.body);
});

test('the NCL files of an entry package have the media types of NCL (ABNT NBR 25608, A.3.5, Table A.20)', () => {
    const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pkg-')), PACKAGE_LOCATION);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'main.ncl'), '<ncl/>');
    fs.writeFileSync(path.join(dir, 'clock.lua'), 'return 1');
    fs.writeFileSync(path.join(dir, 'museum.ncl360'), '<ncl360/>');

    const built = buildEntryPackage(dir);
    const text = built.body.toString('latin1');
    assert.match(text, /Content-Type: application\/x-ginga-NCLua\r\nContent-Location: clock\.lua/);
    assert.match(text, /Content-Type: application\/x-ginga-NCL\r\nContent-Location: main\.ncl/);
    assert.match(text, /Content-Type: application\/x-ncl360\r\nContent-Location: museum\.ncl360/);
});

test('a carousel entry package must be a folder with files', () => {
    const emissionDir = writeEmission();
    const serviceDir = serviceDirOf(emissionDir);
    const carousel = carouselDeclaration();
    const flows = carousel.flows as Record<string, unknown>[];
    (flows[0].files as Record<string, unknown>[]).push({ contentLocation: PACKAGE_LOCATION,
        contentType: 'multipart/related' });
    writeJson(path.join(serviceDir, 'carrossel.json'), carousel, 1);
    assert.equal(load(emissionDir).load.services.has(SERVICE_ID), false);

    fs.mkdirSync(path.join(serviceDir, 'arquivos', PACKAGE_LOCATION));
    fs.writeFileSync(path.join(serviceDir, 'arquivos', PACKAGE_LOCATION, 'index.html'), '<p>ola</p>');
    const service = load(emissionDir).load.services.get(SERVICE_ID);
    assert.deepEqual([...(service?.entryPackages ?? [])], [PACKAGE_LOCATION]);
});

test('the S-TSID adds the appContextId of each entry to the flows of its lctTSIRef (ABNT NBR 25608, 10.1)', () => {
    const emissionDir = writeEmission();
    const serviceDir = serviceDirOf(emissionDir);
    const application = applicationDeclaration();
    application.push({ ...application[0], appContextId: OTHER_CONTEXT_ID, appId: OTHER_CONTEXT_ID,
        lctTSIRef: [10, 11] });
    writeJson(path.join(serviceDir, 'aplicacao.json'), application, 1);
    const service = load(emissionDir).load.services.get(SERVICE_ID);
    const stsid = stsidSchema.parse(service?.fragments.get('stsid')?.content);
    const lists = stsid.RS[0].LS.map((flow) => flow.SrcFlow.EFDT['FDT-Instance'].appContextIdList);
    assert.deepEqual(lists, [[APP_CONTEXT_ID, OTHER_CONTEXT_ID], [OTHER_CONTEXT_ID]]);
});

test('every File of the S-TSID has the size of its file as Transfer-Length (ATSC A/331, A.3.3.2.3)', () => {
    const emissionDir = writeEmission();
    const serviceDir = serviceDirOf(emissionDir);
    const carousel = carouselDeclaration();
    const flows = carousel.flows as Record<string, unknown>[];
    (flows[0].files as Record<string, unknown>[]).push({ contentLocation: PACKAGE_LOCATION,
        contentType: 'multipart/related' });
    writeJson(path.join(serviceDir, 'carrossel.json'), carousel, 1);
    const packageDir = path.join(serviceDir, 'arquivos', PACKAGE_LOCATION);
    fs.mkdirSync(packageDir);
    fs.writeFileSync(path.join(packageDir, 'index.html'), '<p>ola</p>');

    const service = load(emissionDir).load.services.get(SERVICE_ID);
    const stsid = stsidSchema.parse(service?.fragments.get('stsid')?.content);
    const files = stsid.RS[0].LS.flatMap((flow) => flow.SrcFlow.EFDT['FDT-Instance'].File);
    const sizeOf = (location: string): number => {
        if (location === PACKAGE_LOCATION) {
            return buildEntryPackage(packageDir).body.length;
        }
        if (location === LIVE_INIT_LOCATION) {
            return fs.statSync(path.join(serviceDir, 'segmentos', 'video', 'init.mp4')).size;
        }
        return fs.statSync(path.join(serviceDir, 'arquivos', location)).size;
    };
    for (const file of files) {
        const location = file['Content-Location'];
        assert.equal(file['Transfer-Length'], sizeOf(location), location);
        assert.equal(file['Content-Length'], sizeOf(location), location);
    }
    assert.ok(files.some((file) => file['Content-Location'] === LIVE_INIT_LOCATION));
});
