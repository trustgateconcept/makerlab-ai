/**
 * Research data service (P1): live YouTube Data API ingestion with a
 * server-side cache, falling back to the client's seeded sample data when
 * no API key is configured.
 *
 * Quota discipline (default quota is 10,000 units/day):
 *  - search.list costs 100 units, videos.list / channels.list cost 1 each
 *  - a topic refresh is ~101 units; channels refresh ~101 units
 *  - results are cached for ttlMs (default 6h) per key, single-flighted
 *  - stale entries are served immediately while a background refresh runs
 *
 * "Interest" here is honestly derived from live video view counts
 * (normalised to the top result), not a Google Trends index — the UI labels
 * it as live YouTube data with its fetch timestamp.
 */

export function createResearchService({
  db,
  apiKey = '',
  baseUrl = 'https://www.googleapis.com/youtube/v3',
  ttlMs = 6 * 3600 * 1000,
  fetchImpl = fetch,
  now = () => Date.now(),
  log = console.log,
}) {
  const inflight = new Map()
  // Quota guard: once Google reports quotaExceeded / dailyLimitExceeded we
  // stop calling until the Pacific-midnight reset (quota resets then).
  let quotaBlockedUntil = 0
  const quotaResetAt = (t) => {
    const d = new Date(t)
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 8, 0, 0)
  }
  const isQuotaError = (e) => /quota/i.test(String(e && e.message || ''))

  function getCached(key) {
    const row = db.prepare('SELECT * FROM research_cache WHERE key = ?').get(key)
    if (!row) return null
    return {
      payload: JSON.parse(row.payload),
      source: row.source,
      updatedAt: row.fetched_at,
      fresh: now() - row.fetched_at < ttlMs,
    }
  }

  function putCache(key, payload, source) {
    db.prepare(
      'INSERT INTO research_cache (key, payload, source, fetched_at) VALUES (?, ?, ?, ?) ' +
      'ON CONFLICT(key) DO UPDATE SET payload = excluded.payload, source = excluded.source, fetched_at = excluded.fetched_at',
    ).run(key, JSON.stringify(payload), source, now())
  }

  async function yt(path, params) {
    const url = `${baseUrl}${path}?${new URLSearchParams({ ...params, key: apiKey })}`
    const res = await fetchImpl(url)
    if (!res.ok) throw new Error(`YouTube API ${res.status} on ${path}: ${(await res.text()).slice(0, 1200)}`)
    return res.json()
  }

  function singleFlight(key, fn) {
    if (inflight.has(key)) return inflight.get(key)
    const p = fn().finally(() => inflight.delete(key))
    inflight.set(key, p)
    return p
  }

  async function refreshTopic(topic) {
    if (!apiKey) return { skipped: 'no_api_key' }
    const t0 = now()
    if (quotaBlockedUntil > t0) return { skipped: 'quota_exceeded' }
    const key = `topic:${topic.toLowerCase()}`
    return singleFlight(key, async () => {
      const publishedAfter = new Date(now() - 30 * 864e5).toISOString()
      const searchItems = []
      let videos = []
      try {
        const search = await yt('/search', { part: 'snippet', type: 'video', q: topic, order: 'viewCount', maxResults: '10', publishedAfter })
        for (const i of (search.items || [])) {
          if (i.id?.videoId) searchItems.push({ id: i.id.videoId, title: i.snippet?.title || 'Untitled', channel: i.snippet?.channelTitle || '', publishedAt: i.snippet?.publishedAt || '' })
        }
      } catch (e) {
        if (isQuotaError(e)) { quotaBlockedUntil = quotaResetAt(now()); log(`[research] quota guard ON until ${new Date(quotaBlockedUntil).toISOString()} (${topic})`) }
        throw e
      }
      const ids = searchItems.map(i => i.id)
      if (ids.length) {
        try {
          const detail = await yt('/videos', { part: 'statistics,snippet', id: ids.join(',') })
          videos = (detail.items || []).map(v => ({
            title: v.snippet?.title || 'Untitled',
            channel: v.snippet?.channelTitle || '',
            views: Number(v.statistics?.viewCount || 0),
            likes: Number(v.statistics?.likeCount || 0),
            comments: Number(v.statistics?.commentCount || 0),
            publishedAt: v.snippet?.publishedAt || '',
            url: `https://www.youtube.com/watch?v=${v.id}`,
          }))
        } catch (e) {
          if (isQuotaError(e)) { quotaBlockedUntil = quotaResetAt(now()); log(`[research] quota guard ON until ${new Date(quotaBlockedUntil).toISOString()} (${topic})`) }
          // Fall back to search-only rows: titles/channels are real data.
          videos = searchItems.map(i => ({ title: i.title, channel: i.channel, views: 0, likes: 0, comments: 0, publishedAt: i.publishedAt, url: `https://www.youtube.com/watch?v=${i.id}` }))
        }
      }
      const maxViews = Math.max(1, ...videos.map(v => v.views))
      const points = [...videos]
        .sort((a, b) => a.publishedAt.localeCompare(b.publishedAt))
        .map(v => ({
          label: new Date(v.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          value: Math.round((v.views / maxViews) * 100),
        }))
      const totalViews = videos.reduce((a, v) => a + v.views, 0)
      const payload = {
        topic,
        points,
        stats: {
          videos: videos.length,
          totalViews,
          avgViews: videos.length ? Math.round(totalViews / videos.length) : 0,
          topViews: maxViews === 1 && !videos.length ? 0 : maxViews,
          engagement: totalViews ? Math.round((videos.reduce((a, v) => a + v.likes + v.comments, 0) / totalViews) * 1000) / 10 : 0,
        },
        videos: videos.slice(0, 5),
      }
      putCache(key, payload, 'youtube')
      log(`[research] refreshed topic "${topic}" (${videos.length} videos)`)
      return payload
    })
  }

  async function refreshChannels(q) {
    if (!apiKey) return { skipped: 'no_api_key' }
    if (quotaBlockedUntil > now()) return { skipped: 'quota_exceeded' }
    const key = `channels:${q.toLowerCase()}`
    return singleFlight(key, async () => {
      let searchItems = []
      let channels = []
      try {
        const search = await yt('/search', { part: 'snippet', type: 'channel', q, maxResults: '12' })
        searchItems = (search.items || []).filter(i => i.id?.channelId).map(i => ({ id: i.id.channelId, title: i.snippet?.title || 'Channel', customUrl: i.snippet?.customUrl || '', publishedAt: i.snippet?.publishedAt || '', thumbnail: i.snippet?.thumbnails?.default?.url || '' }))
      } catch (e) {
        if (isQuotaError(e)) { quotaBlockedUntil = quotaResetAt(now()); log(`[research] quota guard ON until ${new Date(quotaBlockedUntil).toISOString()} (channels)`) }
        throw e
      }
      const ids = searchItems.map(i => i.id)
      if (ids.length) {
        try {
          const detail = await yt('/channels', { part: 'snippet,statistics', id: ids.join(',') })
          channels = (detail.items || []).map(c => ({
            name: c.snippet?.title || 'Channel',
            handle: c.snippet?.customUrl || '',
            subs: Number(c.statistics?.subscriberCount || 0),
            views: Number(c.statistics?.viewCount || 0),
            videos: Number(c.statistics?.videoCount || 0),
            publishedAt: c.snippet?.publishedAt || '',
            thumbnail: c.snippet?.thumbnails?.default?.url || '',
          }))
        } catch (e) {
          if (isQuotaError(e)) { quotaBlockedUntil = quotaResetAt(now()); log(`[research] quota guard ON until ${new Date(quotaBlockedUntil).toISOString()} (channels)`) }
          channels = searchItems.map(i => ({ name: i.title, handle: i.customUrl, subs: 0, views: 0, videos: 0, publishedAt: i.publishedAt, thumbnail: i.thumbnail }))
        }
      }
      const payload = { q, channels }
      putCache(key, payload, 'youtube')
      log(`[research] refreshed channels "${q}" (${channels.length} channels)`)
      return payload
    })
  }

  async function getTopic(topic) {
    const key = `topic:${topic.toLowerCase()}`
    const cached = getCached(key)
    if (cached?.fresh) return { ...cached.payload, source: cached.source, updatedAt: cached.updatedAt, stale: false }
    if (!apiKey) return cached ? { ...cached.payload, source: cached.source, updatedAt: cached.updatedAt, stale: true } : null
    if (cached) {
      void refreshTopic(topic).catch(e => console.error('[research] background refresh failed', e.message))
      return { ...cached.payload, source: cached.source, updatedAt: cached.updatedAt, stale: true }
    }
    const payload = await refreshTopic(topic)
    if (payload?.skipped) return null
    const fresh = getCached(key)
    return fresh ? { ...fresh.payload, source: fresh.source, updatedAt: fresh.updatedAt, stale: false } : null
  }

  async function getChannels(q) {
    const key = `channels:${q.toLowerCase()}`
    const cached = getCached(key)
    if (cached?.fresh) return { ...cached.payload, source: cached.source, updatedAt: cached.updatedAt, stale: false }
    if (!apiKey) return cached ? { ...cached.payload, source: cached.source, updatedAt: cached.updatedAt, stale: true } : null
    if (cached) {
      void refreshChannels(q).catch(e => console.error('[research] background refresh failed', e.message))
      return { ...cached.payload, source: cached.source, updatedAt: cached.updatedAt, stale: true }
    }
    const payload = await refreshChannels(q)
    if (payload?.skipped) return null
    const fresh = getCached(key)
    return fresh ? { ...fresh.payload, source: fresh.source, updatedAt: fresh.updatedAt, stale: false } : null
  }

  async function refreshAll(topics) {
    let refreshed = 0
    const errors = []
    let skipped = 0
    for (const topic of topics) {
      if (quotaBlockedUntil > now()) { skipped = topics.length - refreshed - errors.length; break }
      try {
        const r = await refreshTopic(topic)
        if (r && !r.skipped) refreshed++
        else if (r?.skipped) skipped++
      } catch (e) {
        errors.push(`${topic}: ${e.message}`)
        if (isQuotaError(e)) break
      }
    }
    return { refreshed, errors, skipped }
  }

  function status() {
    const rows = db.prepare('SELECT key, source, fetched_at FROM research_cache ORDER BY fetched_at DESC LIMIT 50').all()
    return {
      mode: apiKey ? 'live' : 'sample',
      hasKey: !!apiKey,
      quotaBlockedUntil: quotaBlockedUntil || null,
      entries: rows.map(r => ({ key: r.key, source: r.source, updatedAt: r.fetched_at })),
    }
  }

  return { getTopic, getChannels, refreshTopic, refreshChannels, refreshAll, status, configured: !!apiKey }
}
