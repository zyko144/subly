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

// Son de Grind : 3 notes qui montent (joué dans l'appli, coupé si l'iPhone est en silencieux)
export function beep() {
  if (!audio) return
  try {
    const t0 = audio.currentTime
    ;[[659, 0], [880, 0.16], [1175, 0.32]].forEach(([f, t]) => {
      const o = audio.createOscillator(), g = audio.createGain()
      o.type = 'triangle'; o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t0 + t)
      g.gain.exponentialRampToValueAtTime(0.5, t0 + t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + t + 0.45)
      o.connect(g).connect(audio.destination)
      o.start(t0 + t); o.stop(t0 + t + 0.5)
    })
  } catch { /* ignore */ }
}

export const fmtSec = (t) => `${Math.floor(t / 60)}:${String(Math.max(0, Math.floor(t % 60))).padStart(2, '0')}`
export const remaining = (tm) => (tm.endAt ? Math.max(0, Math.ceil((tm.endAt - Date.now()) / 1000)) : tm.left ?? tm.last)

export function startTimer(s, secs) {
  unlockAudio()
  setState((st) => { const on = st.timer.left != null || !!st.timer.endAt; return { ...st, timer: { ...st.timer, pending: !!s.push?.enabled, doneAt: null, endAt: Date.now() + secs * 1000, total: on ? Math.max(secs, (st.timer.total || secs) + secs - remaining(st.timer)) : secs, left: null, last: on ? st.timer.last : secs } } })
  // envoyé ~2 s plus tôt (+1 s côté serveur) pour compenser le délai de livraison de la notif
  startTimerPush(s, Math.max(3, secs - 2))
}
export function pauseTimer(s) {
  setState((st) => ({ ...st, timer: { ...st.timer, left: remaining(st.timer), endAt: null, pending: false } }))
  cancelTimerPush(s)
}
export function stopTimer(s) {
  setState((st) => ({ ...st, timer: { ...st.timer, endAt: null, left: null, pending: false } }))
  cancelTimerPush(s)
}
export function setDuration(secs) {
  setState((st) => ({ ...st, timer: { ...st.timer, last: secs, total: secs, left: null, endAt: null } }))
}
// Fin du chrono (appli ouverte) : vibration (Android), bip, et remise à zéro
export function finishTimer() {
  navigator.vibrate?.([400, 150, 400, 150, 400])
  beep()
  setState((st) => ({ ...st, timer: { ...st.timer, endAt: null, left: null, doneAt: Date.now() } }))
}
// Validé : on arrête l'écran orange et les rappels du serveur
export function dismissDone(s) {
  setState((st) => ({ ...st, timer: { ...st.timer, doneAt: null, pending: false } }))
  if (s?.timer?.pending) cancelTimerPush(s)
}
// Retour dans l'appli après la fin du repos (ou tap sur la notif) : stop des rappels
export function ackTimer(s) {
  if (!s.timer.pending || (s.timer.endAt && s.timer.endAt > Date.now())) return
  setState((st) => ({ ...st, timer: { ...st.timer, pending: false } }))
  cancelTimerPush(s)
}
export function adjustPaused(d) {
  setState((st) => ({ ...st, timer: { ...st.timer, left: Math.max(5, (st.timer.left ?? st.timer.last) + d), total: Math.max(5, (st.timer.total ?? st.timer.last) + d) } }))
}
