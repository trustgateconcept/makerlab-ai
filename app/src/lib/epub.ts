/**
 * Minimal dependency-free EPUB writer (Hero 3).
 *
 * Builds a valid EPUB 3 package (OPF + nav + NCX for older readers) using a
 * store-only ZIP writer with a hand-rolled CRC-32 — no JSZip dependency.
 * The `mimetype` entry is written first and uncompressed, as the EPUB spec
 * requires.
 */

import type { DocSection } from './pdf'

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff
  for (let i = 0; i < data.length; i++) crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1 // 2026-01-01

function zipStore(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const enc = new TextEncoder()
  const chunks: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0

  for (const f of files) {
    const nameBytes = enc.encode(f.name)
    const crc = crc32(f.data)
    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true)
    local.setUint16(4, 20, true) // version needed
    local.setUint16(6, 0x0800, true) // UTF-8 filename flag
    local.setUint16(8, 0, true) // store
    local.setUint16(10, 0, true) // time
    local.setUint16(12, DOS_DATE, true)
    local.setUint32(14, crc, true)
    local.setUint32(18, f.data.length, true)
    local.setUint32(22, f.data.length, true)
    local.setUint16(26, nameBytes.length, true)
    local.setUint16(28, 0, true)
    chunks.push(new Uint8Array(local.buffer), nameBytes, f.data)

    const cen = new DataView(new ArrayBuffer(46))
    cen.setUint32(0, 0x02014b50, true)
    cen.setUint16(4, 20, true) // version made by
    cen.setUint16(6, 20, true)
    cen.setUint16(8, 0x0800, true)
    cen.setUint16(10, 0, true)
    cen.setUint16(12, 0, true)
    cen.setUint16(14, DOS_DATE, true)
    cen.setUint32(16, crc, true)
    cen.setUint32(20, f.data.length, true)
    cen.setUint32(24, f.data.length, true)
    cen.setUint16(28, nameBytes.length, true)
    cen.setUint32(42, offset, true)
    central.push(new Uint8Array(cen.buffer), nameBytes)

    offset += 30 + nameBytes.length + f.data.length
  }

  const cdStart = offset
  let cdSize = 0
  for (const c of central) cdSize += c.length
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, files.length, true)
  end.setUint16(10, files.length, true)
  end.setUint32(12, cdSize, true)
  end.setUint32(16, cdStart, true)
  chunks.push(...central, new Uint8Array(end.buffer))

  const total = chunks.reduce((a, c) => a + c.length, 0)
  const out = new Uint8Array(total)
  let pos = 0
  for (const c of chunks) { out.set(c, pos); pos += c.length }
  return out
}

function escXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function uuidFor(text: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  const x = h.toString(16).padStart(8, '0')
  return `${x}-${x.slice(0, 4)}-4${x.slice(1, 4)}-a${x.slice(4, 7)}-${x}${x}`
}

export function buildEpub(title: string, kind: string, subtitle: string, sections: DocSection[]): Blob {
  const enc = new TextEncoder()
  const id = uuidFor(title + kind)
  const modified = '2026-12-16T00:00:00Z'
  const xhtml = (t: string, body: string) =>
    `<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml"><head><title>${escXml(t)}</title></head><body>${body}</body></html>`

  const chapters = sections.map((s, i) => ({
    file: `chapter-${i + 1}.xhtml`,
    title: s.heading,
    data: enc.encode(xhtml(s.heading, `<h1>${escXml(s.heading)}</h1><p>${escXml(s.body)}</p>`)),
  }))
  const titlePage = enc.encode(xhtml(title, `<h1>${escXml(title)}</h1><p>${escXml(subtitle)}</p><p><em>${escXml(kind)} — made with NichePilot Lab</em></p>`))
  const nav = enc.encode(xhtml('Contents',
    `<h1>Contents</h1><nav epub:type="toc" xmlns:epub="http://www.idpf.org/2007/ops"><ol>` +
    `<li><a href="title.xhtml">${escXml(title)}</a></li>` +
    chapters.map(c => `<li><a href="${c.file}">${escXml(c.title)}</a></li>`).join('') +
    `</ol></nav>`))
  const ncx = enc.encode(
    `<?xml version="1.0" encoding="utf-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="urn:uuid:${id}"/></head><docTitle><text>${escXml(title)}</text></docTitle><navMap>` +
    `<navPoint id="np-title" playOrder="1"><navLabel><text>${escXml(title)}</text></navLabel><content src="title.xhtml"/></navPoint>` +
    chapters.map((c, i) => `<navPoint id="np-${i + 2}" playOrder="${i + 2}"><navLabel><text>${escXml(c.title)}</text></navLabel><content src="${c.file}"/></navPoint>`).join('') +
    `</navMap></ncx>`)
  const opf = enc.encode(
    `<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid" version="3.0">` +
    `<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">urn:uuid:${id}</dc:identifier><dc:title>${escXml(title)}</dc:title><dc:creator>NichePilot Lab</dc:creator><dc:language>en</dc:language><meta property="dcterms:modified">${modified}</meta></metadata>` +
    `<manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/><item id="title" href="title.xhtml" media-type="application/xhtml+xml"/>` +
    chapters.map((c, i) => `<item id="ch-${i + 1}" href="${c.file}" media-type="application/xhtml+xml"/>`).join('') +
    `</manifest><spine toc="ncx"><itemref idref="title"/>` +
    chapters.map((_, i) => `<itemref idref="ch-${i + 1}"/>`).join('') +
    `</spine></package>`)
  const container = enc.encode(
    `<?xml version="1.0" encoding="utf-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`)

  const zip = zipStore([
    { name: 'mimetype', data: enc.encode('application/epub+zip') },
    { name: 'META-INF/container.xml', data: container },
    { name: 'OEBPS/content.opf', data: opf },
    { name: 'OEBPS/nav.xhtml', data: nav },
    { name: 'OEBPS/toc.ncx', data: ncx },
    { name: 'OEBPS/title.xhtml', data: titlePage },
    ...chapters.map(c => ({ name: `OEBPS/${c.file}`, data: c.data })),
  ])
  return new Blob([zip.buffer as ArrayBuffer], { type: 'application/epub+zip' })
}
