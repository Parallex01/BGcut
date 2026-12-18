import { useRef, useState } from 'react'
import { Button, IconUpload } from './ui'
import { MAX_MB, readClipboardButton, readTransfer } from '../lib/getImage'

// onSource receives { file } or { url } and handles loading + errors.
export default function Dropzone({ onSource }) {
  const inputRef = useRef(null)
  const [over, setOver] = useState(false)
  const [msg, setMsg] = useState('')
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)

  const send = async (src) => {
    setMsg('')
    if (!src) return setMsg('No image or image link found.')
    if (src.file) {
      if (!src.file.type.startsWith('image/')) return setMsg('Unsupported file. Use PNG, JPG or WebP.')
      if (src.file.size > MAX_MB * 1024 * 1024) return setMsg(`File exceeds ${MAX_MB} MB.`)
    }
    setBusy(true)
    await onSource(src)
    setBusy(false)
  }

  const pasteFromClipboard = async () => {
    try {
      await send(await readClipboardButton())
    } catch {
      setMsg('Clipboard access was blocked. Press Ctrl+V on this page instead.')
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); send(readTransfer(e.dataTransfer)) }}
        className={`w-full h-64 rounded-md border border-dashed flex flex-col items-center justify-center gap-4 transition
          ${over ? 'border-accent bg-raised' : 'border-line bg-panel hover:border-mute'}`}
      >
        <span className={`h-11 w-11 rounded-md border grid place-items-center ${over ? 'border-accent text-accent' : 'border-line text-mute'}`}>
          <IconUpload size={20} />
        </span>
        <span className="text-base font-medium">Drop an image, or click to browse</span>
        <span className="label">PNG · JPG · WebP &nbsp;/&nbsp; max {MAX_MB} MB &nbsp;/&nbsp; Ctrl+V to paste</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => { send({ file: e.target.files[0] }); e.target.value = '' }}
      />

      <div className="flex items-center gap-3 label"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>

      <form
        className="flex flex-col sm:flex-row gap-2"
        onSubmit={(e) => { e.preventDefault(); if (url.trim()) send({ url: url.trim() }) }}
      >
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste an image link  https://…"
          spellCheck={false}
          className="h-10 flex-1 rounded-md bg-panel border border-line px-3 text-sm placeholder:text-mute focus:border-mute outline-none"
        />
        <Button type="submit" variant="primary" disabled={busy || !url.trim()}>{busy ? 'Loading…' : 'Load link'}</Button>
        <Button type="button" onClick={pasteFromClipboard} disabled={busy}>Paste from clipboard</Button>
      </form>

      {msg && <p className="text-sm text-red-400">{msg}</p>}
    </div>
  )
}