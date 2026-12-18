// Helpers for getting an image into the app from: files, clipboard, drag & drop, or a URL.
export const MAX_MB = 15

const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif', 'image/bmp': 'bmp' }

// Accepts plain text / a uri-list and returns the first usable http(s) or data:image URL, else null.
export function cleanUrl(text) {
  const line = (text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l && !l.startsWith('#'))
  if (!line) return null
  return /^(https?:\/\/|data:image\/)/i.test(line) ? line : null
}

function nameFromUrl(url, type) {
  const ext = EXT[type] || 'png'
  try {
    if (url.startsWith('data:')) return `image.${ext}`
    const last = decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).pop() || '')
    if (/\.(png|jpe?g|webp|gif|avif|bmp)$/i.test(last)) return last
    return `${last.replace(/[^\w.-]+/g, '-') || 'image'}.${ext}`
  } catch {
    return `image.${ext}`
  }
}

export async function fileFromUrl(raw) {
  const url = cleanUrl(raw)
  if (!url) throw new Error('That is not an image link. Paste a full address starting with http:// or https://')

  let blob
  try {
    const res = await fetch(url, { mode: 'cors' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    blob = await res.blob()
  } catch {
    throw new Error(
      "This site doesn't allow its images to be loaded directly. Right-click the image, choose Copy image, then press Ctrl+V here. Or save it and upload the file.",
    )
  }
  if (!blob.type.startsWith('image/')) throw new Error('That link is not an image.')
  if (blob.size > MAX_MB * 1024 * 1024) throw new Error(`Image exceeds ${MAX_MB} MB.`)
  return new File([blob], nameFromUrl(url, blob.type), { type: blob.type })
}

// Reads a paste or drop DataTransfer. Returns { file } | { url } | null.
export function readTransfer(dt) {
  if (!dt) return null
  const direct = [...(dt.files || [])].find((f) => f.type.startsWith('image/'))
  if (direct) return { file: direct }
  for (const item of dt.items || []) {
    if (item.kind === 'file' && item.type.startsWith('image/')) {
      const f = item.getAsFile()
      if (f) return { file: f }
    }
  }
  const url = cleanUrl(dt.getData?.('text/uri-list') || dt.getData?.('text/plain') || '')
  return url ? { url } : null
}

// For the "Paste" button (uses the async Clipboard API; needs permission and https/localhost).
export async function readClipboardButton() {
  const items = await navigator.clipboard.read()
  for (const item of items) {
    const type = item.types.find((t) => t.startsWith('image/'))
    if (type) {
      const blob = await item.getType(type)
      return { file: new File([blob], `pasted.${EXT[type] || 'png'}`, { type }) }
    }
  }
  const url = cleanUrl(await navigator.clipboard.readText())
  return url ? { url } : null
}