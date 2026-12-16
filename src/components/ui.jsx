export const Label = ({ children, className = '' }) => <div className={`label ${className}`}>{children}</div>

export function Section({ title, right, children, className = '' }) {
  return (
    <section className={`p-5 border-b border-line ${className}`}>
      {(title || right) && (
        <div className="flex items-center justify-between mb-3">
          <Label>{title}</Label>
          {right}
        </div>
      )}
      {children}
    </section>
  )
}

export function Button({ variant = 'secondary', className = '', children, ...props }) {
  const base =
    'h-10 px-4 rounded-md text-sm font-medium inline-flex items-center justify-center gap-2 transition disabled:opacity-35 disabled:pointer-events-none'
  const variants = {
    primary: 'bg-accent text-black hover:brightness-90',
    secondary: 'bg-raised border border-line text-ink hover:border-mute',
    ghost: 'text-mute hover:text-ink',
  }
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  )
}

export function Slider({ label, value, min, max, onChange, suffix = '' }) {
  return (
    <label className="block">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-ink">{label}</span>
        <span className="label">{value}{suffix}</span>
      </div>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(+e.target.value)} className="w-full accent-accent" />
    </label>
  )
}

// Two-pane workspace: stage on the left, inspector on the right.
export function Shell({ stage, side }) {
  return (
    <div className="grid lg:grid-cols-[1fr_330px] border border-line rounded-md overflow-hidden bg-panel">
      <div className="p-4 sm:p-6 grid place-items-center min-h-[420px] bg-bg">{stage}</div>
      <aside className="border-t lg:border-t-0 lg:border-l border-line flex flex-col">{side}</aside>
    </div>
  )
}

const Icon = ({ children, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)
export const IconUpload = (p) => <Icon {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" x2="12" y1="3" y2="15" /></Icon>
export const IconDownload = (p) => <Icon {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" /></Icon>
export const IconEraser = (p) => <Icon {...p}><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" /><path d="M22 21H7" /><path d="m5 11 9 9" /></Icon>
export const IconBrush = (p) => <Icon {...p}><path d="m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08" /><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z" /></Icon>
export const IconWand = (p) => <Icon {...p}><path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72" /><path d="m14 7 3 3" /><path d="M5 6v4" /><path d="M19 14v4" /><path d="M10 2v2" /><path d="M7 8H3" /><path d="M21 16h-4" /><path d="M11 3H9" /></Icon>
export const IconUndo = (p) => <Icon {...p}><path d="M3 7v6h6" /><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" /></Icon>
export const IconRedo = (p) => <Icon {...p}><path d="M21 7v6h-6" /><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" /></Icon>
