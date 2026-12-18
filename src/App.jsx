import { useCallback, useEffect, useMemo, useState } from 'react'
import { removeBackground } from '@imgly/background-removal'
import Dropzone from './components/Dropzone'
import CompareSlider from './components/CompareSlider'
import BackgroundPicker from './components/BackgroundPicker'
import Editor from './components/Editor'
import { Button, Section, Shell, IconDownload, IconWand } from './components/ui'
import { compose } from './lib/compose'
import { fileFromUrl, readTransfer } from './lib/getImage'

const STEPS = [
  ['01', 'Remove', 'AI isolates the subject'],
  ['02', 'Refine', 'Fix missed edges by hand'],
  ['03', 'Export', 'Transparent or custom background'],
]

export default function App() {
  const [original, setOriginal] = useState(null) // { url, name }
  const [cutout, setCutout] = useState(null)     // object URL of transparent PNG
  const [status, setStatus] = useState('idle')   // idle | processing | done | error
  const [progress, setProgress] = useState({ label: '', pct: 0 })
  const [bg, setBg] = useState({ type: 'transparent' })
  const [editing, setEditing] = useState(false)
  const [notice, setNotice] = useState('')

  const process = useCallback(async (file) => {
    setEditing(false)
    setCutout(null)
    setBg({ type: 'transparent' })
    setOriginal({ url: URL.createObjectURL(file), name: file.name })
    setStatus('processing')
    setProgress({ label: 'Initialising', pct: 0 })
    try {
      const blob = await removeBackground(file, {
        progress: (key, current, total) => {
          const label = key.startsWith('fetch') ? 'Downloading model (first run only)' : 'Removing background'
          setProgress({ label, pct: total ? Math.round((current / total) * 100) : 0 })
        },
      })
      setCutout(URL.createObjectURL(blob))
      setStatus('done')
    } catch (e) {
      console.error(e)
      setStatus('error')
    }
  }, [])

  // Accepts { file } or { url } from upload, paste, drop or the link box
  const ingest = useCallback(async (src) => {
    setNotice('')
    try {
      const file = src.file ?? (await fileFromUrl(src.url))
      process(file)
    } catch (e) {
      setNotice(e.message)
    }
  }, [process])

  // Ctrl+V anywhere on the page (image or copied link), except while typing in a field
  useEffect(() => {
    const onPaste = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return
      const src = readTransfer(e.clipboardData)
      if (src) { e.preventDefault(); ingest(src) }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [ingest])

  // CSS preview of the chosen background (export uses canvas in compose())
  const previewStyle = useMemo(() => {
    if (bg.type === 'color') return { background: bg.color }
    if (bg.type === 'gradient') return { background: `linear-gradient(135deg, ${bg.from}, ${bg.to})` }
    if (bg.type === 'image') return { background: `center / cover url(${bg.url})` }
    return undefined
  }, [bg])

  const download = async () => {
    const blob = await compose(cutout, bg)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${(original?.name || 'image').replace(/\.[^.]+$/, '')}-cutout.png`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const reset = () => {
    setOriginal(null); setCutout(null); setEditing(false); setStatus('idle')
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="h-12 shrink-0 border-b border-line px-5 flex items-center justify-between">
        <button onClick={reset} className="flex items-center gap-2.5">
          <span className="h-3.5 w-3.5 rounded-[3px] bg-accent" />
          <span className="text-sm font-semibold tracking-tight">Cutout</span>
        </button>
        <span className="label flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          On-device · nothing is uploaded
        </span>
      </header>

      <main className="flex-1 w-full max-w-[1400px] mx-auto p-5 sm:p-8">
        {notice && (
          <div className="max-w-3xl mx-auto mb-6 flex items-start justify-between gap-4 rounded-md border border-line bg-panel px-4 py-3 text-sm">
            <span className="text-red-400">{notice}</span>
            <button onClick={() => setNotice('')} className="label hover:text-ink shrink-0">Dismiss</button>
          </div>
        )}
        {status === 'idle' && (
          <div className="max-w-3xl mx-auto pt-6 sm:pt-14">
            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.05]">
              Remove image backgrounds.
              <br />
              <span className="text-mute">Entirely on your device.</span>
            </h1>
            <p className="text-mute mt-5 max-w-xl leading-relaxed">
              Upload a photo, refine the edges, export a clean PNG. No account, no upload, no limits.
            </p>
            <div className="mt-10"><Dropzone onSource={ingest} /></div>
            <dl className="mt-10 grid sm:grid-cols-3 border-t border-line">
              {STEPS.map(([n, t, d]) => (
                <div key={n} className="py-5 sm:pr-6 sm:[&:not(:first-child)]:pl-6 sm:[&:not(:first-child)]:border-l border-line">
                  <dt className="label">{n}</dt>
                  <dd className="mt-2 font-medium">{t}</dd>
                  <dd className="text-sm text-mute mt-1">{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {status === 'processing' && (
          <div className="max-w-xl mx-auto mt-10 sm:mt-20 border border-line rounded-md bg-panel p-8">
            {original && <img src={original.url} alt="" className="mx-auto max-h-48 rounded-sm opacity-50 mb-8" />}
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm">{progress.label}</span>
              <span className="label">{progress.pct}%</span>
            </div>
            <div className="h-0.5 bg-line">
              <div className="h-full bg-accent transition-all" style={{ width: `${progress.pct}%` }} />
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="max-w-xl mx-auto mt-20 border border-line rounded-md bg-panel p-8 text-center space-y-5">
            <p className="font-medium">This image could not be processed.</p>
            <p className="text-sm text-mute">Try a different file, or a smaller one.</p>
            <Button onClick={reset}>Start over</Button>
          </div>
        )}

        {status === 'done' && editing && (
          <Editor
            originalUrl={original.url}
            cutoutUrl={cutout}
            onCancel={() => setEditing(false)}
            onApply={(blob) => { setCutout(URL.createObjectURL(blob)); setEditing(false) }}
          />
        )}

        {status === 'done' && !editing && (
          <Shell
            stage={
              <CompareSlider
                before={original.url}
                after={cutout}
                afterClass={bg.type === 'transparent' ? 'checker' : ''}
                afterStyle={previewStyle}
              />
            }
            side={
              <>
                <Section title="File">
                  <p className="text-sm truncate font-mono">{original.name}</p>
                </Section>
                <Section title="Background">
                  <BackgroundPicker bg={bg} setBg={setBg} />
                </Section>
                <Section title="Refine">
                  <Button className="w-full" onClick={() => setEditing(true)}>
                    <IconWand /> Fix missed parts
                  </Button>
                </Section>
                <div className="p-5 mt-auto space-y-2">
                  <Button variant="primary" className="w-full" onClick={download}>
                    <IconDownload /> Download PNG
                  </Button>
                  <Button variant="ghost" className="w-full" onClick={reset}>New image</Button>
                </div>
              </>
            }
          />
        )}
      </main>
    </div>
  )
}