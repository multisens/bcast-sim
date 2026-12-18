import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { test } from 'node:test';
import { DECLARATION_SCHEMAS, SCHEMAS_DIR, jsonSchemaText } from '../src/validate/schemas';
import { validateEmission } from '../src/validate/validate';

const EXAMPLE_DIR = path.join(__dirname, '..', 'example');

function exampleCopy(): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'validate-'));
    fs.cpSync(EXAMPLE_DIR, dir, { recursive: true });
    return dir;
}

test('the example emission folder has no refusals', () => {
    const validation = validateEmission(EXAMPLE_DIR);
    assert.deepEqual(validation.refusals, []);
    assert.deepEqual(validation.channels, [10]);
    assert.deepEqual(validation.services, [1001, 1002, 1003, 1004]);
});

test('an unknown field in a channel declaration is refused', () => {
    const dir = exampleCopy();
    const channelFile = path.join(dir, 'canais', '10.json');
    const channel = JSON.parse(fs.readFileSync(channelFile, 'utf8'));
    fs.writeFileSync(channelFile, JSON.stringify({ ...channel, bandwith: 6 }));
    const validation = validateEmission(dir);
    assert.deepEqual(validation.channels, []);
    assert.ok(validation.refusals.some((refusal) => refusal.source.endsWith('10.json')));
});

test('a rule across declarations is refused', () => {
    const dir = exampleCopy();
    const applicationFile = path.join(dir, 'servicos', '1002', 'aplicacao.json');
    const entries = JSON.parse(fs.readFileSync(applicationFile, 'utf8'));
    entries[0].bcastEntryPackageUrl = 'missing.pkg';
    fs.writeFileSync(applicationFile, JSON.stringify(entries));
    const validation = validateEmission(dir);
    assert.ok(!validation.services.includes(1002));
    assert.ok(validation.refusals.length > 0);
});

test('the JSON Schemas in schemas/ match the declaration schemas', () => {
    for (const declaration of DECLARATION_SCHEMAS) {
        const committed = fs.readFileSync(path.join(SCHEMAS_DIR, declaration.file), 'utf8');
        assert.equal(committed, jsonSchemaText(declaration),
            `${declaration.file} is out of date; run npm run export-schemas`);
    }
});
