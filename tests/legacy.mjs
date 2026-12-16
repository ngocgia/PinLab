import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {preset, activeWires, check, sketch, ini, pinInfo} from '../dist/model.mjs'
const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))

for (const board of ['s3','c3']) for (const kind of ['spi','wire','oled32','oled64']) {
  test('V1 · ' + board + ' · ' + kind, () => {
    const cfg = preset(board, kind === 'spi' ? 'spi' : 'i2c')
    if (kind !== 'spi') cfg.driver = kind
    const expected = read('./legacy/'+board+'-'+kind+'.json')
    assert.deepEqual({cfg, wires:activeWires(cfg), issues:check(cfg), sketch:sketch(cfg), ini:ini(cfg)}, expected)
  })
}
test('V1 · khóa nháp và hai phiên bản LED RGB', () => {
  const old = read('../docs/pinlab/fixtures/legacy-s3.json')
  assert.equal('PinLab:code:2:' + JSON.stringify([preset(), 'unknown']), old.localStorage.key)
  for (const [revision,pin] of [['v10',48],['v11',38]]) {
    assert.equal(pinInfo('s3',pin,revision)[1], 'rgb')
    assert.equal(pinInfo('s3',86-pin,revision)[0], 'ok')
  }
})
