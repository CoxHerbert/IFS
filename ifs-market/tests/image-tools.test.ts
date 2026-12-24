import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fitImage, imagePoint, zoomImage, printBoards, printPlacement, nearestColor, rgbHex } from '../src/utils/image-tools.ts'

test('portrait photos keep their aspect ratio and letterbox areas cannot be picked', () => {
  const view = fitImage(600, 1200, 300, 300)
  assert.equal(view.scale, .25)
  assert.equal(imagePoint(view, 0, 150, 600, 1200), null)
  assert.deepEqual(imagePoint(view, 150, 150, 600, 1200), {x:300,y:600})
  assert.equal(imagePoint(view, 225, 150, 600, 1200), null)
})

test('zooming around a selected position keeps the same source pixel under the cursor', () => {
  const view = fitImage(1200, 800, 360, 360)
  const before = imagePoint(view, 115, 140, 1200, 800)
  const zoomed = zoomImage(view, 3, 115, 140)
  assert.deepEqual(imagePoint(zoomed, 115, 140, 1200, 800), before)
})

test('square cropping fills the crop frame without stretching a portrait image', () => {
  const view = fitImage(600, 1200, 300, 300, true)
  assert.equal(view.scale, .5)
  assert.deepEqual(imagePoint(view, 0, 0, 600, 1200), {x:0,y:300})
  assert.deepEqual(imagePoint(view, 299, 299, 600, 1200), {x:598,y:898})
})

test('all board layouts preserve physical dimensions and stay within A4 printable margins', () => {
  for (const board of printBoards) for (const alignment of ['center','left','right','top','bottom'] as const) {
    const p = printPlacement(board.mm, alignment)
    assert.equal(p.size, board.mm)
    assert.ok(p.x >= 10 && p.y >= 10 && p.x + p.size <= 200 && p.y + p.size <= 287)
    if (alignment === 'center') { assert.equal(p.x * 2 + p.size, 210); assert.equal(p.y * 2 + p.size, 297) }
  }
})

test('matching returns a brand code and preserves exact palette matches', () => {
  const match = nearestColor([117,125,120], [{code:'H7',hex:'#000000'},{code:'M15',hex:'#757D78'},{code:'H1',hex:'#FFFFFF'}])
  assert.equal(match.code, 'M15')
  assert.equal(match.distance, 0)
  assert.equal(rgbHex([0,16,255]), '#0010FF')
})
