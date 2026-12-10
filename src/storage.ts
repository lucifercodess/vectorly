import { createShape, type Shape } from './shapes'

const KEY = 'vectorly:shapes:v1'

export function loadShapes(): Shape[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed as Shape[]
    }
  } catch {
    // Use the starter design below.
  }
  return starter()
}

export function saveShapes(shapes: Shape[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(shapes))
  } catch {
    // Ignore storage errors.
  }
}

function starter(): Shape[] {
  const card = { ...createShape('rect', 120, 100, 360, 220, 1), name: 'Card', radius: 16, fill: '#ffffff', stroke: '#d0d7de' }
  const avatar = { ...createShape('ellipse', 150, 130, 64, 64, 1), name: 'Avatar', fill: '#ffd8b5', stroke: '#e16f24' }
  const title = { ...createShape('text', 232, 140, 220, 28, 1), name: 'Title', text: 'Design canvas', fontSize: 24 }
  const sub = { ...createShape('text', 232, 172, 220, 20, 2), name: 'Subtitle', text: 'Draw, move and style shapes', fontSize: 14, fill: '#656d76' }
  const button = { ...createShape('rect', 150, 250, 140, 40, 2), name: 'Button', radius: 8, fill: '#1f6feb', stroke: 'none', strokeWidth: 0 }
  const label = { ...createShape('text', 178, 259, 100, 20, 3), name: 'Button label', text: 'Get started', fontSize: 15, fill: '#ffffff' }
  return [card, avatar, title, sub, button, label]
}
