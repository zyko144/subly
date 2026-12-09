import { useState } from 'react'
import { useStore, dkey, parseKey, sessionsOf } from '../store'
import { Icon, Seg, Header, toast } from './ui'

const ORDER = [1, 2, 3, 4, 5, 6, 0]
const DOW_FULL = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
const now = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

// Séances simplifiées : on valide juste le nom de la séance, pas les exos
export default function Train({ go }) {
  const [s, set] = useStore()
  const [tab, setTab] = useState('session')
  const k = dkey()
  const plan = s.plan[k]
  const done = s.done[k]
  const planned = plan?.type === 'workout' ? plan.label : null
  const list = sessionsOf(s)

  const validate = (label) => {
    set((st) => ({ ...st, done: { ...st.done, [k]: { label, note: '', time: now(), source: 'manuel' } } }))
    toast(`${label} validée 🔥`)
  }
  const cancel = () => set((st) => { const d = { ...st.done }; delete d[k]; return { ...st, done: d } })
  const rest = () => { set((st) => ({ ...st, plan: { ...st.plan, [k]: { type: 'rest' } } })); toast('Repos aujourd\'hui 🌙') }

  const history = Object.entries(s.done).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 30)

  return (
    <div className="screen">
      <Header sub="Entraînement" title="Muscu" />
      <Seg v={tab} set={setTab} tabs={[['session', 'Séance'], ['program', 'Programme'], ['history', 'Historique']]} />

      {tab === 'session' && (
        <>
          <div className={`card ${done ? '' : 'neon'}`} style={{ '--d': '1s' }}>
            <div className="label">Aujourd'hui</div>
            {done ? (
              <>
                <h2 style={{ fontSize: 26, marginTop: 6 }}>✅ {done.label}</h2>
                <div className="mut" style={{ fontSize: 13, marginTop: 4 }}>Validée{done.time ? ` à ${done.time}` : ''} · {done.source === 'gps' ? 'détectée à la salle' : 'à la main'}</div>
                <button className="btn ghost block" style={{ marginTop: 16 }} onClick={cancel}>Annuler</button>
              </>
            ) : (
              <>
                <h2 style={{ fontSize: 26, marginTop: 6 }}>{planned || (plan?.type === 'rest' ? 'Jour de repos 🌙' : 'Rien de prévu')}</h2>
                <div className="mut" style={{ fontSize: 13, marginTop: 4 }}>{planned ? 'Prévue dans ton programme' : 'Choisis ta séance en dessous si tu y vas quand même'}</div>
                {planned && <button className="btn white block" style={{ marginTop: 16, borderRadius: 99 }} onClick={() => validate(planned)}><Icon n="check" s={18} /> Valider {planned}</button>}
              </>
            )}
          </div>

          <div className="label" style={{ margin: '6px 0 10px' }}>{done ? 'Changer de séance' : 'Une autre séance'}</div>
          <div className="grid2">
            {list.filter((t) => t !== (done ? done.label : planned)).map((t) => (
              <button key={t} className="card" style={{ marginBottom: 0, textAlign: 'left', padding: 16 }} onClick={() => validate(t)}>
                <b style={{ fontSize: 15 }}>{t}</b>
                <div className="mut" style={{ fontSize: 12, marginTop: 4 }}>Valider</div>
              </button>
            ))}
          </div>
          {!done && plan?.type !== 'rest' && <button className="btn ghost block" style={{ marginTop: 14 }} onClick={rest}><Icon n="moon" s={17} /> Je me repose aujourd'hui</button>}
          <p className="mut" style={{ fontSize: 12, textAlign: 'center', marginTop: 14 }}>Tes séances se changent dans Profil › Mes infos.</p>
        </>
      )}

      {tab === 'program' && (
        <div className="card">
          <div className="row between" style={{ marginBottom: 6 }}>
            <span className="label">Ta semaine type</span>
            <button className="btn ghost sm" onClick={() => go('calendar')}>Modifier</button>
          </div>
          {ORDER.map((d) => {
            const t = s.weekTemplate[d]
            const isToday = new Date().getDay() === d
            return (
              <div className="list-item" key={d}>
                <div className="ico"><Icon n={t === 'rest' ? 'moon' : 'dumb'} s={18} /></div>
                <div style={{ flex: 1, fontWeight: 600 }}>{DOW_FULL[d]} {isToday && <span className="mut" style={{ fontSize: 12, fontWeight: 400 }}>· aujourd'hui</span>}</div>
                <b style={{ color: t === 'rest' ? 'var(--mut)' : '#fff', fontSize: 14 }}>{t === 'rest' ? 'Repos' : t}</b>
              </div>
            )
          })}
        </div>
      )}

      {tab === 'history' && (
        <div className="card">
          {history.length === 0 && <div className="mut" style={{ padding: '10px 0' }}>Aucune séance pour l'instant.</div>}
          {history.map(([d, v]) => (
            <div className="list-item" key={d}>
              <div className="ico"><Icon n={v.source === 'gps' ? 'pin' : 'check'} s={18} /></div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>{v.label}</div>
                <div className="mut" style={{ fontSize: 12 }}>{parseKey(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' })}{v.time ? ` · ${v.time}` : ''}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
