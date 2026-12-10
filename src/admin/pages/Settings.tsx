import { useState } from 'react'
import { Plus, Trash2, Save, CheckCircle2, XCircle, ArrowUp, ArrowDown, Eye, EyeOff } from 'lucide-react'
import { useAdmin } from '../context'
import { deleteCategory, friendlyError, saveCategory, slugify, type Category } from '../api'
import { Alert, Button, Card, Input, useConfirm, useToast } from '../ui'

export default function SettingsPage() {
  const { divisions, categories, reloadTaxonomy, server, serverError } = useAdmin()
  const toast = useToast(); const confirm = useConfirm()
  const [busy, setBusy] = useState<string | null>(null)
  const [names, setNames] = useState<Record<string, string>>({})
  const [adding, setAdding] = useState<Record<string, string>>({})

  const run = async (key: string, fn: () => Promise<void>, ok: string) => {
    setBusy(key)
    try { await fn(); await reloadTaxonomy(); toast('success', ok) } catch (e) { toast('error', /duplicate|unique/i.test(String((e as Error).message)) ? 'A category with that name already exists in this division.' : friendlyError(e)) } finally { setBusy(null) }
  }
  const move = (list: Category[], i: number, dir: -1 | 1) => {
    const a = list[i], b = list[i + dir]; if (!b) return
    run(a.id, async () => { await saveCategory({ ...a, position: b.position === a.position ? a.position + dir : b.position }); await saveCategory({ ...b, position: a.position }) }, 'Order updated.')
  }

  const status: [string, boolean | null, string][] = [
    ['Supabase database & auth', true, 'Connected (you are signed in).'],
    ['Server functions (/api)', serverError ? false : server ? true : null, serverError ?? 'Running.'],
    ['AI writing (Claude)', server ? server.ai.configured : null, server?.ai.configured ? `Model: ${server.ai.model}` : 'Set ANTHROPIC_API_KEY (optional: AI_MODEL, AI_EFFORT).'],
    ['AI cover images', server ? server.image.configured : null, server?.image.configured ? `Provider: ${server.image.provider}` : 'Optional. Set IMAGE_PROVIDER=openai and OPENAI_API_KEY.'],
    ['Website screenshots', server ? server.screenshot.configured : null, server?.screenshot.configured ? 'Screenshot service configured.' : 'Optional. Set SCREENSHOT_URL_TEMPLATE. Without it, Open Graph images are used.'],
  ]

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-extrabold text-navy">Website Settings</h1><p className="mt-1 text-sm text-slate-500">Portfolio categories for each pillar, and the status of optional integrations.</p></div>

    <Card className="p-5">
      <h2 className="font-bold text-navy">Integrations</h2>
      <ul className="mt-4 divide-y divide-slate-100">{status.map(([label, ok, text]) => <li key={label} className="flex items-start gap-3 py-3">
        {ok === null ? <span className="mt-0.5 h-[18px] w-[18px] animate-pulse rounded-full bg-slate-200" /> : ok ? <CheckCircle2 size={18} className="mt-0.5 text-emerald-500" /> : <XCircle size={18} className="mt-0.5 text-slate-300" />}
        <div><p className="text-sm font-semibold text-navy">{label}</p><p className="text-xs text-slate-500">{text}</p></div>
      </li>)}</ul>
      <p className="mt-2 text-xs text-slate-500">Secrets are configured as server environment variables (Vercel → Project → Settings → Environment Variables, or <code>.env.local</code> for local development). They are never sent to the browser. See <code>ADMIN_SETUP.md</code>.</p>
    </Card>

    <div className="grid gap-6 lg:grid-cols-2">{divisions.map(d => {
      const list = categories.filter(c => c.division_id === d.id).sort((a, b) => a.position - b.position)
      return <Card key={d.id} className="p-5">
        <h2 className="font-bold text-navy">{d.name}</h2><p className="text-xs text-slate-500">Categories become the filter buttons on the public {d.name.replace('TEKMEN Revolution ', '').replace('TEKMEN ', '')} portfolio.</p>
        <ul className="mt-4 space-y-2">{list.map((c, i) => {
          const name = names[c.id] ?? c.name
          return <li key={c.id} className={`flex items-center gap-1.5 ${busy === c.id ? 'opacity-60' : ''}`}>
            <Input value={name} onChange={e => setNames(n => ({ ...n, [c.id]: e.target.value }))} className={`!py-2 ${c.is_active ? '' : 'text-slate-400 line-through'}`} aria-label={`Category name ${c.name}`} maxLength={60} />
            {name !== c.name && name.trim() && <Button size="sm" variant="primary" onClick={() => run(c.id, () => saveCategory({ ...c, name }), 'Category renamed.')} icon={<Save size={14} />} aria-label="Save" />}
            <Button size="sm" variant="ghost" aria-label="Move up" disabled={i === 0} onClick={() => move(list, i, -1)} icon={<ArrowUp size={14} />} />
            <Button size="sm" variant="ghost" aria-label="Move down" disabled={i === list.length - 1} onClick={() => move(list, i, 1)} icon={<ArrowDown size={14} />} />
            <Button size="sm" variant="ghost" aria-label={c.is_active ? 'Hide from website' : 'Show on website'} title={c.is_active ? 'Hide from website' : 'Show on website'} onClick={() => run(c.id, () => saveCategory({ ...c, is_active: !c.is_active }), c.is_active ? 'Category hidden.' : 'Category visible.')} icon={c.is_active ? <Eye size={14} /> : <EyeOff size={14} />} />
            <Button size="sm" variant="ghost" aria-label="Delete" onClick={async () => { if (await confirm({ title: `Delete "${c.name}"?`, danger: true, confirm: 'Delete', body: 'Projects in this category keep their data but will have no category. Consider hiding it instead.' })) run(c.id, () => deleteCategory(c.id), 'Category deleted.') }} icon={<Trash2 size={14} className="text-red-500" />} />
          </li>
        })}</ul>
        <form className="mt-3 flex gap-2" onSubmit={e => { e.preventDefault(); const n = (adding[d.id] ?? '').trim(); if (n) run('add' + d.id, async () => { await saveCategory({ division_id: d.id, name: n, slug: slugify(n), position: (list.at(-1)?.position ?? 0) + 1 }); setAdding(a => ({ ...a, [d.id]: '' })) }, 'Category added.') }}>
          <Input value={adding[d.id] ?? ''} onChange={e => setAdding(a => ({ ...a, [d.id]: e.target.value }))} placeholder="New category name" className="!py-2" maxLength={60} />
          <Button type="submit" size="sm" loading={busy === 'add' + d.id} icon={<Plus size={14} />}>Add</Button>
        </form>
      </Card>
    })}</div>
    <Alert tone="info">Other site content (team members, community domains, contact details) is still edited in <code>src/data/</code>. The database schema is ready to grow to those content types; projects for Team and Community already live here.</Alert>
  </div>
}
