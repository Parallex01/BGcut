import { useCallback, useEffect, useRef, useState } from 'react'
import { loadImage } from '../lib/compose'
import { wandRemove } from '../lib/wand'
import { Button, Section, Slider, Shell, IconEraser, IconBrush, IconWand, IconUndo, IconRedo } from './ui'

const MAX_SIDE = 3000 // editor works on at most this many px per side (keeps it fast + memory-safe)
const HISTORY_LIMIT = 12

const TOOLS = [
  { id: 'erase', Icon: IconEraser, label: 'Erase', key: 'E', hint: 'Paint over leftover background to remove it.' },
  { id: 'restore', Icon: IconBrush, label: 'Restore', key: 'R', hint: 'Paint over wrongly removed parts to bring them back.' },
  { id: 'wand', Icon: IconWand, label: 'Magic', key: 'W', hint: 'Click a leftover area. Everything of that colour is removed too.' },
]

const PREVIEW_BGS = [
  { id: 'checker', label: 'Checker', cls: 'checker' },
  { id: 'white', label: 'White', style: { background: '#fff' } },
  { id: 'black', label: 'Black', style: { background: '#000' } },
  { id: 'lime', label: 'Lime', style: { background: '#a3e635' } },
]

const ctx2d = (c) => c.getContext('2d', { willReadFrequently: true })

