import Ajv2020 from 'ajv/dist/2020'
import type { SaveV1 } from './generated/save-v1'
import schema from './save-v1.schema.json'

export const matchesSaveV1 = new Ajv2020({ strict: true, ownProperties: true }).compile<SaveV1>(schema)
