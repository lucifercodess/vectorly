import { describe, expect, it } from 'vitest'
import { boxFromPoints, createShape, exportSvg, hitTest, reorder, resizeFromCorner } from './shapes'

describe('geometry', () => {
  it('builds a box from any drag direction', () => {
    expect(boxFromPoints({ x: 50, y: 40 }, { x: 10, y: 100 })).toEqual({ x: 10, y: 40, width: 40, height: 60 })
  })

  it('hit-tests the topmost shape and respects ellipse edges', () => {
    const back = createShape('rect', 0, 0, 100, 100)
    const front = createShape('ellipse', 0, 0, 100, 100)
    expect(hitTest([back, front], { x: 50, y: 50 })?.id).toBe(front.id)
    // The corner is inside the rectangle but outside the ellipse.
    expect(hitTest([back, front], { x: 3, y: 3 })?.id).toBe(back.id)
    expect(hitTest([{ ...back, hidden: true }], { x: 3, y: 3 })).toBeNull()
  })

  it('reorders layers and ignores moves past the ends', () => {
    const a = createShape('rect', 0, 0)
    const b = createShape('rect', 0, 0)
    expect(reorder([a, b], a.id, 1).map((s) => s.id)).toEqual([b.id, a.id])
    expect(reorder([a, b], b.id, 1)).toEqual([a, b])
  })

  it('resizes with a minimum size and optional ratio', () => {
    const s = createShape('rect', 10, 10, 100, 50)
    expect(resizeFromCorner(s, { x: 0, y: 0 }, false)).toMatchObject({ width: 4, height: 4 })
    expect(resizeFromCorner(s, { x: 210, y: 400 }, true)).toMatchObject({ width: 200, height: 100 })
  })
})

describe('export', () => {
  it('writes visible shapes and escapes text', () => {
    const t = { ...createShape('text', 0, 0, 80, 24), text: 'a < b & c' }
    const hidden = { ...createShape('rect', 0, 0, 10, 10), hidden: true }
    const svg = exportSvg([t, hidden], 200, 100)
    expect(svg).toContain('a &lt; b &amp; c')
    expect(svg).not.toContain('<rect')
  })
})
