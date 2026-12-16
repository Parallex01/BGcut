# Background Remover

Frontend-only image background remover. React + Vite + Tailwind + `@imgly/background-removal`
(AI model runs in the browser, nothing is uploaded).

## Run
    npm install
    npm run dev      # http://localhost:5173
    npm run build    # production build in dist/

## Features
- Drag & drop, click to upload, or paste (Ctrl+V)
- Progress bar (model downloads on first use, then it is cached)
- Before/after slider
- Replace background: transparent, colours, gradients, or your own image
- **Edit mode**: erase brush, restore brush, and magic remove (click a leftover area and every similar colour goes too), with undo/redo
- Download as PNG

## Structure
    src/App.jsx                       main flow + state
    src/components/Dropzone.jsx       upload + validation
    src/components/CompareSlider.jsx  before/after
    src/components/BackgroundPicker.jsx
    src/lib/compose.js                canvas compositing for export
    src/components/Editor.jsx         manual fix tools
    src/lib/wand.js                   magic-remove (flood fill)
