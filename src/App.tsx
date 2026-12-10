import { useEffect, useRef, useState } from 'react'
import { boxFromPoints, createShape, exportSvg, hitTest, reorder, resizeFromCorner, type Point, type Shape, type ShapeKind } from './shapes'
import { loadShapes, saveShapes } from './storage'

type Tool = 'select' | ShapeKind
type Gesture =
  | { type: 'move'; id: string; offset: Point }
  | { type: 'resize'; id: string }
  | { type: 'draw'; id: string; start: Point }
  | null

const ARTBOARD = { width: 800, height: 600 }

export default function App() {
  const [shapes, setShapes] = useState<Shape[]>(loadShapes)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [tool, setTool] = useState<Tool>('select')
  const gesture = useRef<Gesture>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => saveShapes(shapes), [shapes])

  const selected = shapes.find((s) => s.id === selectedId) ?? null

  function update(id: string, patch: Partial<Shape>) {
    setShapes((all) => all.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  function remove(id: string) {
    setShapes((all) => all.filter((s) => s.id !== id))
    setSelectedId(null)
  }

  function point(e: React.PointerEvent): Point {
    const r = svgRef.current!.getBoundingClientRect()
    return { x: Math.round(e.clientX - r.left), y: Math.round(e.clientY - r.top) }
  }

  // Keyboard: delete, nudge with arrows (Shift for 10px), Escape to deselect.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (!selectedId) return
      const step = e.shiftKey ? 10 : 1
      const nudges: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      }
      if (nudges[e.key]) {
        e.preventDefault()
        const [dx, dy] = nudges[e.key]
        setShapes((all) => all.map((s) => (s.id === selectedId ? { ...s, x: s.x + dx, y: s.y + dy } : s)))
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        remove(selectedId)
      } else if (e.key === 'Escape') {
        setSelectedId(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId])

  function onPointerDown(e: React.PointerEvent<SVGSVGElement>) {
    const p = point(e)
    svgRef.current!.setPointerCapture(e.pointerId)
    if (tool !== 'select') {
      const index = shapes.filter((s) => s.kind === tool).length + 1
      const s = createShape(tool, p.x, p.y, 0, 0, index)
      setShapes((all) => [...all, s])
      setSelectedId(s.id)
      gesture.current = { type: 'draw', id: s.id, start: p }
      return
    }
    const hit = hitTest(shapes, p)
    setSelectedId(hit?.id ?? null)
    if (hit) gesture.current = { type: 'move', id: hit.id, offset: { x: p.x - hit.x, y: p.y - hit.y } }
  }

  function onPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    const g = gesture.current
    if (!g) return
    const p = point(e)
    if (g.type === 'move') update(g.id, { x: p.x - g.offset.x, y: p.y - g.offset.y })
    else if (g.type === 'draw') update(g.id, boxFromPoints(g.start, p))
    else {
      const s = shapes.find((x) => x.id === g.id)
      if (s) update(g.id, resizeFromCorner(s, p, e.shiftKey))
    }
  }

  function onPointerUp() {
    const g = gesture.current
    gesture.current = null
    if (g?.type === 'draw') {
      // A click without dragging still makes a usable shape.
      setShapes((all) =>
        all.map((s) =>
          s.id === g.id && (s.width < 4 || s.height < 4)
            ? { ...s, width: s.kind === 'text' ? 120 : 100, height: s.kind === 'text' ? 28 : 100 }
            : s,
        ),
      )
      setTool('select')
    }
  }

  function download() {
    const blob = new Blob([exportSvg(shapes, ARTBOARD.width, ARTBOARD.height)], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'design.svg'
    a.click()
    URL.revokeObjectURL(url)
  }

  const num = (v: string) => (Number.isNaN(Number(v)) ? 0 : Number(v))

  return (
    <div className="app">
      <header className="toolbar">
        <strong>Vectorly</strong>
        <div className="tools">
          {(['select', 'rect', 'ellipse', 'text'] as Tool[]).map((t) => (
            <button key={t} className={tool === t ? 'on' : ''} onClick={() => setTool(t)}>
              {t === 'select' ? 'Select' : t === 'rect' ? 'Rectangle' : t === 'ellipse' ? 'Ellipse' : 'Text'}
            </button>
          ))}
        </div>
        <button onClick={download}>Export SVG</button>
      </header>

      <div className="main">
        <aside className="layers">
          <h3>Layers</h3>
          <ul>
            {[...shapes].reverse().map((s) => (
              <li key={s.id} className={s.id === selectedId ? 'active' : ''}>
                <button className="eye" title={s.hidden ? 'Show' : 'Hide'} onClick={() => update(s.id, { hidden: !s.hidden })}>
                  {s.hidden ? '◌' : '●'}
                </button>
                <button className="layer-name" onClick={() => setSelectedId(s.id)}>
                  {s.name}
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <div className="stage">
          <svg
            ref={svgRef}
            width={ARTBOARD.width}
            height={ARTBOARD.height}
            className={`artboard tool-${tool}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
          >
            {shapes.map((s) => {
              if (s.hidden) return null
              const style = { fill: s.fill, stroke: s.stroke, strokeWidth: s.strokeWidth, opacity: s.opacity }
              if (s.kind === 'rect') return <rect key={s.id} x={s.x} y={s.y} width={s.width} height={s.height} rx={s.radius} style={style} />
              if (s.kind === 'ellipse')
                return <ellipse key={s.id} cx={s.x + s.width / 2} cy={s.y + s.height / 2} rx={s.width / 2} ry={s.height / 2} style={style} />
              return (
                <text key={s.id} x={s.x} y={s.y + s.fontSize} fontSize={s.fontSize} style={style}>
                  {s.text}
                </text>
              )
            })}
            {selected && !selected.hidden && (
              <g>
                <rect className="selection" x={selected.x} y={selected.y} width={selected.width} height={selected.height} />
                <rect
                  className="handle"
                  x={selected.x + selected.width - 5}
                  y={selected.y + selected.height - 5}
                  width={10}
                  height={10}
                  onPointerDown={(e) => {
                    e.stopPropagation()
                    svgRef.current!.setPointerCapture(e.pointerId)
                    gesture.current = { type: 'resize', id: selected.id }
                  }}
                />
              </g>
            )}
          </svg>
        </div>

        <aside className="props">
          {selected ? (
            <>
              <h3>{selected.kind === 'rect' ? 'Rectangle' : selected.kind === 'ellipse' ? 'Ellipse' : 'Text'}</h3>
              <label>
                Name
                <input value={selected.name} onChange={(e) => update(selected.id, { name: e.target.value })} />
              </label>
              <div className="grid2">
                {(['x', 'y', 'width', 'height'] as const).map((k) => (
                  <label key={k}>
                    {k.toUpperCase()}
                    <input type="number" value={selected[k]} onChange={(e) => update(selected.id, { [k]: num(e.target.value) })} />
                  </label>
                ))}
              </div>
              {selected.kind === 'text' && (
                <>
                  <label>
                    Text
                    <input value={selected.text} onChange={(e) => update(selected.id, { text: e.target.value })} />
                  </label>
                  <label>
                    Font size
                    <input type="number" value={selected.fontSize} onChange={(e) => update(selected.id, { fontSize: Math.max(6, num(e.target.value)) })} />
                  </label>
                </>
              )}
              <div className="grid2">
                <label>
                  Fill
                  <input type="color" value={selected.fill.startsWith('#') ? selected.fill : '#000000'} onChange={(e) => update(selected.id, { fill: e.target.value })} />
                </label>
                <label>
                  Stroke
                  <input
                    type="color"
                    value={selected.stroke.startsWith('#') ? selected.stroke : '#000000'}
                    onChange={(e) => update(selected.id, { stroke: e.target.value })}
                  />
                </label>
                <label>
                  Stroke width
                  <input type="number" min={0} value={selected.strokeWidth} onChange={(e) => update(selected.id, { strokeWidth: Math.max(0, num(e.target.value)) })} />
                </label>
                {selected.kind === 'rect' && (
                  <label>
                    Corner radius
                    <input type="number" min={0} value={selected.radius} onChange={(e) => update(selected.id, { radius: Math.max(0, num(e.target.value)) })} />
                  </label>
                )}
              </div>
              <label>
                Opacity {Math.round(selected.opacity * 100)}%
                <input type="range" min={0} max={1} step={0.05} value={selected.opacity} onChange={(e) => update(selected.id, { opacity: num(e.target.value) })} />
              </label>
              <div className="actions">
                <button onClick={() => setShapes((all) => reorder(all, selected.id, 1))}>Bring forward</button>
                <button onClick={() => setShapes((all) => reorder(all, selected.id, -1))}>Send backward</button>
                <button className="danger" onClick={() => remove(selected.id)}>
                  Delete
                </button>
              </div>
            </>
          ) : (
            <p className="muted">
              Pick a tool and drag on the artboard to draw. Click a shape to select it, drag to move, use the corner handle to resize (Shift keeps the
              ratio), and arrow keys to nudge.
            </p>
          )}
        </aside>
      </div>
    </div>
  )
}
