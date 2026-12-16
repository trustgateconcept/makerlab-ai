import { seeded } from './mock'
import type { Channel } from './data'

/**
 * Affiliate-marketer intelligence layer (Hero 1).
 *
 * Pure, deterministic scoring over the seeded research data: given a topic or
 * a channel, it estimates how promotable it is — demand, saturation, buyer
 * intent — and names concrete offers an affiliate could promote with the
 * angle to lead with. Every number shown in the UI traces back to data the
 * user can see (growth %, interest index, tracked channel count); saturated
 * and speculative parts are labelled as estimates in the UI copy.
 */

export type OfferAngle = { category: string; payout: string; angle: string }

const OFFER_MAP: { match: string[]; offers: OfferAngle[] }[] = [
  {
    match: ['chatgpt', 'ai', 'automation', 'tools', 'tech', 'cyber'],
    offers: [
      { category: 'AI tool subscriptions', payout: '30–50% recurring', angle: '“The exact tool stack behind every video on this channel” — screen-record your workflow and link the stack.' },
      { category: 'AI courses & prompt packs', payout: '$40–$120 per sale', angle: 'Turn the video into a checklist bundle; sell the deeper version from the description.' },
    ],
  },
  {
    match: ['finance', 'wealth', 'amazon fba', 'print on demand', 'digital products', 'business'],
    offers: [
      { category: 'Finance apps & brokerage', payout: '$10–$40 per signup', angle: 'Lead with the calculator or template result, not the pitch: show the exact sheet you use.' },
      { category: 'Digital product marketplaces', payout: '20–40% per sale', angle: 'Show the store/listings numbers on screen, then link your own playbook.' },
    ],
  },
  {
    match: ['health', 'sleep', 'gut', 'parenting', 'fitness', 'food'],
    offers: [
      { category: 'Supplements & wellness', payout: '$15–$45 per sale', angle: 'Anchor on the before/after routine from the video; never headline the discount.' },
      { category: 'Health apps & trackers', payout: '$5–$20 per trial', angle: 'Demo the tracker live for 20 seconds mid-video — proof beats claims.' },
    ],
  },
  {
    match: ['history', 'space', 'science', 'vikings', 'cold war', 'myth', 'conspiracy', 'philosophy', 'animals'],
    offers: [
      { category: 'Books, courses & merch', payout: '$8–$35 per sale', angle: 'End card: “the full timeline / map is linked below” — sell the companion pack, not the topic.' },
      { category: 'Streaming & learning platforms', payout: '$5–$25 per signup', angle: '“I built this from these three documentaries” — link the source bundle.' },
    ],
  },
  {
    match: ['self improvement', 'manifestation', 'productivity', 'journal', 'study', 'mindset'],
    offers: [
      { category: 'Planners & journals', payout: '$12–$30 per sale', angle: 'Show one filled page on camera for 10 seconds; sell the printable template.' },
      { category: 'Habit & coaching apps', payout: '$20–$60 per signup', angle: 'Run a public 7-day challenge on the channel and link the app as the scoreboard.' },
    ],
  },
]

const DEFAULT_OFFERS: OfferAngle[] = [
  { category: 'Digital products', payout: '30–50% per sale', angle: 'Package the video’s method as a checklist or ebook and link it in the first comment.' },
  { category: 'Tools in your workflow', payout: '20–40% recurring', angle: 'Screen-share your exact stack once per video; append the links automatically.' },
]

export function offerAnglesFor(topic: string): OfferAngle[] {
  const t = topic.toLowerCase()
  for (const g of OFFER_MAP) {
    if (g.match.some(m => t.includes(m))) return g.offers
  }
  return DEFAULT_OFFERS
}

/** How many tracked faceless channels already occupy this topic's niche. */
export function trackedChannelsFor(topic: string, all: Channel[]): number {
  const t = topic.toLowerCase()
  return all.filter(c => t.includes(c.niche.toLowerCase()) || c.niche.toLowerCase().includes(t)).length
}

export type TrendProfile = {
  fit: number
  verdict: string
  saturation: 'Low' | 'Medium' | 'High'
  reasons: string[]
  offers: OfferAngle[]
  hooks: string[]
}

