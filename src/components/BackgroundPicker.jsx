import { useRef } from 'react'
import { Button } from './ui'

const SWATCHES = ['#ffffff', '#000000', '#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899']
const GRADIENTS = [
  ['#8b5cf6', '#ec4899'],
  ['#06b6d4', '#3b82f6'],
  ['#f59e0b', '#ef4444'],
  ['#22c55e', '#14b8a6'],
]

export default function BackgroundPicker({ bg, setBg }) {
  const fileRef = useRef(null)

  const pickImage = (file) => {
    if (!file || !file.type.startsWith('image/')) return
    setBg({ type: 'image', url: URL.createObjectURL(file) })
  }

  const chip = (active) =>
    `h-7 w-7 rounded-sm border transition ${active ? 'border-accent outline outline-2 outline-accent outline-offset-2' : 'border-line hover:border-mute'}`

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2.5">
        <button onClick={() => setBg({ type: 'transparent' })} title="Transparent" className={`${chip(bg.type === 'transparent')} checker`} />
        {SWATCHES.map((c) => (
          <button key={c} onClick={() => setBg({ type: 'color', color: c })} style={{ background: c }} title={c} className={chip(bg.type === 'color' && bg.color === c)} />
        ))}
        <label className={`${chip(false)} grid place-items-center cursor-pointer text-mute text-sm bg-raised`} title="Custom colour">
          +
          <input type="color" className="sr-only" onChange={(e) => setBg({ type: 'color', color: e.target.value })} />
        </label>
      </div>

      <div className="flex flex-wrap gap-2.5 items-center">
        {GRADIENTS.map(([from, to]) => (
          <button
            key={from + to}
            onClick={() => setBg({ type: 'gradient', from, to })}
            style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
            className={chip(bg.type === 'gradient' && bg.from === from)}
          />
        ))}
        <Button variant="secondary" className="!h-7 !px-3 !text-xs" onClick={() => fileRef.current?.click()}>
          Image…
        </Button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { pickImage(e.target.files[0]); e.target.value = '' }} />
      </div>
    </div>
  )
}
