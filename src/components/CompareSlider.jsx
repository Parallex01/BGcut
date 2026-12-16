import { useRef, useState } from 'react'

// Before/after slider. `after` can sit on a CSS background (checker or chosen bg).
export default function CompareSlider({ before, after, afterStyle, afterClass = '' }) {
  const ref = useRef(null)
  const [pos, setPos] = useState(50)

  const move = (clientX) => {
    const r = ref.current.getBoundingClientRect()
    setPos(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)))
  }

  const tag = 'absolute bottom-3 label bg-bg/85 px-2 py-1 rounded-sm text-ink'

  return (
    <div
      ref={ref}
      className="relative w-full select-none overflow-hidden rounded-sm touch-none cursor-ew-resize"
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e.clientX) }}
      onPointerMove={(e) => e.buttons && move(e.clientX)}
    >
      <div className={afterClass} style={afterStyle}>
        <img src={after} alt="Background removed" className="block w-full h-auto max-h-[68vh] object-contain mx-auto" draggable={false} />
      </div>
      <div className="absolute inset-0 bg-panel" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <img src={before} alt="Original" className="block w-full h-full object-contain" draggable={false} />
      </div>
      <div className="absolute top-0 bottom-0 w-px bg-ink" style={{ left: `${pos}%` }}>
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-8 w-8 rounded-full bg-ink text-black grid place-items-center text-xs font-bold">⇆</div>
      </div>
      <span className={`${tag} left-3`}>Original</span>
      <span className={`${tag} right-3`}>Result</span>
    </div>
  )
}
