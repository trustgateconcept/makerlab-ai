export type Plan = 'free' | 'pro' | 'premium' | 'ultimate'

export type VideoFormat = {
  id: string
  name: string
  ratio: string
  blurb: string
  free: boolean
  badge?: string
}

export const videoFormats: VideoFormat[] = [
  { id: 'long', name: 'Long Form Video', ratio: '16:9 · up to 8 minutes', blurb: 'A wide 16:9 video. Visuals change scene by scene, matched to narration, like a documentary.', free: true },
  { id: 'short', name: 'Short Form Video', ratio: '9:16 · up to 60 seconds', blurb: 'Tall 9:16 video cut fast for Shorts, Reels and TikTok. Same script and voices, phone shaped.', free: true },
  { id: 'podcast', name: 'Animated AI Podcast', ratio: 'Two hosts · up to 8 minutes', blurb: 'Two AI hosts talk your topic through in one animated studio scene, with two voices.', free: true },
  { id: 'single', name: 'Single Scene Video', ratio: '16:9 · up to 8 minutes', blurb: 'One striking subject held on screen with bold animated captions beside it.', free: true },
  { id: 'dragdrop', name: 'Drag & Drop Video', ratio: 'Your own pictures', blurb: 'Drag in up to 40 pictures; we write the script, record the voice and cut the video around them.', free: true },
  { id: 'movie', name: 'Drag & Drop Movie', ratio: 'Your own clips · up to 8 minutes', blurb: 'Drop clips from Google Flow, Veo or anywhere and we cut them into one finished movie.', free: true },
  { id: 'avatar', name: 'AI Avatar Video', ratio: 'Premium and Ultimate', blurb: 'A talking AI avatar speaks your script between your AI scenes. Pick an avatar and a voice.', free: false, badge: 'Paid' },
  { id: 'whiteboard', name: 'Whiteboard Animation', ratio: 'Premium and Ultimate', blurb: 'Hand-made coloured sketches on a whiteboard, created line by line, scene by scene.', free: false, badge: 'Paid' },
  { id: 'anim3d', name: '3D Animated Film', ratio: 'Paid with 3D Packs', blurb: 'Pixar-style fully animated film with cast, sets and camera moves.', free: false, badge: 'Paid' },
]

export type Voice = { id: string; name: string; tone: string }
export const voices: Voice[] = [
  { id: 'atlas', name: 'Atlas', tone: 'Deep documentary' },
  { id: 'nova', name: 'Nova', tone: 'Warm narrator' },
  { id: 'juno', name: 'Juno', tone: 'Bright explainer' },
  { id: 'orion', name: 'Orion', tone: 'Calm storyteller' },
  { id: 'sage', name: 'Sage', tone: 'British authority' },
  { id: 'milo', name: 'Milo', tone: 'Casual creator' },
]

export type Channel = {
  id: string
  name: string
  handle: string
  niche: string
  platform: 'youtube' | 'instagram'
  subs: number
  revenue: number
  sellsProducts: boolean
  affiliates: boolean
  hasInstagram: boolean
  growth: number
  gradient: string
}

const g = (a: string, b: string) => `linear-gradient(135deg, ${a}, ${b})`

