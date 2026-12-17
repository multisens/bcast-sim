import fs from 'fs';
import path from 'path';
import logger from '../logger';
import { DECLARATION_SCHEMAS, SCHEMAS_DIR, jsonSchemaText } from './schemas';

// Writes the JSON Schema of each declaration to schemas/, at the root of the
// repository.

function main(): void {
    fs.mkdirSync(SCHEMAS_DIR, { recursive: true });
    for (const declaration of DECLARATION_SCHEMAS) {
        const target = path.join(SCHEMAS_DIR, declaration.file);
        fs.writeFileSync(target, jsonSchemaText(declaration));
        logger.info(`${declaration.file} written, for ${declaration.fileMatch}`);
    }
}

try {
    main();
}
catch (error) {
    logger.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
}
