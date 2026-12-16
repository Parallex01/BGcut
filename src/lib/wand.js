// Magic remove: makes transparent every pixel whose ORIGINAL colour is close to the clicked pixel.
// src = original RGBA pixels, dst = current cut-out RGBA pixels (modified in place).
// contiguous=true  -> only the connected region around the click
// contiguous=false -> every similar pixel in the whole image
export function wandRemove(src, dst, w, h, x, y, tolerance, contiguous = true) {
  const xi = Math.min(w - 1, Math.max(0, Math.floor(x)))
  const yi = Math.min(h - 1, Math.max(0, Math.floor(y)))
  const si = (yi * w + xi) * 4
  const sr = src[si], sg = src[si + 1], sb = src[si + 2]
  const tol2 = tolerance * tolerance

  const close = (p) => {
    const dr = src[p] - sr, dg = src[p + 1] - sg, db = src[p + 2] - sb
    return dr * dr + dg * dg + db * db <= tol2
  }

  let removed = 0
  if (!contiguous) {
    for (let p = 0; p < w * h * 4; p += 4) {
      if (close(p)) { if (dst[p + 3] !== 0) removed++; dst[p + 3] = 0 }
    }
    return removed
  }

  const visited = new Uint8Array(w * h)
  const stack = new Int32Array(w * h)
  let sp = 0
  stack[sp++] = yi * w + xi
  visited[yi * w + xi] = 1
  while (sp > 0) {
    const idx = stack[--sp]
    const p = idx * 4
    if (dst[p + 3] !== 0) removed++
    dst[p + 3] = 0
    const px = idx % w
    const py = (idx - px) / w
    if (px > 0 && !visited[idx - 1] && close(p - 4)) { visited[idx - 1] = 1; stack[sp++] = idx - 1 }
    if (px < w - 1 && !visited[idx + 1] && close(p + 4)) { visited[idx + 1] = 1; stack[sp++] = idx + 1 }
    if (py > 0 && !visited[idx - w] && close(p - w * 4)) { visited[idx - w] = 1; stack[sp++] = idx - w }
    if (py < h - 1 && !visited[idx + w] && close(p + w * 4)) { visited[idx + w] = 1; stack[sp++] = idx + w }
  }
  return removed
}