export const channels: Channel[] = [
  { id: 'c1', name: 'Quiet Cosmos', handle: '@quietcosmos', niche: 'Space', platform: 'youtube', subs: 1840000, revenue: 21400, sellsProducts: true, affiliates: true, hasInstagram: true, growth: 18, gradient: g('#1e1b4b', '#7c3aed') },
  { id: 'c2', name: 'The Stoic Ledger', handle: '@stoicledger', niche: 'Philosophy', platform: 'youtube', subs: 962000, revenue: 11800, sellsProducts: false, affiliates: true, hasInstagram: true, growth: 12, gradient: g('#0f172a', '#0ea5e9') },
  { id: 'c3', name: 'Deep Sleep Lab', handle: '@deepsleeplab', niche: 'Sleep', platform: 'youtube', subs: 721000, revenue: 9400, sellsProducts: true, affiliates: false, hasInstagram: false, growth: 26, gradient: g('#111827', '#6366f1') },
  { id: 'c4', name: 'Ancient Architects', handle: '@ancientarch', niche: 'History', platform: 'youtube', subs: 1450000, revenue: 16700, sellsProducts: false, affiliates: true, hasInstagram: false, growth: 9, gradient: g('#3f2d1d', '#d97706') },
  { id: 'c5', name: 'Mindset Forge', handle: '@mindsetforge', niche: 'Self improvement', platform: 'youtube', subs: 538000, revenue: 6100, sellsProducts: true, affiliates: true, hasInstagram: true, growth: 31, gradient: g('#1c1917', '#ef4444') },
  { id: 'c6', name: 'Animal Atlas', handle: '@animalatlas', niche: 'Animals', platform: 'youtube', subs: 2310000, revenue: 28900, sellsProducts: false, affiliates: false, hasInstagram: true, growth: 14, gradient: g('#052e16', '#22c55e') },
  { id: 'c7', name: 'Wealth Mechanics', handle: '@wealthmech', niche: 'Finance', platform: 'youtube', subs: 812000, revenue: 15300, sellsProducts: true, affiliates: true, hasInstagram: false, growth: 22, gradient: g('#052e2b', '#14b8a6') },
  { id: 'c8', name: 'Mythic Frames', handle: '@mythicframes', niche: 'Mythology', platform: 'youtube', subs: 402000, revenue: 4800, sellsProducts: false, affiliates: false, hasInstagram: false, growth: 37, gradient: g('#2e1065', '#a855f7') },
  { id: 'c9', name: 'Calm Kitchen', handle: '@calmkitchen', niche: 'Food', platform: 'instagram', subs: 288000, revenue: 3600, sellsProducts: true, affiliates: true, hasInstagram: true, growth: 19, gradient: g('#431407', '#f97316') },
  { id: 'c10', name: 'Study Ritual', handle: '@studyritual', niche: 'Productivity', platform: 'instagram', subs: 154000, revenue: 2100, sellsProducts: true, affiliates: false, hasInstagram: true, growth: 44, gradient: g('#172554', '#3b82f6') },
  { id: 'c11', name: 'Cold War Files', handle: '@coldwarfiles', niche: 'History', platform: 'youtube', subs: 674000, revenue: 7300, sellsProducts: false, affiliates: true, hasInstagram: false, growth: 28, gradient: g('#1f2937', '#64748b') },
  { id: 'c12', name: 'Neon Biology', handle: '@neonbio', niche: 'Science', platform: 'youtube', subs: 356000, revenue: 3900, sellsProducts: true, affiliates: false, hasInstagram: true, growth: 33, gradient: g('#0c0a09', '#84cc16') },
  { id: 'c13', name: 'The Journal Habit', handle: '@journalhabit', niche: 'Journaling', platform: 'instagram', subs: 97000, revenue: 1800, sellsProducts: true, affiliates: true, hasInstagram: true, growth: 52, gradient: g('#3b0764', '#ec4899') },
  { id: 'c14', name: 'AI Frontier', handle: '@aifrontier', niche: 'Technology', platform: 'youtube', subs: 1120000, revenue: 19800, sellsProducts: true, affiliates: true, hasInstagram: true, growth: 16, gradient: g('#082f49', '#06b6d4') },
]

export type Trend = { rank: number; topic: string; emoji: string; growth: number; isNew: boolean }
export const growingNiches: Trend[] = [
  { rank: 1, topic: 'chatgpt', emoji: '💬', growth: 128, isNew: false },
  { rank: 2, topic: 'tech news', emoji: '📱', growth: 90, isNew: false },
  { rank: 3, topic: 'animal facts', emoji: '🐾', growth: 75, isNew: false },
  { rank: 4, topic: 'vikings', emoji: '🛡️', growth: 69, isNew: false },
  { rank: 5, topic: 'parenting', emoji: '👶', growth: 54, isNew: false },
  { rank: 6, topic: 'gut health', emoji: '🦠', growth: 49, isNew: true },
  { rank: 7, topic: 'cold war', emoji: '☢️', growth: 48, isNew: false },
  { rank: 8, topic: 'print on demand', emoji: '👕', growth: 45, isNew: false },
  { rank: 9, topic: 'manifestation', emoji: '✨', growth: 42, isNew: false },
  { rank: 10, topic: 'digital products', emoji: '🗂️', growth: 42, isNew: false },
  { rank: 11, topic: 'ai automation', emoji: '⚙️', growth: 41, isNew: false },
  { rank: 12, topic: 'ai tools', emoji: '🤖', growth: 40, isNew: false },
  { rank: 13, topic: 'amazon fba', emoji: '🛒', growth: 38, isNew: false },
  { rank: 14, topic: 'conspiracy theories', emoji: '👁️', growth: 32, isNew: false },
  { rank: 15, topic: 'cybersecurity', emoji: '🔐', growth: 29, isNew: false },
  { rank: 16, topic: 'sleep science', emoji: '💤', growth: 29, isNew: false },
  { rank: 17, topic: 'science facts', emoji: '🔬', growth: 29, isNew: true },
  { rank: 18, topic: 'volcanoes', emoji: '🌋', growth: 28, isNew: true },
  { rank: 19, topic: 'chess', emoji: '♟️', growth: 28, isNew: true },
  { rank: 20, topic: 'diy', emoji: '🔨', growth: 28, isNew: false },
]

