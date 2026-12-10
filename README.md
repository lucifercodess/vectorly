# Vectorly

A small vector design tool for the browser, in the style of Figma. Built with React, TypeScript, Vite and SVG.

## What works today

- An 800 × 600 artboard with rectangle, ellipse and text tools (drag to draw, or click for a default size)
- Selecting by clicking, with hit-testing that respects ellipse edges and drawing order
- Moving by dragging, nudging with arrow keys (Shift for 10px), resizing from the corner handle (Shift keeps the ratio)
- A properties panel for position, size, fill, stroke, stroke width, corner radius, opacity, text and font size
- A layers panel with show / hide, and bring forward / send backward
- SVG export of the visible shapes
- The design is saved in `localStorage`, and a starter card design loads the first time

## Run it

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # geometry and export tests
npm run build
```

## Project layout

```
src/
  shapes.ts     shape model, hit-testing, resizing, layer order, SVG export
  storage.ts    persistence and the starter design
  App.tsx       tools, artboard interaction, layers and properties panels
```

## Known limits

- One fixed-size artboard, no zoom or pan.
- One shape selected at a time; no groups, rotation, snapping or alignment guides.
- Resizing only from the bottom-right corner.
- No undo or redo, and no PNG export.