export default function Editor({ originalUrl, cutoutUrl, onApply, onCancel }) {
  const canvasRef = useRef(null)
  const origRef = useRef(null)      // offscreen canvas with the original image
  const origDataRef = useRef(null)  // original pixels (for magic remove)
  const baseRef = useRef(null)      // cut-out as it was when editing started (for reset)
  const undoRef = useRef([])
  const redoRef = useRef([])
  const drawing = useRef(false)
  const last = useRef(null)

  const [ready, setReady] = useState(false)
  const [tool, setTool] = useState('wand')
  const [brush, setBrush] = useState(40)          // brush diameter in on-screen px
  const [tolerance, setTolerance] = useState(40)  // colour distance for magic remove
  const [contiguous, setContiguous] = useState(true)
  const [previewBg, setPreviewBg] = useState('checker')
  const [cursor, setCursor] = useState(null)
  const [counts, setCounts] = useState({ undo: 0, redo: 0 })

  const syncCounts = () => setCounts({ undo: undoRef.current.length, redo: redoRef.current.length })

  // load images into canvases
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const [cut, orig] = await Promise.all([loadImage(cutoutUrl), loadImage(originalUrl)])
      if (cancelled) return
      const s = Math.min(1, MAX_SIDE / Math.max(cut.naturalWidth, cut.naturalHeight))
      const w = Math.round(cut.naturalWidth * s)
      const h = Math.round(cut.naturalHeight * s)
      const c = canvasRef.current
      c.width = w; c.height = h
      const ctx = ctx2d(c)
      ctx.drawImage(cut, 0, 0, w, h)
      const o = document.createElement('canvas')
      o.width = w; o.height = h
      ctx2d(o).drawImage(orig, 0, 0, w, h)
      origRef.current = o
      origDataRef.current = ctx2d(o).getImageData(0, 0, w, h).data
      baseRef.current = ctx.getImageData(0, 0, w, h)
      undoRef.current = []; redoRef.current = []
      syncCounts()
      setReady(true)
    })()
    return () => { cancelled = true }
  }, [cutoutUrl, originalUrl])

  const snapshot = () => {
    const c = canvasRef.current
    return ctx2d(c).getImageData(0, 0, c.width, c.height)
  }
  const pushHistory = () => {
    undoRef.current.push(snapshot())
    if (undoRef.current.length > HISTORY_LIMIT) undoRef.current.shift()
    redoRef.current = []
    syncCounts()
  }
  const undo = useCallback(() => {
    if (!undoRef.current.length) return
    const c = canvasRef.current
    redoRef.current.push(ctx2d(c).getImageData(0, 0, c.width, c.height))
    ctx2d(c).putImageData(undoRef.current.pop(), 0, 0)
    syncCounts()
  }, [])
  const redo = useCallback(() => {
    if (!redoRef.current.length) return
    const c = canvasRef.current
    undoRef.current.push(ctx2d(c).getImageData(0, 0, c.width, c.height))
    ctx2d(c).putImageData(redoRef.current.pop(), 0, 0)
    syncCounts()
  }, [])
  const resetAll = () => {
    pushHistory()
    ctx2d(canvasRef.current).putImageData(baseRef.current, 0, 0)
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey) {
        const k = e.key.toLowerCase()
        if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo() }
        else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo() }
        return
      }
      if (e.altKey) return
      const k = e.key.toLowerCase()
      if (k === 'e') setTool('erase')
      else if (k === 'r') setTool('restore')
      else if (k === 'w') setTool('wand')
      else if (k === '[') setBrush((b) => Math.max(8, b - 8))
      else if (k === ']') setBrush((b) => Math.min(200, b + 8))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo])

  // pointer -> canvas pixel coordinates
  const toCanvas = (e) => {
    const c = canvasRef.current
    const r = c.getBoundingClientRect()
    return {
      x: ((e.clientX - r.left) * c.width) / r.width,
      y: ((e.clientY - r.top) * c.height) / r.height,
      scale: c.width / r.width,
      sx: e.clientX - r.left,
      sy: e.clientY - r.top,
    }
  }

  const stamp = (a, b, radius) => {
    const c = canvasRef.current
    const ctx = ctx2d(c)
    if (tool === 'erase') {
      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = '#000'
      ctx.strokeStyle = '#000'
      ctx.lineWidth = radius * 2
      ctx.lineCap = 'round'
      ctx.beginPath(); ctx.arc(b.x, b.y, radius, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
      ctx.restore()
    } else {
      // restore: copy original pixels back inside round "stamps" along the stroke
      const o = origRef.current
      const dist = Math.hypot(b.x - a.x, b.y - a.y)
      const step = Math.max(1, radius / 3)
      const n = Math.max(1, Math.ceil(dist / step))
      for (let i = 1; i <= n; i++) {
        const x = a.x + ((b.x - a.x) * i) / n
        const y = a.y + ((b.y - a.y) * i) / n
        const sx = Math.max(0, Math.floor(x - radius))
        const sy = Math.max(0, Math.floor(y - radius))
        const sw = Math.min(c.width - sx, Math.ceil(radius * 2) + 1)
        const sh = Math.min(c.height - sy, Math.ceil(radius * 2) + 1)
        if (sw <= 0 || sh <= 0) continue
        ctx.save()
        ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.clip()
        ctx.drawImage(o, sx, sy, sw, sh, sx, sy, sw, sh)
        ctx.restore()
      }
    }
  }

  const runWand = (x, y) => {
    const c = canvasRef.current
    const ctx = ctx2d(c)
    const img = ctx.getImageData(0, 0, c.width, c.height)
    wandRemove(origDataRef.current, img.data, c.width, c.height, x, y, tolerance, contiguous)
    ctx.putImageData(img, 0, 0)
  }

  const onPointerDown = (e) => {
    if (!ready) return
    const p = toCanvas(e)
    pushHistory()
    if (tool === 'wand') return runWand(p.x, p.y)
    drawing.current = true
    last.current = p
    e.currentTarget.setPointerCapture(e.pointerId)
    stamp(p, p, (brush / 2) * p.scale)
  }
  const onPointerMove = (e) => {
    const p = toCanvas(e)
    setCursor({ x: p.sx, y: p.sy })
    if (!drawing.current) return
    stamp(last.current, p, (brush / 2) * p.scale)
    last.current = p
  }
  const stop = () => { drawing.current = false }

  const apply = () => canvasRef.current.toBlob((blob) => blob && onApply(blob), 'image/png')

  const pv = PREVIEW_BGS.find((b) => b.id === previewBg)
  const current = TOOLS.find((t) => t.id === tool)

  const stage = (
    <>
      {!ready && <p className="label">Loading editor…</p>}
      <div
        className={`relative inline-block overflow-hidden rounded-sm ${pv.cls ?? ''} ${ready ? '' : 'hidden'}`}
        style={pv.style}
      >
        <canvas
          ref={canvasRef}
          className="block max-w-full max-h-[68vh] w-auto h-auto touch-none"
          style={{ cursor: tool === 'wand' ? 'crosshair' : 'none' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={stop}
          onPointerCancel={stop}
          onPointerLeave={() => { setCursor(null); stop() }}
        />
        {cursor && tool !== 'wand' && (
          <div
            className="pointer-events-none absolute rounded-full border border-white mix-blend-difference"
            style={{ width: brush, height: brush, left: cursor.x - brush / 2, top: cursor.y - brush / 2 }}
          />
        )}
      </div>
    </>
  )

  const side = (
    <>
      <Section title="Tool">
        <div className="grid grid-cols-3 gap-2">
          {TOOLS.map(({ id, Icon, label, key }) => (
            <button
              key={id}
              onClick={() => setTool(id)}
              className={`relative rounded-md border py-3 flex flex-col items-center gap-1.5 text-xs transition ${
                tool === id ? 'border-accent text-accent bg-raised' : 'border-line text-mute hover:text-ink hover:border-mute'
              }`}
            >
              <Icon />
              {label}
              <span className="absolute top-1 right-1.5 font-mono text-[10px] opacity-60">{key}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-mute mt-3 leading-relaxed">{current.hint}</p>
      </Section>

      <Section title={tool === 'wand' ? 'Magic settings' : 'Brush'}>
        {tool === 'wand' ? (
          <div className="space-y-4">
            <Slider label="Sensitivity" value={tolerance} min={5} max={150} onChange={setTolerance} />
            <label className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input type="checkbox" checked={contiguous} onChange={(e) => setContiguous(e.target.checked)} className="accent-accent h-4 w-4" />
              Connected area only
            </label>
          </div>
        ) : (
          <Slider label="Size" value={brush} min={8} max={200} onChange={setBrush} suffix="px" />
        )}
      </Section>

      <Section title="Preview on">
        <div className="flex gap-2.5">
          {PREVIEW_BGS.map((b) => (
            <button
              key={b.id}
              title={b.label}
              onClick={() => setPreviewBg(b.id)}
              style={b.style}
              className={`h-7 w-7 rounded-sm border ${b.cls ?? ''} ${previewBg === b.id ? 'border-accent outline outline-2 outline-accent outline-offset-2' : 'border-line hover:border-mute'}`}
            />
          ))}
        </div>
      </Section>

      <Section title="History">
        <div className="grid grid-cols-3 gap-2">
          <Button className="!px-2" onClick={undo} disabled={!counts.undo}><IconUndo size={16} /> Undo</Button>
          <Button className="!px-2" onClick={redo} disabled={!counts.redo}><IconRedo size={16} /> Redo</Button>
          <Button className="!px-2" onClick={resetAll} disabled={!ready}>Reset</Button>
        </div>
      </Section>

      <div className="p-5 mt-auto space-y-2">
        <Button variant="primary" className="w-full" onClick={apply} disabled={!ready}>Apply changes</Button>
        <Button variant="ghost" className="w-full" onClick={onCancel}>Cancel</Button>
      </div>
    </>
  )

  return <Shell stage={stage} side={side} />
}
