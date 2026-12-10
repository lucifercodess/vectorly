export type ShapeKind = 'rect' | 'ellipse' | 'text'

export interface Shape {
  id: string
  kind: ShapeKind
  name: string
  x: number
  y: number
  width: number
  height: number
  fill: string
  stroke: string
  strokeWidth: number
  opacity: number
  radius: number // rect corner radius
  text: string // text shapes only
  fontSize: number
  hidden: boolean
}

export interface Point {
  x: number
  y: number
}

let seq = 0
export function shapeId(): string {
  return `s${Date.now().toString(36)}${(seq++).toString(36)}`
}

const NAMES: Record<ShapeKind, string> = { rect: 'Rectangle', ellipse: 'Ellipse', text: 'Text' }

export function createShape(kind: ShapeKind, x: number, y: number, width = 0, height = 0, index = 1): Shape {
  return {
    id: shapeId(),
    kind,
    name: `${NAMES[kind]} ${index}`,
    x,
    y,
    width,
    height,
    fill: kind === 'text' ? '#1f2328' : '#d9e7ff',
    stroke: kind === 'text' ? 'none' : '#1f6feb',
    strokeWidth: kind === 'text' ? 0 : 1,
    opacity: 1,
    radius: 0,
    text: kind === 'text' ? 'Text' : '',
    fontSize: 20,
    hidden: false,
  }
}

/** Builds a box from two drag points, whichever direction the user dragged. */
export function boxFromPoints(a: Point, b: Point): { x: number; y: number; width: number; height: number } {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(b.x - a.x),
    height: Math.abs(b.y - a.y),
  }
}

/** Topmost visible shape under a point. Shapes later in the list are drawn on top. */
export function hitTest(shapes: Shape[], p: Point): Shape | null {
  for (let i = shapes.length - 1; i >= 0; i--) {
    const s = shapes[i]
    if (s.hidden) continue
    if (s.kind === 'ellipse') {
      const rx = s.width / 2
      const ry = s.height / 2
      if (rx === 0 || ry === 0) continue
      const dx = (p.x - (s.x + rx)) / rx
      const dy = (p.y - (s.y + ry)) / ry
      if (dx * dx + dy * dy <= 1) return s
    } else if (p.x >= s.x && p.x <= s.x + s.width && p.y >= s.y && p.y <= s.y + s.height) {
      return s
    }
  }
  return null
}

/** Moves a shape one step up or down the drawing order. */
export function reorder(shapes: Shape[], id: string, delta: 1 | -1): Shape[] {
  const i = shapes.findIndex((s) => s.id === id)
  const j = i + delta
  if (i < 0 || j < 0 || j >= shapes.length) return shapes
  const next = [...shapes]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

/** Resizes from the bottom-right handle, keeping a minimum size and optional aspect ratio. */
export function resizeFromCorner(s: Shape, p: Point, keepRatio: boolean): Shape {
  let width = Math.max(4, p.x - s.x)
  let height = Math.max(4, p.y - s.y)
  if (keepRatio && s.width > 0 && s.height > 0) {
    const ratio = s.width / s.height
    if (width / height > ratio) width = height * ratio
    else height = width / ratio
  }
  return { ...s, width: Math.round(width), height: Math.round(height) }
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function shapeToSvg(s: Shape): string {
  const common = `fill="${s.fill}" stroke="${s.stroke}" stroke-width="${s.strokeWidth}" opacity="${s.opacity}"`
  switch (s.kind) {
    case 'rect':
      return `<rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="${s.radius}" ${common}/>`
    case 'ellipse':
      return `<ellipse cx="${s.x + s.width / 2}" cy="${s.y + s.height / 2}" rx="${s.width / 2}" ry="${s.height / 2}" ${common}/>`
    case 'text':
      return `<text x="${s.x}" y="${s.y + s.fontSize}" font-size="${s.fontSize}" font-family="system-ui, sans-serif" ${common}>${escapeXml(s.text)}</text>`
  }
}

export function exportSvg(shapes: Shape[], width: number, height: number): string {
  const body = shapes
    .filter((s) => !s.hidden)
    .map((s) => `  ${shapeToSvg(s)}`)
    .join('\n')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n${body}\n</svg>\n`
}
