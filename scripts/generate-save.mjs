import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { argv } from 'node:process'
import { compile } from 'json-schema-to-typescript'
import schema from '../src/contracts/save-v1.schema.json' with { type: 'json' }

const output = 'src/contracts/generated/save-v1.ts'
const source = await compile({ ...schema, title: 'SaveV1' }, 'SaveV1', {
  bannerComment: '// save-v1.schema.json에서 자동 생성합니다. 변경 후 npm run generate:save를 실행하세요.',
  style: { semi: false, singleQuote: true },
})

if (argv.includes('--check')) {
  if (readFileSync(output, 'utf8') !== source) {
    throw new Error('저장 스키마와 생성 타입이 다릅니다. npm run generate:save를 실행하세요.')
  }
} else {
  mkdirSync('src/contracts/generated', { recursive: true })
  writeFileSync(output, source)
}
