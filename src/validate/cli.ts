import fs from 'fs';
import { parseArgs } from 'util';
import logger from '../logger';
import { validateEmission } from './validate';

// Emission folder check: lists what the simulator would refuse, and exits
// with 1 when anything is refused.

const USAGE = 'usage: validate <emission folder, with canais/ and servicos/>';

function main(): void {
    const emissionDir = readEmissionDir(process.argv.slice(2));
    const validation = validateEmission(emissionDir);
    for (const refusal of validation.refusals) {
        logger.error(`refused (${refusal.source}): ${refusal.reason}`);
    }
    logger.info(`channels accepted: ${listOf(validation.channels)}`);
    logger.info(`services accepted: ${listOf(validation.services)}`);
    logger.info(`streams accepted: ${listOf(validation.streams)}`);
    if (validation.refusals.length > 0) {
        logger.error(`${validation.refusals.length} refusal(s) in ${emissionDir}`);
        process.exitCode = 1;
        return;
    }
    logger.info(`${emissionDir}: no refusals`);
}

function readEmissionDir(args: string[]): string {
    const { positionals } = parseArgs({ args, options: {}, allowPositionals: true, strict: true });
    if (positionals.length !== 1) {
        throw new Error(USAGE);
    }
    const emissionDir = positionals[0];
    if (!fs.existsSync(emissionDir) || !fs.statSync(emissionDir).isDirectory()) {
        throw new Error(`'${emissionDir}' is not a directory\n${USAGE}`);
    }
    return emissionDir;
}

function listOf(items: (number | string)[]): string {
    return items.length === 0 ? 'none' : items.join(', ');
}

try {
    main();
}
catch (error) {
    logger.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
}
