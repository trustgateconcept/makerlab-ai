import type { VideoFormat } from './data'

export const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

export function hash(str: string) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

export function seeded(str: string) {
  let s = hash(str) || 1
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

export function series(key: string, points = 52) {
  const rnd = seeded(key)
  const base = 28 + rnd() * 30
  const slope = (rnd() - 0.35) * 26
  const out: { i: number; label: string; value: number }[] = []
  let v = base
  for (let i = 0; i < points; i++) {
    v += slope / points + (rnd() - 0.5) * 4
    v = Math.max(4, v)
    const d = new Date(2026, 0, 1 + i * 7)
    out.push({ i, label: d.toLocaleDateString('en', { month: 'short', day: 'numeric' }), value: Math.round(v) })
  }
  return out
}

export function hashColor(seed: string) {
  const rnd = seeded(seed)
  const h1 = Math.floor(rnd() * 360)
  const h2 = (h1 + 40 + Math.floor(rnd() * 80)) % 360
  return `linear-gradient(135deg, hsl(${h1} 65% 22%), hsl(${h2} 80% 55%))`
}

const hooks = [
  'Almost everyone gets this wrong.',
  'Here is what nobody tells you about',
  'This changes how you think about',
  'Three minutes from now, you will see',
  'The untold story behind',
  'What if everything you knew about',
]

const middles = [
  'The first thing to understand is the scale of it. The numbers are far larger than most people imagine.',
  'Researchers spent years arguing about this, until a single experiment settled the question.',
  'There is a pattern here that repeats across history, across industries, and across cultures.',
  'What looks like a small detail turns out to be the hinge the whole story swings on.',
  'To see why, you have to go back further than most accounts are willing to.',
  'The surprising part is not that it happened. It is how close it came to never happening at all.',
]

const endings = [
  'And that is why this story still matters today.',
  'Once you see it, you cannot unsee it.',
  'The next chapter is being written right now.',
  'Which leaves one question worth sitting with.',
  'That is the part history tends to leave out.',
]

export type Scene = { n: number; narration: string; visual: string; seconds: number }
export type Script = { title: string; hook: string; scenes: Scene[]; cta: string; words: number; minutes: number }

export function makeScript(topic: string, format?: VideoFormat, tone = 'Documentary'): Script {
  const rnd = seeded(topic + (format?.id ?? '') + tone)
  const sceneCount = format?.id === 'short' ? 4 : 7
  const totalSeconds = format?.id === 'short' ? 52 : 300 + Math.floor(rnd() * 120)
  const scenes: Scene[] = []
  for (let i = 0; i < sceneCount; i++) {
    const vis = [
      `Cinematic wide shot of ${topic}, volumetric light, 35mm`,
      `Macro detail related to ${topic}, shallow depth of field`,
      `Slow aerial drift above ${topic}, dusk palette`,
      `Archival-style stills about ${topic}, film grain`,
      `Split composition contrasting two sides of ${topic}`,
      `Close-up hands working on ${topic}, warm rim light`,
      `Final hero frame summarising ${topic}, bold negative space`,
    ][i % 7]
    scenes.push({
      n: i + 1,
      narration: i === 0 ? `${hooks[Math.floor(rnd() * hooks.length)]} ${topic}.` : `${middles[Math.floor(rnd() * middles.length)]} ${i === sceneCount - 1 ? endings[Math.floor(rnd() * endings.length)] : ''}`.trim(),
      visual: vis,
      seconds: Math.round(totalSeconds / sceneCount),
    })
  }
  const words = scenes.reduce((a, s) => a + s.narration.split(' ').length, 0)
  return {
    title: `${topic.replace(/\b\w/g, c => c.toUpperCase())}`,
    hook: `Why ${topic} matters more than you think`,
    scenes,
    cta: 'Follow for part two.',
    words,
    minutes: +(totalSeconds / 60).toFixed(1),
  }
}

export function coachAnswer(text: string) {
  const t = text.toLowerCase()
  if (/niche|channel|idea/.test(t)) return `Here are three faceless niches worth testing for "${text.slice(0, 60)}":\n\n1. **Sleep + history** — long watch time, evergreen, low competition on 20+ minute compilations.\n2. **Micro-documentaries** — 6–8 minute single-topic videos with a strong hook in the first 8 seconds.\n3. **Tool breakdowns** — fast-moving but easy to rank with search-intent titles.\n\nWant me to draft a 7-day validation plan for the strongest one?`
  if (/script|video/.test(t)) return `Here is a script skeleton you can hand to Video Maker:\n\n• Hook (0:00–0:08): a counterintuitive claim.\n• Context (0:08–0:45): why the obvious explanation fails.\n• Turn (0:45–2:30): the evidence that changes the frame.\n• Payoff (2:30–4:00): what it means for the viewer.\n• CTA: one specific next action.\n\nGive me the topic and I will write the full scene-by-scene narration.`
  if (/product|ebook|planner/.test(t)) return `For a digital product, start with the outcome, not the format:\n\n1. Pick one painful, recurring problem.\n2. Package a 30-day system around it.\n3. Build the smallest sellable version: a 12-page PDF.\n4. Price at $17–$27 and validate before expanding.\n\nI can turn that into a full ebook outline with chapter titles and page counts.`
  return `Good question. Based on your goal, the short answer is: start with the narrowest version you can ship this week, then let real audience data pick the next branch.\n\nConcretely:\n\n• Choose one format and one niche.\n• Publish 3 pieces before judging anything.\n• Track CTR and average view duration, not views.\n\nTell me your niche and I will make the plan specific.`
}

export function makeProductOutline(kind: string, idea: string) {
  const chapters = ['Start here', 'The core method', 'Your first week', 'Templates and checklists', 'Scaling what works', 'Common failure modes', 'Next steps']
  return {
    title: idea || `${kind} — Untitled`,
    subtitle: `A practical ${kind.toLowerCase()} built around ${idea || 'your idea'}`,
    chapters: chapters.map((c, i) => ({
      n: i + 1,
      title: c,
      summary: `A focused chapter on ${c.toLowerCase()} with worked examples, a checklist, and space to apply it immediately.`,
      pages: 3 + Math.round(seeded(idea + c)() * 5),
    })),
  }
}

export function analyzeProduct(url: string) {
  const rnd = seeded(url)
  return {
    score: Math.round(55 + rnd() * 40),
    saturation: ['Low', 'Moderate', 'High'][Math.floor(rnd() * 3)],
    demand: Math.round(40 + rnd() * 55),
    price: `$${(9 + Math.floor(rnd() * 8) * 4.5).toFixed(0)}`,
    verdict: 'Worth building with a narrower angle',
    gaps: [
      'No bundle offer; buyers assemble their own stack elsewhere.',
      'Product page has no outcome-based copy above the fold.',
      'No email capture, so repeat purchase depends on ads.',
    ],
    competitors: Math.round(3 + rnd() * 14),
  }
}
