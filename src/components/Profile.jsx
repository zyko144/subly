import { useState } from 'react'
import { BackupPage } from './Backup'
import { ProgressPhotos } from './Progress'
import { Perfs } from './Lifts'
import { trained } from '../lifts'
import { useStore, resetAll, calcPlan, applyProfile, setState, GOALS, LEVELS, SESSION_CHOICES, sessionsOf, startPause, endPause, addDays, dkey, parseKey } from '../store'
import { notifyTime } from '../push'
import { Icon, Header, toast, fmt } from './ui'
import Gym from './Gym'
import { InviteCard, Stats, Weight } from './Premium'
import { WhyEditor, saveWhy } from './Why'
import { MUSIC_APPS } from './Music'
import Exercises from './Exercises'
import { isPremium, openPaywall } from '../store'

function Num({ label, value, onChange, unit, step = 1 }) {
  return (
    <div className="field">
      <span>{label}</span>
      <div className="row" style={{ gap: 6 }}>
        <input type="number" inputMode="decimal" step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
        <span className="mut" style={{ fontSize: 13, width: 28 }}>{unit}</span>
      </div>
    </div>
  )
}

function Row({ icon, label, value, onClick, danger }) {
  return (
    <button className={`srow ${danger ? 'danger' : ''}`} onClick={onClick}>
      {icon && <span className="sico"><Icon n={icon} s={18} /></span>}
      <span className="sl">{label}</span>
      {value && <span className="sv">{value}</span>}
      {!danger && <Icon n="chevR" s={16} />}
    </button>
  )
}

function Sub({ title, back, children }) {
  return (
    <div className="screen">
      <button className="back" onClick={back}><Icon n="chevL" s={18} /> Profil</button>
      <Header title={title} />
      {children}
    </div>
  )
}

