/**
 * Minimal dependency-free PDF writer (Hero 3).
 *
 * Generates a valid, print-ready PDF from document sections using only the
 * standard 14 fonts (Helvetica / Helvetica-Bold), hand-built xref tables —
 * no jsPDF, no network, no fonts to embed. Text is sanitised to Latin-1-ish
 * ASCII (curly quotes and dashes are normalised first), so byte offsets in
 * the xref table are exact.
 */

export type DocSection = { heading: string; body: string }

function san(s: string): string {
  return s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[—–]/g, '-')
    .replace(/•/g, '-')
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7E]/g, '?')
}

function esc(s: string): string {
  return san(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

function wrap(text: string, width: number): string[] {
  const words = san(text).split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w
    if (next.length > width && cur) {
      lines.push(cur)
      cur = w.length > width ? w.slice(0, width) : w
    } else {
      cur = next
    }
  }
  if (cur) lines.push(cur)
  return lines.length ? lines : ['']
}

type Line = { text: string; font: 'F1' | 'F2'; size: number; gapBefore: number }
type Placed = Line & { y: number }

export function buildPdf(title: string, kind: string, subtitle: string, sections: DocSection[]): Blob {
  const lines: Line[] = [
    { text: title, font: 'F2', size: 24, gapBefore: 0 },
    { text: `${kind} - made with NichePilot Lab`, font: 'F1', size: 11, gapBefore: 8 },
  ]
  if (subtitle) lines.push({ text: subtitle, font: 'F1', size: 11, gapBefore: 4 })
  lines.push({ text: '', font: 'F1', size: 11, gapBefore: 20 })
  sections.forEach((s, i) => {
    lines.push({ text: `${i + 1}. ${s.heading}`, font: 'F2', size: 15, gapBefore: i === 0 ? 0 : 18 })
    for (const l of wrap(s.body, 86)) lines.push({ text: l, font: 'F1', size: 11, gapBefore: 2 })
  })

  const PAGE_W = 595
  const PAGE_H = 842
  const MARGIN = 56
  const TOP = PAGE_H - 64
  const pages: Placed[][] = []
  let cur: Placed[] = []
  let y = TOP
  for (const ln of lines) {
    const lh = ln.size + 5 + ln.gapBefore
    if (y - lh < MARGIN && cur.length) {
      pages.push(cur)
      cur = []
      y = TOP
    }
    y -= lh
    cur.push({ ...ln, y })
  }
  if (cur.length || !pages.length) pages.push(cur)

  const enc = new TextEncoder()
  let out = ''
  const offsets = new Map<number, number>()
  const add = (s: string) => { out += s }
  const beginObj = (n: number) => { offsets.set(n, enc.encode(out).length); add(`${n} 0 obj\n`) }

  add('%PDF-1.4\n')
  beginObj(1); add('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')
  const kids = pages.map((_, i) => `${5 + i * 2} 0 R`).join(' ')
  beginObj(2); add(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>\nendobj\n`)
  beginObj(3); add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n')
  beginObj(4); add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n')

  pages.forEach((page, i) => {
    const pageNum = 5 + i * 2
    const contentNum = pageNum + 1
    const stream = page
      .map(l => `BT /${l.font} ${l.size} Tf 1 0 0 1 ${MARGIN} ${l.y.toFixed(1)} Tm (${esc(l.text)}) Tj ET`)
      .join('\n')
    beginObj(pageNum)
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentNum} 0 R >>\nendobj\n`)
    beginObj(contentNum)
    add(`<< /Length ${enc.encode(stream).length} >>\nstream\n${stream}\nendstream\nendobj\n`)
  })

  const count = 4 + pages.length * 2 + 1
  const xrefOffset = enc.encode(out).length
  add(`xref\n0 ${count}\n0000000000 65535 f \n`)
  for (let n = 1; n < count; n++) {
    add(`${String(offsets.get(n) ?? 0).padStart(10, '0')} 00000 n \n`)
  }
  add(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`)

  return new Blob([enc.encode(out)], { type: 'application/pdf' })
}
