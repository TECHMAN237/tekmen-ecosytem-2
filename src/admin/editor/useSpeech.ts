// Voice input via the browser's Web Speech API (Chrome, Edge, Safari). No API key needed.
// Note: in Chrome the audio is processed by Google's speech service; nothing is stored by TEKMEN.
import { useCallback, useEffect, useRef, useState } from 'react'

type Rec = {
  lang: string; continuous: boolean; interimResults: boolean
  start(): void; stop(): void; abort(): void
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
const Ctor = (): (new () => Rec) | null => {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

const ERRORS: Record<string, string> = {
  'not-allowed': 'Microphone access was blocked. Allow the microphone for this site in your browser settings.',
  'service-not-allowed': 'Speech recognition is disabled in this browser.',
  'audio-capture': 'No microphone was found.',
  network: 'The browser speech service could not be reached. Check your internet connection.',
  'language-not-supported': 'This language is not supported by your browser speech service.',
}

export function useSpeech(lang: string) {
  const supported = !!Ctor()
  const [listening, setListening] = useState(false)
  const [finalText, setFinal] = useState('')
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')
  const rec = useRef<Rec | null>(null)
  const want = useRef(false)

  const stop = useCallback(() => { want.current = false; rec.current?.stop(); setListening(false); setInterim('') }, [])
  const start = useCallback(() => {
    const C = Ctor(); if (!C) return
    setError(''); want.current = true
    const r = new C(); r.lang = lang; r.continuous = true; r.interimResults = true
    r.onresult = e => {
      let fin = '', mid = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) fin += res[0].transcript; else mid += res[0].transcript
      }
      if (fin) setFinal(t => (t ? t.replace(/\s*$/, ' ') : '') + fin.trim())
      setInterim(mid)
    }
    r.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') { setError(ERRORS[e.error] ?? `Speech recognition error: ${e.error}`); want.current = false } }
    // Browsers end the session after silence; keep going until the user presses stop.
    r.onend = () => { if (want.current) { try { r.start() } catch { want.current = false; setListening(false) } } else setListening(false) }
    rec.current = r
    try { r.start(); setListening(true) } catch { setError('Could not start the microphone.') }
  }, [lang])
  useEffect(() => () => { want.current = false; rec.current?.abort() }, [])
  const reset = useCallback(() => { setFinal(''); setInterim('') }, [])
  return { supported, listening, transcript: finalText, interim, error, start, stop, reset }
}
