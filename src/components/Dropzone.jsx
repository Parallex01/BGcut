import { useRef, useState } from 'react'
import { IconUpload } from './ui'

const MAX_MB = 15

export default function Dropzone({ onFile }) {
  const inputRef = useRef(null)
  const [over, setOver] = useState(false)
  const [error, setError] = useState('')

  const handle = (file) => {
    setError('')
    if (!file) return
    if (!file.type.startsWith('image/')) return setError('Unsupported file. Use PNG, JPG or WebP.')
    if (file.size > MAX_MB * 1024 * 1024) return setError(`File exceeds ${MAX_MB} MB.`)
    onFile(file)
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); handle(e.dataTransfer.files[0]) }}
        className={`w-full h-72 rounded-md border border-dashed flex flex-col items-center justify-center gap-4 transition
          ${over ? 'border-accent bg-raised' : 'border-line bg-panel hover:border-mute'}`}
      >
        <span className={`h-11 w-11 rounded-md border grid place-items-center ${over ? 'border-accent text-accent' : 'border-line text-mute'}`}>
          <IconUpload size={20} />
        </span>
        <span className="text-base font-medium">Drop an image, or click to browse</span>
        <span className="label">PNG · JPG · WebP &nbsp;/&nbsp; max {MAX_MB} MB &nbsp;/&nbsp; or paste with Ctrl+V</span>
      </button>
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => { handle(e.target.files[0]); e.target.value = '' }} />
      {error && <p className="text-sm text-red-400 mt-3">{error}</p>}
    </div>
  )
}
