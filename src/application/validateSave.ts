import type { SaveV1 } from '../contracts/generated/save-v1'
import { matchesSaveV1 } from '../contracts/save'
import { validateTank, type Catalog } from '../domain/tank/validate'

type ValidationResult =
  | { ok: true, value: SaveV1 }
  | { ok: false, rejectAt: 'schema' | 'domain', message: string }

export function validateSaveV1(input: unknown, catalog: Catalog): ValidationResult {
  if (!matchesSaveV1(input)) {
    const path = matchesSaveV1.errors?.[0].instancePath || '/'
    return { ok: false, rejectAt: 'schema', message: `저장 형식이 올바르지 않습니다. (${path})` }
  }
  try {
    validateTank(input.tank, catalog)
    return { ok: true, value: input }
  } catch (error) {
    if (!(error instanceof RangeError)) throw error
    return { ok: false, rejectAt: 'domain', message: error.message }
  }
}
