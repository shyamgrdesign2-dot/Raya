import { useEffect, useRef, useState } from 'react'
import { Icon as RayaIcon } from './icons/index'

/* The composer's voice bar (8 Dec 2026 designer review, after Claude's dictation). While the mic listens, the mic grows into
   1 line with an always-moving waveform and the time. Around it: Cancel and Done. Words land in the text box as they are heard.
   Cancel puts back the text from before; Done keeps it. The waveform reads the microphone level when the browser allows it,
   and otherwise breathes on its own, so it never looks frozen. The level is also published as --voice-level for the glow. */
const BARS = 56
// Each bar's own rhythm, so the wave never moves in lockstep. Fixed, so it renders the same every time.
// Eleventh review (8 Dec 2026): the delay follows each bar's place, so a wave travels across the line instead of bars twitching
// on their own; a little fixed variation in height keeps it organic. The language picker is gone (the browser's language is used).
const RHYTHM = Array.from({ length: BARS }, (_, i) => ({ d: (i / BARS) * 1.6, h: 0.55 + (((i * 53) % 13) / 13) * 0.45 }))

export function VoiceBar({ onCancel, onDone, hostRef }) {
  const [seconds, setSeconds] = useState(0)
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const done = useRef(null)

  useEffect(() => { done.current?.focus() }, [])
  useEffect(() => { const id = setInterval(() => setSeconds(s => s + 1), 1000); return () => clearInterval(id) }, [])

  /* The level: the microphone's when the browser allows it, smoothed; otherwise a gentle synthetic swell. Published as --voice-level
     on the composer, where the bars (CSS) and the glow read it. The bars always move; the level only sets how tall. */
  useEffect(() => {
    let frame, stream, context, analyser, live = true, t = 0, smooth = 0.3
    const data = new Uint8Array(64)
    const publish = level => hostRef?.current?.style.setProperty('--voice-level', level.toFixed(3))
    const tick = () => {
      if (!live) return
      let level
      if (analyser) {
        analyser.getByteTimeDomainData(data)
        let peak = 0
        for (const v of data) peak = Math.max(peak, Math.abs(v - 128))
        level = Math.min(1, peak / 40)
      } else {
        t += 0.08
        level = 0.4 + 0.22 * Math.sin(t) + 0.12 * Math.sin(t * 2.3)
      }
      smooth += (level - smooth) * 0.35
      publish(Math.max(0.18, smooth))
      frame = requestAnimationFrame(tick)
    }
    publish(0.3)
    if (!still) {
      navigator.mediaDevices?.getUserMedia?.({ audio: true }).then(s => {
        if (!live) { s.getTracks().forEach(track => track.stop()); return }
        stream = s
        context = new (window.AudioContext || window.webkitAudioContext)()
        analyser = context.createAnalyser()
        analyser.fftSize = 64
        context.createMediaStreamSource(s).connect(analyser)
      }).catch(() => {})
      tick()
    }
    return () => {
      live = false
      cancelAnimationFrame(frame)
      stream?.getTracks().forEach(track => track.stop())
      context?.close?.()
      hostRef?.current?.style.removeProperty('--voice-level')
    }
  }, [still])

  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  return <div data-voice-bar="" role="group" aria-label="Dictation"
    onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); onCancel() } }}>
    <button type="button" data-voice-cancel="" aria-label="Cancel dictation" title="Cancel (Esc)" onClick={onCancel}>
      <RayaIcon name="x" size="sm" />
    </button>
    <div data-voice-pill="">
      <span data-voice-dot="" aria-hidden="true" />
      <span data-voice-wave="" aria-hidden="true">
        {RHYTHM.map((r, i) => <i key={i} style={{ '--d': `${-r.d}s`, '--h': r.h }} />)}
      </span>
      <span data-voice-status="" role="status"><span className="sr-only">Listening, </span><span data-voice-clock="">{clock}</span></span>
    </div>
    <button ref={done} type="button" data-voice-done="" aria-label="Done dictating" title="Done" onClick={onDone}>
      <RayaIcon name="check" size="sm" />
    </button>
  </div>
}