export default function Profile({ onArrive, initial }) {
  const [s] = useStore()
  const [page, setPage] = useState(['gym', 'photos', 'coachmem', 'backup', 'perfs', 'wrapped'].includes(initial) ? initial : null)
  const [p, setP] = useState({ ...s.profile, sessions: sessionsOf(s) })
  const [custom, setCustom] = useState('')
  const [exo, setExo] = useState(false)
  const up = (patch) => setP((x) => ({ ...x, ...patch }))
  const toggleS = (t) => setP((x) => ({ ...x, sessions: x.sessions.includes(t) ? x.sessions.filter((y) => y !== t) : [...x.sessions, t] }))
  const changed = JSON.stringify(p) !== JSON.stringify({ ...s.profile, sessions: sessionsOf(s) })
  const save = () => { if (!(p.age >= 10 && p.age <= 100 && p.height >= 100 && p.height <= 250 && p.weight >= 25 && p.weight <= 300 && p.targetWeight >= 25 && p.targetWeight <= 300)) return toast('Vérifie tes infos (âge, taille, poids)'); applyProfile(p); toast('Enregistré, programme mis à jour'); setPage(null) }
  const open = (pg) => { setP({ ...s.profile, sessions: sessionsOf(s) }); setPage(pg); document.getElementById('root')?.scrollTo(0, 0) }
  const plan = calcPlan(s.profile)

  if (page === 'info') return (
    <Sub title="Mes infos" back={() => setPage(null)}>
      <div className="card">
        <input value={p.name} onChange={(e) => up({ name: e.target.value })} placeholder="Prénom" style={{ marginBottom: 12, fontWeight: 600 }} />
        <div className="seg glass" style={{ marginBottom: 6 }}>
          <button className={p.sex === 'm' ? 'on' : ''} onClick={() => up({ sex: 'm' })}>Homme</button>
          <button className={p.sex === 'f' ? 'on' : ''} onClick={() => up({ sex: 'f' })}>Femme</button>
        </div>
        <Num label="Âge" value={p.age} unit="ans" onChange={(age) => up({ age })} />
        <Num label="Taille" value={p.height} unit="cm" onChange={(height) => up({ height })} />
        <Num label="Poids" value={p.weight} unit="kg" step={0.5} onChange={(weight) => up({ weight })} />
        <Num label="Poids visé" value={p.targetWeight} unit="kg" step={0.5} onChange={(targetWeight) => up({ targetWeight })} />
      </div>
      <div className="sec">Objectif</div>
      <div className="card">
        <div className="chips">{Object.entries(GOALS).map(([k, v]) => <button key={k} className={`chip ${p.goal === k ? 'on' : ''}`} onClick={() => up({ goal: k })}>{v.label}</button>)}</div>
      </div>
      <div className="sec">Niveau</div>
      <div className="card">
        <div className="chips">{Object.entries(LEVELS).map(([k, v]) => <button key={k} className={`chip ${p.level === k ? 'on' : ''}`} onClick={() => up({ level: k })}>{v}</button>)}</div>
      </div>
      <div className="sec">Rythme</div>
      <div className="card">
        <div className="mut" style={{ fontSize: 13, marginBottom: 8 }}>Séances par semaine</div>
        <div className="chips" style={{ marginBottom: 14 }}>{[1, 2, 3, 4, 5, 6].map((n) => <button key={n} className={`chip ${p.freq === n ? 'on' : ''}`} onClick={() => up({ freq: n, days: [[3], [2, 5], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6]][n - 1] })}>{n}</button>)}</div>
        <div className="mut" style={{ fontSize: 13, marginBottom: 8 }}>Durée d'une séance</div>
        <div className="chips">{[30, 45, 60, 75, 90].map((n) => <button key={n} className={`chip ${p.duration === n ? 'on' : ''}`} onClick={() => up({ duration: n })}>{n} min</button>)}</div>
      </div>
      <button className="btn block" disabled={!changed} style={{ opacity: changed ? 1 : 0.4 }} onClick={save}>Enregistrer</button>
    </Sub>
  )

  if (page === 'sessions') return (
    <Sub title="Mes séances" back={() => setPage(null)}>
      <p className="mut" style={{ fontSize: 14, marginTop: -6 }}>Coche-les dans l'ordre où tu les enchaînes. Ton programme suit cet ordre.</p>
      <div className="card">
        <div className="chips">
          {[...new Set([...SESSION_CHOICES, ...p.sessions])].map((t) => {
            const i = p.sessions.indexOf(t)
            return <button key={t} className={`chip ${i >= 0 ? 'on' : ''}`} onClick={() => toggleS(t)}>{i >= 0 ? `${i + 1}. ` : ''}{t}</button>
          })}
        </div>
        <div className="row" style={{ marginTop: 14 }}>
          <input placeholder="Ajouter une séance" value={custom} onChange={(e) => setCustom(e.target.value)} />
          <button className="btn ghost sm" style={{ height: 46 }} onClick={() => { const t = custom.trim(); if (t && !p.sessions.includes(t)) up({ sessions: [...p.sessions, t] }); setCustom('') }}><Icon n="plus" s={18} /></button>
        </div>
      </div>
      <button className="btn block" disabled={!changed || !p.sessions.length} style={{ opacity: changed && p.sessions.length ? 1 : 0.4 }} onClick={save}>Enregistrer</button>
    </Sub>
  )

  if (page === 'gym') return (
    <Sub title="Ma salle" back={() => setPage(null)}>
      <Gym embedded onArrive={onArrive} />
    </Sub>
  )

  if (page === 'pause') {
    const opts = [[7, '1 semaine'], [14, '2 semaines'], [30, '1 mois'], [null, 'Sans date']]
    return (
      <Sub title="Mode pause" back={() => setPage(null)}>
        <p className="mut" style={{ fontSize: 14, marginTop: -6, lineHeight: 1.5 }}>Vacances, blessure, malade : tes séances sont mises en pause, ta série ne se casse pas et tu ne reçois plus de rappel. Ton programme reprend tout seul.</p>
        {s.pause.on ? (
          <div className="card">
            <div style={{ fontWeight: 700, fontSize: 18 }}>En pause</div>
            <div className="mut" style={{ fontSize: 13, marginTop: 2 }}>{s.pause.until ? `Jusqu'au ${parseKey(s.pause.until).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}` : 'Sans date de reprise'}</div>
            <button className="btn block" style={{ marginTop: 14 }} onClick={() => { endPause(); toast("C'est reparti") }}>Reprendre maintenant</button>
          </div>
        ) : (
          <div className="card list">
            {opts.map(([n, l]) => (
              <button key={l} className="srow" onClick={() => { startPause(n ? dkey(addDays(new Date(), n - 1)) : null); toast('Pause activée'); setPage(null) }}>
                <span className="sl">{l}</span>
                <span className="sv">{n ? `jusqu'au ${addDays(new Date(), n - 1).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}` : ''}</span>
                <Icon n="chevR" s={16} />
              </button>
            ))}
          </div>
        )}
      </Sub>
    )
  }

  if (page === 'stats') return (
    <Sub title="Mes stats" back={() => setPage(null)}><Stats /></Sub>
  )

  if (page === 'why') return (
    <Sub title="Mon pourquoi" back={() => setPage(null)}>
      <p className="mut" style={{ fontSize: 14, marginTop: -6, lineHeight: 1.5 }}>Quand t'auras la flemme, Grind te remettra ça sous les yeux.</p>
      <div className="card"><WhyEditor value={s.why} onChange={saveWhy} /></div>
    </Sub>
  )

  if (page === 'backup') return (
    <Sub title="Sauvegarde" back={() => setPage(null)}><BackupPage /></Sub>
  )
  if (page === 'coachmem') return (
    <Sub title="Ce que le coach sait" back={() => setPage(null)}>
      <div className="mut" style={{ fontSize: 13.5, lineHeight: 1.45, margin: '0 4px 14px' }}>Le coach retient ce qui compte pour te coacher (blessures, matériel, goûts…) quand tu lui en parles. Tu peux tout effacer quand tu veux.</div>
      {(s.coachMem || []).length ? (
        <div className="card list">
          {s.coachMem.map((m) => (
            <div key={m.at + m.t} className="srow">
              <span className="sico">🧠</span>
              <span className="sl" style={{ whiteSpace: 'normal' }}>{m.t}</span>
              <button className="gm-go" aria-label="Oublier" onClick={() => setState((x) => ({ ...x, coachMem: x.coachMem.filter((y) => y !== m) }))}>✕</button>
            </div>
          ))}
        </div>
      ) : <div className="card" style={{ textAlign: 'center', padding: 22 }}><div style={{ fontSize: 34 }}>🧠</div><div className="mut" style={{ fontSize: 13.5, marginTop: 6 }}>Rien pour l'instant. Parle au coach de ta blessure, ton matériel ou ce que tu détestes : il s'en souviendra.</div></div>}
      {(s.coachMem || []).length > 0 && <button className="btn ghost block" style={{ marginTop: 14 }} onClick={() => { setState((x) => ({ ...x, coachMem: [] })); toast('Mémoire du coach effacée') }}>Tout effacer</button>}
    </Sub>
  )
  if (page === 'perfs') return (
    <Sub title="Mes perfs" back={() => setPage(null)}><Perfs /></Sub>
  )
  if (page === 'photos') return (
    <Sub title="Photos de progrès" back={() => setPage(null)}><ProgressPhotos /></Sub>
  )
  if (page === 'weight') return (
    <Sub title="Mon poids" back={() => setPage(null)}><Weight /></Sub>
  )

  if (page === 'plan') return (
    <Sub title="Mes besoins" back={() => setPage(null)}>
      <div className="card">
        <div className="mut" style={{ fontSize: 13 }}>Calories par jour</div>
        <div className="num" style={{ fontSize: 40, fontWeight: 700, marginTop: 2 }}>{fmt(plan.kcal)}<span className="mut" style={{ fontSize: 16 }}> kcal</span></div>
        <div className="macro">
          <div><b>{plan.protein} g</b><div className="mut" style={{ fontSize: 11 }}>Protéines</div></div>
          <div><b>{plan.carbs} g</b><div className="mut" style={{ fontSize: 11 }}>Glucides</div></div>
          <div><b>{plan.fat} g</b><div className="mut" style={{ fontSize: 11 }}>Lipides</div></div>
        </div>
      </div>
      <div className="card summary">
        <div><b className="num">{plan.water} L</b><span>d'eau par jour</span></div>
        <div><b className="num">{plan.bmi}</b><span>IMC</span></div>
        <div><b className="num">{fmt(plan.bmr)}</b><span>kcal au repos</span></div>
      </div>
      <p className="mut" style={{ fontSize: 12, textAlign: 'center' }}>Calculé depuis tes infos. Ce sont des estimations, pas un avis médical.</p>
    </Sub>
  )

  return (
    <div className="screen">
      <Header title="Profil" />
      <div className="card row" style={{ gap: 14 }}>
        <div className="avatar">{(s.profile.name || 'G').slice(0, 1).toUpperCase()}</div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 19 }}>{s.profile.name || 'Toi'}</div>
          <div className="mut" style={{ fontSize: 13 }}>{GOALS[s.profile.goal]?.label} · {s.profile.freq} séances par semaine</div>
        </div>
      </div>

      <button className={`card plus-card ${isPremium(s) ? 'on' : ''}`} onClick={() => openPaywall('general')}>
        <div style={{ flex: 1, textAlign: 'left' }}>
          <div className="plus-t">Grind<span>+</span></div>
          <div className="mut" style={{ fontSize: 13, marginTop: 2 }}>{isPremium(s) ? `Actif jusqu'au ${new Date(s.member.premiumUntil).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}` : 'Coach illimité, jokers, stats, suivi du poids'}</div>
        </div>
        <span className="btn sm">{isPremium(s) ? 'Voir' : 'Découvrir'}</span>
      </button>

      <div className="sec">Entraînement</div>
      <div className="card list">
        <Row icon="dumb" label="Mes séances" value={`${sessionsOf(s).length}`} onClick={() => open('sessions')} />
        {Object.keys(s.done).some((d) => d.startsWith(String(new Date().getFullYear()))) && <Row icon="spark" label={`Mon année ${new Date().getFullYear()}`} value="Wrapped" onClick={() => setState((x) => ({ ...x, wrappedOpen: new Date().getMonth() === 0 && new Date().getDate() <= 15 ? new Date().getFullYear() - 1 : new Date().getFullYear() }))} />}
        <Row icon="chart" label="Mes perfs" value={trained(s).length ? `${trained(s).length} exo${trained(s).length > 1 ? 's' : ''}` : 'À commencer'} onClick={() => open('perfs')} />
        <Row icon="book" label="Exos & séries" onClick={() => setExo(true)} />
        <Row icon="pin" label="Ma salle et rappel" value={s.gym ? (s.push?.enabled && s.push.reminder !== false ? notifyTime(s.profile) : 'Rappel coupé') : 'À ajouter'} onClick={() => open('gym')} />
        <Row icon="moon" label="Mode pause" value={s.pause.on ? 'Activé' : ''} onClick={() => open('pause')} />
      </div>

      <div className="sec">Moi</div>
      <div className="card list">
        <Row icon="user" label="Mes infos" value={`${s.profile.weight} kg`} onClick={() => open('info')} />
        <Row icon="bell" label="Appli de musique" value={MUSIC_APPS[s.music]?.name || 'À choisir'} onClick={() => { const ks = Object.keys(MUSIC_APPS), i = ks.indexOf(s.music); const nx = ks[(i + 1) % ks.length]; setState((x) => ({ ...x, music: nx })); toast(`Musique : ${MUSIC_APPS[nx].name}`) }} />
        <Row icon="fire" label="Mon pourquoi" value={s.why?.text ? (s.why.text.length > 16 ? s.why.text.slice(0, 16) + '…' : s.why.text) : 'À écrire'} onClick={() => open('why')} />
        <Row icon="chart" label="Mes stats" value={isPremium(s) ? '' : 'Grind+'} onClick={() => (isPremium(s) ? open('stats') : openPaywall('stats'))} />
        <Row icon="scale" label="Mon poids" value={isPremium(s) ? `${s.weights.at(-1)?.kg ?? s.profile.weight} kg` : 'Grind+'} onClick={() => (isPremium(s) ? open('weight') : openPaywall('weight'))} />
        <Row icon="check" label="Sauvegarde" value={s.backup?.code && !s.backupAck ? '⚠️ Note ton code' : s.backup?.at ? 'Activée ✓' : 'En attente'} onClick={() => open('backup')} />
        <Row icon="spark" label="Ce que le coach sait" value={(s.coachMem || []).length ? `${s.coachMem.length} info${s.coachMem.length > 1 ? 's' : ''}` : 'Rien encore'} onClick={() => open('coachmem')} />
        <Row icon="camera" label="Photos de progrès" value={(s.photos || []).length ? `${s.photos.length} photo${s.photos.length > 1 ? 's' : ''}` : 'À commencer'} onClick={() => open('photos')} />
        <Row icon="fire" label="Mes besoins" value={`${fmt(plan.kcal)} kcal`} onClick={() => open('plan')} />
      </div>

      <div className="sec">Invite tes potes</div>
      <InviteCard />

      <div className="sec">Application</div>
      <div className="card list">
        <Row icon="book" label="Revoir le tutoriel" onClick={() => setState((st) => ({ ...st, onboarded: false }))} />
        <Row icon="trash" label="Repartir de zéro" danger onClick={() => { if (window.confirm('Tout effacer et repartir de zéro ?')) { resetAll(); toast('Tout est remis à zéro') } }} />
      </div>
      <p className="mut" style={{ textAlign: 'center', fontSize: 12, marginTop: 18 }}>Grind · version 0.5</p>
      <Exercises open={exo} onClose={() => setExo(false)} />
    </div>
  )
}
