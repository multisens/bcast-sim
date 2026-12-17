import path from 'path';
import { z } from 'zod';
import { streamDeclarationSchema } from '../media';
import {
    applicationDeclarationSchema, carouselDeclarationSchema, channelDeclarationSchema, privacyDeclarationSchema,
    serviceDeclarationSchema,
} from '../modules/emission';

// JSON Schema of each declaration of an emission folder, derived from the
// schemas the simulator applies. fileMatch is the glob, relative to the
// emission folder, an editor uses to apply the schema.

export type DeclarationSchema = {
    file: string;
    fileMatch: string;
    schema: z.ZodType;
};

export const DECLARATION_SCHEMAS: DeclarationSchema[] = [
    { file: 'canal.schema.json', fileMatch: 'canais/*.json', schema: channelDeclarationSchema },
    { file: 'servico.schema.json', fileMatch: 'servicos/*/servico.json', schema: serviceDeclarationSchema },
    { file: 'aplicacao.schema.json', fileMatch: 'servicos/*/aplicacao.json', schema: applicationDeclarationSchema },
    { file: 'carrossel.schema.json', fileMatch: 'servicos/*/carrossel.json', schema: carouselDeclarationSchema },
    { file: 'privacidade.schema.json', fileMatch: 'servicos/*/privacidade.json', schema: privacyDeclarationSchema },
    { file: 'fluxo.schema.json', fileMatch: 'servicos/*/fluxos/*.json', schema: streamDeclarationSchema },
];

// schemas/, at the root of the repository.
export const SCHEMAS_DIR = path.join(__dirname, '..', '..', 'schemas');

const JSON_SCHEMA_TARGET = 'draft-7';
const JSON_INDENT = 4;

// The text of the JSON Schema file of a declaration, as the input the author
// writes: a field with a default is optional.
export function jsonSchemaText(declaration: DeclarationSchema): string {
    const schema = z.toJSONSchema(declaration.schema, { io: 'input', target: JSON_SCHEMA_TARGET });
    return `${JSON.stringify(schema, null, JSON_INDENT)}\n`;
}
