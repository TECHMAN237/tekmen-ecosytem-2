// Asks TEKMEN AI the acceptance questions and prints the streamed answers.
//   1. put GEMINI_API_KEY in .env.local   2. npm run dev   3. node scripts/test-chat.mjs [baseUrl]
// Against production: node scripts/test-chat.mjs https://tekmen-ecosytem-2.vercel.app
const base = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const questions = [
  "Raconte-moi l'histoire de TEKMEN",
  'Who founded TEKMEN?',
  'Combien coûte un montage vidéo ?',
  'I need a mobile app for my business',
  'How do I join the community?',
  'What is RAYDAR?',
  'Show me your projects',
]
for (const q of questions) {
  const t0 = Date.now()
  const r = await fetch(`${base}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content: q }] }) })
  const text = await r.text()
  console.log(`\n=== ${q}  (HTTP ${r.status}, ${Date.now() - t0} ms)\n${text}`)
  const links = [...text.matchAll(/\]\(([^)]+)\)/g)].map(m => m[1])
  if (r.ok) console.log(links.length ? `--- links: ${links.join('  ')}` : '--- WARNING: no link in this answer')
  await new Promise(res => setTimeout(res, 1200)) // stay well under the per-minute limit
}
