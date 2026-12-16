// Draws the cut-out on top of the chosen background and returns a PNG/JPG blob.
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

export async function compose(cutoutUrl, bg) {
  const fg = await loadImage(cutoutUrl)
  const canvas = document.createElement('canvas')
  canvas.width = fg.naturalWidth
  canvas.height = fg.naturalHeight
  const ctx = canvas.getContext('2d')

  if (bg.type === 'color') {
    ctx.fillStyle = bg.color
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  } else if (bg.type === 'gradient') {
    const g = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
    g.addColorStop(0, bg.from)
    g.addColorStop(1, bg.to)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  } else if (bg.type === 'image' && bg.url) {
    const img = await loadImage(bg.url)
    // "cover" fit
    const s = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight)
    const w = img.naturalWidth * s
    const h = img.naturalHeight * s
    ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h)
  }

  ctx.drawImage(fg, 0, 0)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}
