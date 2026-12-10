import { useState } from 'react'
import { useStore, setState } from '../store'
import { Sheet } from './ui'

// Playlist adaptée à la séance du jour, ouverte dans l'appli de musique choisie
const APPS = {
  spotify: { name: 'Spotify', url: (q) => `https://open.spotify.com/search/${encodeURIComponent(q)}/playlists` },
  apple: { name: 'Apple Music', url: (q) => `https://music.apple.com/search?term=${encodeURIComponent(q)}` },
  youtube: { name: 'YouTube Music', url: (q) => `https://music.youtube.com/search?q=${encodeURIComponent(q)}` },
}
export function playlistFor(label = '') {
  const l = label.toLowerCase()
  if (/jambe|leg|cuisse|fessier/.test(l)) return 'leg day workout'
  if (/pec|chest|poitrine/.test(l)) return 'chest day gym'
  if (/dos|back|tirage/.test(l)) return 'back day gym'
  if (/épaule|epaule|shoulder/.test(l)) return 'shoulder day gym'
  if (/bras|biceps|triceps|arm/.test(l)) return 'arm day gym'
  if (/cardio|course|run|vélo|velo/.test(l)) return 'cardio running motivation'
  if (/full|haut|bas|corps/.test(l)) return 'full body workout'
  return 'gym motivation'
}

export function MusicButton({ label }) {
  const [s] = useStore()
  const [pick, setPick] = useState(false)
  const open = (app) => { window.open(APPS[app].url(playlistFor(label)), '_blank'); navigator.vibrate?.(10) }
  return (
    <>
      <button className="music-btn" style={{ marginTop: 0 }} onClick={() => (s.music && APPS[s.music] ? open(s.music) : setPick(true))}>🎧 Playlist</button>
      <Sheet open={pick} onClose={() => setPick(false)}>
        <div style={{ fontWeight: 700, fontSize: 20, marginBottom: 4 }}>Tu écoutes ta musique sur…</div>
        <div className="mut" style={{ fontSize: 13, marginBottom: 14 }}>On s'en souvient. Tu pourras changer dans ton profil.</div>
        <div className="card list">
          {Object.entries(APPS).map(([k, a]) => (
            <button key={k} className="srow" onClick={() => { setState((x) => ({ ...x, music: k })); setPick(false); open(k) }}><span className="sl">{a.name}</span></button>
          ))}
        </div>
      </Sheet>
    </>
  )
}
export const MUSIC_APPS = APPS
