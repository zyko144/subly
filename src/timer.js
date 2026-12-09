import { setState } from './store'
import { startTimerPush, cancelTimerPush } from './push'

// Chrono de repos : l'état est gardé (endAt) pour survivre au changement d'onglet ou d'appli
let audio = null
const unlockAudio = () => {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)()
    if (audio.state === 'suspended') audio.resume()
  } catch { /* pas de son */ }
}

export function beep() {
  if (!audio) return
  try {
    ;[0, 0.35, 0.7].forEach((t) => {
      const o = audio.createOscillator(), g = audio.createGain()
      o.type = 'sine'; o.frequency.value = 880
      g.gain.setValueAtTime(0.0001, audio.currentTime + t)
      g.gain.exponentialRampToValueAtTime(0.4, audio.currentTime + t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + t + 0.25)
      o.connect(g).connect(audio.destination)
      o.start(audio.currentTime + t); o.stop(audio.currentTime + t + 0.3)
    })
  } catch { /* ignore */ }
}

export const fmtSec = (t) => `${Math.floor(t / 60)}:${String(Math.max(0, Math.floor(t % 60))).padStart(2, '0')}`
export const remaining = (tm) => (tm.endAt ? Math.max(0, Math.ceil((tm.endAt - Date.now()) / 1000)) : tm.left ?? tm.last)

export function startTimer(s, secs) {
  unlockAudio()
  setState((st) => ({ ...st, timer: { ...st.timer, endAt: Date.now() + secs * 1000, total: st.timer.left != null ? st.timer.total : secs, left: null, last: st.timer.left != null ? st.timer.last : secs } }))
  // Minuteur de l'iPhone (raccourci « Grind Repos ») : compte à rebours sur l'écran verrouillé et la Dynamic Island
  if (s.timer.useIOS) location.href = `shortcuts://run-shortcut?name=${encodeURIComponent(IOS_SHORTCUT)}&input=text&text=${secs}`
  else startTimerPush(s, secs)
}
export const IOS_SHORTCUT = 'Grind Repos'
export function setUseIOS(on) {
  setState((st) => ({ ...st, timer: { ...st.timer, useIOS: on } }))
}
export function pauseTimer(s) {
  setState((st) => ({ ...st, timer: { ...st.timer, left: remaining(st.timer), endAt: null } }))
  cancelTimerPush(s)
}
export function stopTimer(s) {
  setState((st) => ({ ...st, timer: { ...st.timer, endAt: null, left: null } }))
  cancelTimerPush(s)
}
export function setDuration(secs) {
  setState((st) => ({ ...st, timer: { ...st.timer, last: secs, total: secs, left: null, endAt: null } }))
}
// Fin du chrono (appli ouverte) : vibration (Android), bip, et remise à zéro
export function finishTimer() {
  navigator.vibrate?.([400, 150, 400, 150, 400])
  beep()
  setState((st) => ({ ...st, timer: { ...st.timer, endAt: null, left: null } }))
}
export function adjustPaused(d) {
  setState((st) => ({ ...st, timer: { ...st.timer, left: Math.max(5, (st.timer.left ?? st.timer.last) + d), total: Math.max(5, (st.timer.total ?? st.timer.last) + d) } }))
}