export type Store = {
  id: string
  domain: string
  name: string
  focus: string
  channels: string[]
  blog: boolean
  subs: number | null
  products: number
  revenue: number
}
export const stores: Store[] = [
  { id: 's1', domain: 'faithgateway.com', name: 'Faith Gateway', focus: 'Printable Journal', channels: ['Meta', 'Instagram', 'Blog'], blog: true, subs: 41200, products: 38, revenue: 128000 },
  { id: 's2', domain: 'the-dailee.com', name: 'The Dailee', focus: 'Meal Planner', channels: ['Meta', 'Google', 'Instagram'], blog: true, subs: 88000, products: 12, revenue: 96000 },
  { id: 's3', domain: 'entrefine.com', name: 'Entrefine', focus: 'Business Templates', channels: ['Meta', 'Instagram'], blog: false, subs: 24000, products: 21, revenue: 74000 },
  { id: 's4', domain: 'hosannarevival.com', name: 'Hosanna Revival', focus: 'Devotional Printables', channels: ['Meta', 'Google', 'Instagram'], blog: true, subs: 156000, products: 44, revenue: 210000 },
  { id: 's5', domain: 'plantsbasically.com', name: 'Plants Basically', focus: 'Plant Care Guides', channels: ['Meta', 'Instagram'], blog: false, subs: 31000, products: 9, revenue: 42000 },
  { id: 's6', domain: 'books.21-draw.com', name: '21 Draw Books', focus: 'Art Ebooks', channels: ['Meta', 'Instagram'], blog: false, subs: 52000, products: 18, revenue: 88000 },
  { id: 's7', domain: 'berthascookbook.com', name: "Bertha's Cookbook", focus: 'PDF guides · Mexican Cooking', channels: ['YouTube'], blog: false, subs: 197000, products: 6, revenue: 54000 },
  { id: 's8', domain: 'builderbrigade.com', name: 'Builder Brigade', focus: 'Digital Workbook', channels: ['Meta', 'Instagram', 'Blog'], blog: true, subs: 6400, products: 7, revenue: 26000 },
  { id: 's9', domain: 'shop.genspark.ai', name: 'GenSpark Shop', focus: 'AI Templates', channels: ['Meta', 'Instagram'], blog: false, subs: 120000, products: 15, revenue: 132000 },
  { id: 's10', domain: 'theforeverplanner.com', name: 'The Forever Planner', focus: 'Budget Spreadsheet', channels: ['Meta', 'Instagram'], blog: false, subs: 47000, products: 11, revenue: 68000 },
  { id: 's11', domain: 'superfaststartup.com', name: 'Superfast Startup', focus: 'Business Plan Template', channels: ['Meta', 'Instagram', 'Blog'], blog: true, subs: 19000, products: 8, revenue: 35000 },
  { id: 's12', domain: 'unique-song.com', name: 'Unique Song', focus: 'Custom Songs', channels: ['Meta', 'Instagram'], blog: false, subs: 9000, products: 3, revenue: 18000 },
  { id: 's13', domain: 'apebornfitness.com', name: 'Apeborn Fitness', focus: 'Workout Programs', channels: ['Meta', 'Instagram'], blog: false, subs: 73000, products: 14, revenue: 91000 },
  { id: 's14', domain: 'stealthhealthcookbook.com', name: 'Stealth Health', focus: 'Recipe Ebooks', channels: ['Meta', 'Google', 'Instagram'], blog: true, subs: 205000, products: 22, revenue: 264000 },
  { id: 's15', domain: 'notionology.com', name: 'Notionology', focus: 'Notion Templates', channels: ['YouTube', 'Instagram'], blog: false, subs: 34000, products: 27, revenue: 58000 },
  { id: 's16', domain: 'passiveplanners.com', name: 'Passive Planners', focus: 'Digital Planners', channels: ['Meta'], blog: false, subs: 12000, products: 16, revenue: 31000 },
  { id: 's17', domain: 'studywithlily.com', name: 'Study with Lily', focus: 'Study Printables', channels: ['Instagram', 'TikTok'], blog: false, subs: 66000, products: 10, revenue: 44000 },
  { id: 's18', domain: 'theresumelab.com', name: 'The Resume Lab', focus: 'Resume Templates', channels: ['Google', 'Blog'], blog: true, subs: 28000, products: 19, revenue: 72000 },
]

