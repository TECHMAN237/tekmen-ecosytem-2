import { useCallback, useEffect, useRef, useState } from 'react'
import { backendConfigured, fallbackProjects, fetchCategories, fetchPublishedProjects, type DivisionSlug, type PublicCategory, type PublicProject } from './portfolio'

export type Source = 'live' | 'fallback'
type State = { items: PublicProject[]; total: number; status: 'loading' | 'ready' | 'error'; source: Source; loadingMore: boolean }

/** Published projects with pagination. Falls back to the original static list when no backend is configured. */
export function usePublishedProjects(q: { division?: DivisionSlug; category?: string; featured?: boolean; pageSize?: number }) {
  const pageSize = q.pageSize ?? 12
  const [s, set] = useState<State>({ items: [], total: 0, status: 'loading', source: backendConfigured ? 'live' : 'fallback', loadingMore: false })
  const reqId = useRef(0)

  const fallback = useCallback(() => {
    let list = fallbackProjects
    if (q.division) list = list.filter(p => p.division.slug === q.division)
    if (q.category) list = list.filter(p => p.category?.slug === q.category)
    if (q.featured) list = list.slice(0, pageSize)
    return list
  }, [q.division, q.category, q.featured, pageSize])

  useEffect(() => {
    const id = ++reqId.current
    if (!backendConfigured) { const items = fallback(); set({ items, total: items.length, status: 'ready', source: 'fallback', loadingMore: false }); return }
    const ac = new AbortController()
    set(x => ({ ...x, status: 'loading' }))
    fetchPublishedProjects({ division: q.division, category: q.category, limit: pageSize, signal: ac.signal })
      .then(({ items, total }) => { if (id === reqId.current) set({ items, total, status: 'ready', source: 'live', loadingMore: false }) })
      .catch(e => {
        if (ac.signal.aborted || id !== reqId.current) return
        console.warn('[portfolio] live data unavailable, showing static fallback', e)
        const items = fallback(); set({ items, total: items.length, status: items.length ? 'ready' : 'error', source: 'fallback', loadingMore: false })
      })
    return () => ac.abort()
  }, [q.division, q.category, pageSize, fallback])

  const loadMore = useCallback(() => {
    if (s.source !== 'live' || s.loadingMore || s.items.length >= s.total) return
    const id = reqId.current
    set(x => ({ ...x, loadingMore: true }))
    fetchPublishedProjects({ division: q.division, category: q.category, limit: pageSize, offset: s.items.length })
      .then(({ items, total }) => { if (id === reqId.current) set(x => ({ ...x, items: [...x.items, ...items.filter(n => !x.items.some(o => o.id === n.id))], total, loadingMore: false })) })
      .catch(() => set(x => ({ ...x, loadingMore: false })))
  }, [s.source, s.loadingMore, s.items.length, s.total, q.division, q.category, pageSize])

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