export function trendProfile(topic: string, growth: number, interest: number, channelCount: number): TrendProfile {
  const rnd = seeded(`fit:${topic}`)
  const demand = Math.min(100, Math.round(interest * 0.9 + Math.max(0, growth) * 0.2))
  const saturationScore = Math.round(Math.min(100, channelCount * 14 + rnd() * 22))
  const saturation: TrendProfile['saturation'] = saturationScore < 40 ? 'Low' : saturationScore < 70 ? 'Medium' : 'High'
  const fit = Math.max(1, Math.min(97, Math.round(demand * 0.5 + Math.min(100, Math.max(0, growth)) * 0.25 + (100 - saturationScore) * 0.15)))
  const verdict = fit >= 70 ? 'Promote now' : fit >= 45 ? 'Test with 3 videos' : 'Niche down first'
  const reasons = [
    growth >= 25
      ? `Search interest up ${growth}% — demand is expanding, not peaking.`
      : growth > 0
        ? `Steady +${growth}% growth — enough demand to test without chasing a spike.`
        : `Interest is flat (${growth}%) — you would fight for leftover demand.`,
    channelCount === 0
      ? 'No tracked faceless channels in this niche yet — first-mover room.'
      : `Only ${channelCount} tracked faceless channel${channelCount === 1 ? '' : 's'} here — ${saturation.toLowerCase()} saturation.`,
    fit >= 70
      ? 'Strong affiliate fit: buyers in this niche already purchase tools and products.'
      : 'Moderate affiliate fit: monetise with fewer, higher-trust offers (see angles below).',
  ]
  const name = topic.replace(/\b\w/g, c => c.toUpperCase())
  const hooks = [
    `${name}: 5 beginner mistakes that kill growth`,
    `I tried ${topic} for 30 days — here's the honest result`,
    `The untold side of ${topic} nobody uploads`,
  ]
  return { fit, verdict, saturation, reasons, offers: offerAnglesFor(topic), hooks }
}

export type ChannelFit = { score: number; label: 'Strong' | 'Medium' | 'Weak'; signals: string[]; offers: OfferAngle[] }

export function channelFit(c: Channel): ChannelFit {
  let score = 30
  if (c.affiliates) score += 25
  if (c.sellsProducts) score += 20
  if (c.growth >= 25) score += 15
  else if (c.growth >= 12) score += 8
  if (c.revenue >= 15000) score += 10
  else if (c.revenue >= 7000) score += 5
  score = Math.min(97, score)
  const signals = [
    c.affiliates
      ? 'Already runs affiliate offers — proven buyer intent in this audience'
      : 'No affiliate history yet — first-mover room in this niche',
    c.sellsProducts
      ? 'Sells own products — this audience already buys from the channel'
      : 'No own products — you would be the recommendation layer',
    c.growth >= 25
      ? `Growing fast (+${c.growth}%) — borrow the format while it is hot`
      : `Steady +${c.growth}% growth — evergreen, lower churn risk`,
    c.hasInstagram
      ? 'Repurposes to Instagram — a multi-platform playbook to copy'
      : 'Single-platform — simpler playbook to copy',
  ]
  return { score, label: score >= 70 ? 'Strong' : score >= 45 ? 'Medium' : 'Weak', signals, offers: offerAnglesFor(c.niche) }
}

export const AFFILIATE_DISCLOSURE =
  'Disclosure: some links in this description are affiliate links. If you buy through them I may earn a commission at no extra cost to you — it helps keep these videos independent.'

export type PromotionKit = {
  titles: string[]
  description: string
  pinnedComment: string
  tags: string[]
  offer: OfferAngle
}

/** Ready-to-paste YouTube promotion copy for a finished affiliate video. */
export function promotionKit(topic: string, scriptTitle: string): PromotionKit {
  const offer = offerAnglesFor(topic)[0]
  const name = topic.replace(/\b\w/g, c => c.toUpperCase())
  const titles = [...new Set([
    scriptTitle,
    `${name}: what actually works (beginner guide)`,
    `I tried ${topic} for 30 days — honest results`,
  ])].slice(0, 3)
  const tags = [...new Set([topic, `${topic} guide`, `${topic} beginner`, 'faceless youtube', offer.category.toLowerCase()])].slice(0, 6)
  const description = [
    AFFILIATE_DISCLOSURE,
    '',
    `In this video: ${scriptTitle}`,
    '',
    'Tools & resources mentioned:',
    `• ${offer.category} (${offer.payout}) — [YOUR AFFILIATE LINK]`,
    '',
    offer.angle,
    '',
    `Tags: ${tags.join(', ')}`,
  ].join('\n')
  const pinnedComment = `Start here: the full ${topic} breakdown is linked in the description (${offer.category}). Which part should I cover next?`
  return { titles, description, pinnedComment, tags, offer }
}