export type PromptTool = { id: string; name: string; desc: string; badge?: string }
export const promptTools: PromptTool[] = [
  { id: 'claude', name: 'Claude', desc: "Anthropic's flagship AI." },
  { id: 'gemini', name: 'Gemini', desc: "Google's powerful multimodal AI." },
  { id: 'notebook', name: 'Gemini Notebook', desc: 'AI research assistant, formerly NotebookLM.' },
  { id: 'chatgpt', name: 'ChatGPT', desc: 'Advanced conversational AI.' },
  { id: 'make', name: 'Make Automations', desc: 'Build Make.com scenarios that run on autopilot.' },
  { id: 'flow', name: 'Google Flow', desc: 'AI video for faceless YouTube.' },
  { id: 'aistudio', name: 'Google AI Studio', desc: 'App and website builder by Google.' },
  { id: 'antigravity', name: 'Google Antigravity', desc: "Google's app builder." },
  { id: 'stitch', name: 'Google Stitch', desc: 'AI-powered app design tool.' },
  { id: 'elevenlabs', name: 'ElevenLabs', desc: 'Make full songs with music and singing.' },
]

export const promptCategories = [
  'Faceless YouTube video',
  'Ebook outline',
  'Digital planner',
  'Landing page copy',
  'Product research',
  'Thumbnail concepts',
  'Email sequence',
]

export type HistoryItem = {
  id: string
  type: 'video' | 'image' | 'ebook' | 'spreadsheet' | 'planner' | 'journal' | 'workbook' | 'website' | 'chat' | 'prompt' | 'competitor'
  title: string
  createdAt: number
  status: 'ready' | 'processing' | 'draft'
  meta?: string
}

export const seedHistory: HistoryItem[] = [
  { id: 'h1', type: 'video', title: 'Why the ocean is still unexplored', createdAt: Date.now() - 86400000 * 1, status: 'ready', meta: 'Long form · 7:12' },
  { id: 'h2', type: 'video', title: '3 habits of highly disciplined people', createdAt: Date.now() - 86400000 * 3, status: 'ready', meta: 'Short · 0:48' },
  { id: 'h3', type: 'image', title: 'Thumbnail — Deep space facts', createdAt: Date.now() - 86400000 * 2, status: 'ready', meta: '1280×720' },
  { id: 'h4', type: 'ebook', title: 'The 30-Day Focus Reset', createdAt: Date.now() - 86400000 * 5, status: 'ready', meta: '12 chapters · PDF' },
  { id: 'h5', type: 'planner', title: '2027 Yearly Planner — Sage', createdAt: Date.now() - 86400000 * 6, status: 'ready', meta: 'Hyperlinked · GoodNotes' },
  { id: 'h6', type: 'chat', title: 'Faceless channel naming ideas', createdAt: Date.now() - 86400000 * 4, status: 'ready', meta: '8 messages' },
  { id: 'h7', type: 'prompt', title: 'YouTube script — cold war', createdAt: Date.now() - 86400000 * 7, status: 'ready', meta: 'ChatGPT' },
]

export const planCatalog: { id: Plan; name: string; monthly: number; annual: number; tagline: string; features: string[]; accent: string }[] = [
  {
    id: 'free', name: 'Free', monthly: 0, annual: 0, tagline: 'Research your niche and try every video type, free forever', accent: 'from-slate-500 to-slate-700',
    features: ['12 free videos, two of every format', 'Up to 8-minute long form, Shorts up to 60s', '3,400+ channels in Faceless Finder', '20 Trend Finder searches a month', '40 AI Coach credits a month', 'Prompt Maker, Store Finder, limited research', '6 free sites from the Website Maker'],
  },
  {
    id: 'pro', name: 'Pro', monthly: 44, annual: 249, tagline: 'Your first faceless channel, plus the full Digital Product Suite', accent: 'from-violet-500 to-indigo-600',
    features: ['80 video minutes a month', '1080p HD quality', '100 AI images a month + Image Maker', 'Digital product makers unlocked', '3D Animated films up to 10 min', 'Full research suite'],
  },
  {
    id: 'premium', name: 'Premium', monthly: 79, annual: 479, tagline: 'Automate publishing with Autopilot and AI avatars', accent: 'from-fuchsia-500 to-purple-600',
    features: ['Everything in Pro', 'Autopilot: plans, makes and posts videos', 'AI avatar videos', 'Whiteboard animation', 'Priority rendering queue', 'Team seats available'],
  },
  {
    id: 'ultimate', name: 'Ultimate', monthly: 149, annual: 899, tagline: 'Maximum output for agencies and teams', accent: 'from-amber-500 to-orange-600',
    features: ['Everything in Premium', 'Highest monthly video minutes', 'Unlimited 3D packs discount', 'All avatar time included', 'Dedicated support', 'Commercial usage rights'],
  },
]
