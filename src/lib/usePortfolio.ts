import { useCallback, useEffect, useRef, useState } from 'react'
import { backendConfigured, fallbackProjects, fetchCategories, fetchPublishedProjects, type DivisionSlug, type EntryType, type PublicCategory, type PublicProject } from './portfolio'

export type Source = 'live' | 'fallback'
type State = { items: PublicProject[]; total: number; status: 'loading' | 'ready' | 'error'; source: Source; loadingMore: boolean }

/** Published projects with pagination. Falls back to the original static list when no backend is configured.
 *  `types` limits the kinds of entries (e.g. cards only, or the Agency's visuals). */
export function usePublishedProjects(q: { division?: DivisionSlug; category?: string; types?: EntryType[]; featured?: boolean; pageSize?: number }) {
  const pageSize = q.pageSize ?? 12
  const typesKey = q.types?.join(',') ?? ''
  const [s, set] = useState<State>({ items: [], total: 0, status: 'loading', source: backendConfigured ? 'live' : 'fallback', loadingMore: false })
  const reqId = useRef(0)
  const types = typesKey ? (typesKey.split(',') as EntryType[]) : undefined

  const fallback = useCallback(() => {
    let list = fallbackProjects
    if (q.division) list = list.filter(p => p.division.slug === q.division)
    if (q.category) list = list.filter(p => p.category?.slug === q.category)
    if (typesKey) list = list.filter(p => typesKey.split(',').includes(p.entry_type))
    if (q.featured) list = list.slice(0, pageSize)
    return list
  }, [q.division, q.category, q.featured, pageSize, typesKey])

  useEffect(() => {
    const id = ++reqId.current
    if (!backendConfigured) { const items = fallback(); set({ items, total: items.length, status: 'ready', source: 'fallback', loadingMore: false }); return }
    const ac = new AbortController()
    set(x => ({ ...x, status: 'loading' }))
    fetchPublishedProjects({ division: q.division, category: q.category, types, limit: pageSize, signal: ac.signal })
      .then(({ items, total }) => {
        if (id !== reqId.current) return
        // The database is reachable but still empty (e.g. right after setup): keep showing the static portfolio.
        if (total === 0 && !q.category) { const f = fallback(); if (f.length) return set({ items: f, total: f.length, status: 'ready', source: 'fallback', loadingMore: false }) }
        set({ items, total, status: 'ready', source: 'live', loadingMore: false })
      })
      .catch(e => {
        if (ac.signal.aborted || id !== reqId.current) return
        console.warn('[portfolio] live data unavailable, showing static fallback', e)
        const items = fallback(); set({ items, total: items.length, status: items.length ? 'ready' : 'error', source: 'fallback', loadingMore: false })
      })
    return () => ac.abort()
  }, [q.division, q.category, pageSize, fallback, typesKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const loadMore = useCallback(() => {
    if (s.source !== 'live' || s.loadingMore || s.items.length >= s.total) return
    const id = reqId.current
    set(x => ({ ...x, loadingMore: true }))
    fetchPublishedProjects({ division: q.division, category: q.category, types, limit: pageSize, offset: s.items.length })
      .then(({ items, total }) => { if (id === reqId.current) set(x => ({ ...x, items: [...x.items, ...items.filter(n => !x.items.some(o => o.id === n.id))], total, loadingMore: false })) })
      .catch(() => set(x => ({ ...x, loadingMore: false })))
  }, [s.source, s.loadingMore, s.items.length, s.total, q.division, q.category, pageSize, typesKey]) // eslint-disable-line react-hooks/exhaustive-deps

  return { ...s, hasMore: s.source === 'live' && s.items.length < s.total, loadMore }
}

export function useCategories(division?: DivisionSlug) {
  const [cats, setCats] = useState<PublicCategory[]>([])
  useEffect(() => {
    if (!backendConfigured) return
    const ac = new AbortController()
    fetchCategories(division, ac.signal).then(setCats).catch(() => setCats([]))
    return () => ac.abort()
  }, [division])
  return cats
}
