import { API } from '../native'
import { useEffect, useRef, useState } from 'react'
import { deviceFp } from '../premium'
import { coachLeft, spendCoach, refundCoach, openPaywall, isPremium, FREE_COACH } from '../store'
import { useStore, setState, getState, dkey, addDays, streak, countDone, calcPlan, sessionsOf, GOALS, LEVELS } from '../store'
import { startTimer } from '../timer'
import { Icon, Sheet, toast } from './ui'
import Mascot from './Mascot'

// Tout ce que le coach doit savoir, envoyé avec chaque question
function buildContext(s, currentId) {
  const today = new Date()
  const monday = addDays(today, -((today.getDay() + 6) % 7))
  const p = s.profile
  const plan = calcPlan(p)
  const days = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
  const history = Object.entries(s.done).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 60).map(([d, v]) => `${d} ${v.label}`)
  const next = [...Array(7)].map((_, i) => { const d = addDays(today, i), k = dkey(d), pl = s.plan[k]; return `${dkey(d)} ${days[d.getDay()]} : ${s.done[k] ? 'fait (' + s.done[k].label + ')' : pl?.type === 'workout' ? pl.label : pl?.type === 'rest' ? 'repos' : pl?.type === 'pause' ? 'pause' : 'rien'}` })
  // mémoire : ce qui s'est dit dans les conversations précédentes
  const memory = (s.chats || []).filter((c) => c.id !== currentId && c.messages.length).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6).map((c) => ({
    date: new Date(c.updatedAt).toISOString().slice(0, 10), sujet: c.title,
    resume: c.messages.filter((m) => m.role === 'assistant' && !m.error).slice(-1)[0]?.content.replace(/\[\[[^\]]+\]\]/g, '').slice(0, 280) || '',
  }))
  return {
    prenom: p.name, sexe: p.sex === 'f' ? 'femme' : 'homme', age: p.age, taille_cm: p.height, poids_kg: p.weight, poids_vise_kg: p.targetWeight,
    objectif: GOALS[p.goal]?.label, niveau: LEVELS[p.level], seances_par_semaine: p.freq, duree_seance_min: p.duration, heure_salle: p.gymTime,
    ses_seances: sessionsOf(s),
    semaine_type: Object.fromEntries([1, 2, 3, 4, 5, 6, 0].map((d) => [days[d], s.weekTemplate[d] === 'rest' ? 'repos' : s.weekTemplate[d]])),
    besoins_jour: { kcal: plan.kcal, proteines_g: plan.protein, glucides_g: plan.carbs, lipides_g: plan.fat, eau_l: plan.water, imc: plan.bmi },
    cette_semaine: `${countDone(s, dkey(monday), dkey(addDays(monday, 6)))} séances sur ${s.goals.sessionsPerWeek}`,
    seances_30_jours: countDone(s, dkey(addDays(today, -29)), dkey(today)),
    serie_jours: streak(s),
    total_seances: Object.keys(s.done).length,
    mode_pause: s.pause?.on ? `oui${s.pause.until ? ' jusqu\'au ' + s.pause.until : ''}` : 'non',
    salle: s.gym?.name || 'non renseignée',
    pesees: s.weights.slice(-20).map((w) => `${w.date} ${w.kg} kg`),
    son_pourquoi: s.why?.text || null,
    historique_seances: history,
    prochains_jours: next,
    chrono_repos_habituel_s: s.timer?.last,
    conversations_precedentes: memory,
    ce_que_tu_sais_de_lui: (s.coachMem || []).map((m) => m.t),
  }
}

const IDEAS = ['Comment je progresse ?', "Je suis crevé, j'y vais quand même ?", 'Que manger avant la salle ?', 'Améliore mon programme', 'Comment bien faire un squat ?']

/* ---------- Mise en forme des réponses ---------- */
function inline(text, key) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => part.startsWith('**') && part.endsWith('**') ? <b key={key + '-' + i}>{part.slice(2, -2)}</b> : part.replace(/\*/g, ''))
}

const APP_LINKS = {
  planning: ['cal', 'Ouvrir mon planning', 'calendar'],
  salle: ['pin', 'Ma salle et mon rappel', 'profile', 'gym'],
  seances: ['dumb', 'Mes séances', 'profile'],
  infos: ['user', 'Mes infos', 'profile'],
}

function Card({ kind, value, go }) {
  const [s] = useStore()
  if (kind === 'video') {
    const q = value.trim()
    return (
      <a className="embed" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`} target="_blank" rel="noreferrer">
        <span className="embed-ico"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg></span>
        <span className="embed-txt"><b>Voir en vidéo</b><small>{q}</small></span>
        <Icon n="chevR" s={16} />
      </a>
    )
  }
  if (kind === 'timer') {
    const secs = Math.min(300, Math.max(30, parseInt(value, 10) || 90))
    return (
      <button className="embed" onClick={() => { startTimer(s, secs); toast(`Repos de ${secs} s lancé`) }}>
        <span className="embed-ico"><Icon n="timer" s={18} /></span>
        <span className="embed-txt"><b>Lancer un repos</b><small>{Math.floor(secs / 60) ? `${Math.floor(secs / 60)} min ${secs % 60 ? secs % 60 + ' s' : ''}` : `${secs} s`}</small></span>
        <Icon n="chevR" s={16} />
      </button>
    )
  }
  const link = APP_LINKS[value.trim().toLowerCase()]
  if (kind === 'app' && link) {
    return (
      <button className="embed" onClick={() => go?.(link[2], link[3])}>
        <span className="embed-ico"><Icon n={link[0]} s={18} /></span>
        <span className="embed-txt"><b>{link[1]}</b><small>Dans Grind</small></span>
        <Icon n="chevR" s={16} />
      </button>
    )
  }
  return null
}

// Mémoire du coach : il glisse [[mémo: …]] / [[oubli: …]] en fin de réponse, on les range et on les retire du texte
const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').trim()
function rememberFrom(answer) {
  const add = [], del = []
  const text = answer.replace(/^\s*\[\[\s*(m[ée]mo|oubli)\s*:\s*([^\]]{2,160})\]\]\s*$/gim, (_, kind, v) => { (/^o/i.test(kind) ? del : add).push(v.trim()); return '' }).trim()
  if (add.length || del.length) setState((st) => {
    let m = (st.coachMem || []).filter((x) => !del.some((d) => norm(x.t).includes(norm(d)) || norm(d).includes(norm(x.t))))
    for (const t of add.slice(0, 2)) if (!m.some((x) => norm(x.t) === norm(t))) m.push({ t, at: Date.now() })
    return { ...st, coachMem: m.slice(-30) }
  })
  return { text, mem: add.slice(0, 2) }
}

function Rich({ text, go }) {
  const out = []
  text.replace(/\r/g, '').split('\n').forEach((raw, i) => {
    const line = raw.trim()
    if (!line || /^\[\[\s*(m[ée]mo|oubli|m|me|mé|o|ou)/i.test(line) || line === '[' || line === '[[') return // lignes de mémoire : jamais affichées
    const card = line.match(/^\[\[\s*(video|app|timer)\s*:\s*([^\]]+)\]\]$/i)
    if (card) { out.push(<Card key={i} kind={card[1].toLowerCase()} value={card[2]} go={go} />); return }
    const clean = line.replace(/\[\[[^\]]*\]\]/g, '').trim()
    if (!clean) return
    if (/^#{1,4}\s+/.test(clean)) { out.push(<div key={i} className="r-h">{inline(clean.replace(/^#{1,4}\s+/, ''), i)}</div>); return }
    const num = clean.match(/^(\d+)[.)]\s+(.*)$/)
    if (num) { out.push(<div key={i} className="r-li"><span className="r-num">{num[1]}</span><span>{inline(num[2], i)}</span></div>); return }
    if (/^[-•*]\s+/.test(clean)) { out.push(<div key={i} className="r-li"><span className="r-dot" /><span>{inline(clean.replace(/^[-•*]\s+/, ''), i)}</span></div>); return }
    out.push(<p key={i} className="r-p">{inline(clean, i)}</p>)
  })
  return <div className="rich">{out}</div>
}

/* ---------- Écran du coach ---------- */
let inflight = false // une réponse arrive encore (même si on a changé d'onglet entre-temps)
export default function Coach({ onClose, tab, go }) {
  const [s] = useStore()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [hist, setHist] = useState(false)
  const [kb, setKb] = useState(false)
  const end = useRef(null)
  const box = useRef(null)
  // Défile seulement la liste des messages (jamais la page entière, sinon la barre du bas remonte)
  const toEnd = (smooth) => { const b = box.current; if (b) b.scrollTo({ top: b.scrollHeight, behavior: smooth ? 'smooth' : 'auto' }) }
  const chats = s.chats || []
  const current = chats.find((c) => c.id === s.chatId)
  const chat = current?.messages || []

  useEffect(() => { toEnd(true) }, [chat.length, chat.at(-1)?.content])

  // Clavier ouvert : on cache la barre du bas et on cale le chat sur la zone visible au-dessus du clavier
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('kb', kb)
    const vv = window.visualViewport
    const fit = () => {
      if (!vv) return
      root.style.setProperty('--vvh', `${vv.height}px`)
      root.style.setProperty('--vvt', `${vv.offsetTop}px`)
      root.style.setProperty('--kbpad', vv.offsetTop > 20 ? '0px' : 'calc(env(safe-area-inset-top) + 30px)')
      if (kb) toEnd()
    }
    fit()
    // iOS ouvre le clavier en plusieurs étapes : on recale pendant 1 s pour ne laisser aucun trou
    let n = 0
    const iv = setInterval(() => { fit(); if (++n > 20) clearInterval(iv) }, 50)
    window.addEventListener('scroll', fit)
    vv?.addEventListener('resize', fit)
    vv?.addEventListener('scroll', fit)
    return () => { clearInterval(iv); window.removeEventListener('scroll', fit); vv?.removeEventListener('resize', fit); vv?.removeEventListener('scroll', fit); root.classList.remove('kb') }
  }, [kb])
  // Clavier fermé : on remet la page tout en haut pour que la barre reprenne sa place
  useEffect(() => { if (!kb) { window.scrollTo(0, 0); setTimeout(() => window.scrollTo(0, 0), 300) } }, [kb])

  // Question en attente (ex. bouton « J'ai la flemme » de l'accueil) : envoyée automatiquement
  useEffect(() => {
    const q = getState().coachAsk
    if (!q) return
    setState((st) => ({ ...st, coachAsk: null }))
    setTimeout(() => ask(q), 250)
  }, []) // eslint-disable-line

  const write = (id, fn) => setState((st) => ({ ...st, chats: (st.chats || []).map((c) => (c.id === id ? { ...c, messages: fn(c.messages), updatedAt: Date.now() } : c)) }))

  const ask = async (q) => {
    const question = (q ?? text).trim()
    if (!question || busy || inflight) return
    if (!navigator.onLine) { if (q) setText(question); toast('Pas de réseau : le coach revient dès que t\'as du réseau'); return }
    if (coachLeft(getState()) <= 0) { if (q) setText(question); openPaywall('coach'); return }
    spendCoach()
    setText('')
    setBusy(true)
    inflight = true
    const at = Date.now() // repère de cette question et de sa réponse
    const put = (content, extra) => write(id, (m) => m.map((x) => (x.at === at && x.role === 'assistant' ? { role: 'assistant', content, at, ...extra } : x)))
    let id = getState().chatId
    if (!current) {
      id = 'c' + Date.now()
      setState((st) => ({ ...st, chatId: id, chats: [{ id, title: question.slice(0, 60), updatedAt: Date.now(), messages: [] }, ...(st.chats || [])].slice(0, 30) }))
    }
    const history = [...chat.filter((m) => !m.error && m.content), { role: 'user', content: question, at }]
    write(id, (m) => [...m, history.at(-1), { role: 'assistant', content: '', at }].slice(-60))
    try {
      const r = await fetch(API + '/api/coach', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: history.slice(-16), context: buildContext(getState(), id), member: getState().member?.id, fp: await deviceFp() }) })
      if (r.status === 402) throw new Error('limit')
      if (r.status === 503 && (await r.clone().text()).includes('activé')) throw new Error('off')
      if (!r.ok || !r.body) throw new Error()
      const reader = r.body.getReader(), dec = new TextDecoder()
      let answer = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        answer += dec.decode(value, { stream: true })
        put(answer)
      }
      if (!answer.trim()) throw new Error()
      inflight = false
      const { text: clean, mem } = rememberFrom(answer)
      put(clean, mem.length ? { mem } : undefined)
    } catch (e) {
      inflight = false
      if (e?.message === 'limit') { setState((st) => ({ ...st, coachUse: { day: dkey(), n: 99 }, chats: (st.chats || []).map((c) => (c.id === id ? { ...c, messages: c.messages.filter((x) => x.at !== at) } : c)).filter((c) => c.messages.length) })); setText(question); openPaywall('coach'); setBusy(false); return }
      const msg = e?.message === 'off' ? "Le coach arrive très bientôt, il n'est pas encore activé." : "Je n'arrive pas à répondre là, réessaie dans un instant."
      put(msg, { error: true })
      refundCoach() // pas de réponse : le message ne compte pas
    }
    setBusy(false)
  }

  const newChat = () => { setState((st) => ({ ...st, chatId: null })); setHist(false) }
  const openChat = (id) => { setState((st) => ({ ...st, chatId: id })); setHist(false) }
  const delChat = (id) => setState((st) => ({ ...st, chats: st.chats.filter((c) => c.id !== id), chatId: st.chatId === id ? null : st.chatId }))
  const when = (t) => { const d = new Date(t), k = dkey(d); return k === dkey() ? d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : k === dkey(addDays(new Date(), -1)) ? 'Hier' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) }

  return (
    <div className={`coach ${tab ? 'tab' : ''} ${kb ? 'kbon' : ''}`}>
      <div className="coach-top">
        {!tab && <button className="back" onClick={onClose}><Icon n="chevL" s={18} /> Retour</button>}
        <div className="row" style={{ gap: 10, minWidth: 0 }}>
          <span className="coach-av m"><Mascot size={38} still={!busy} mood={busy ? 'think' : 'happy'} /></span>
          <div style={{ minWidth: 0 }}><div style={{ fontWeight: 700 }}>Coach Grind</div><div className="mut" style={{ fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{current ? current.title : 'Connaît ton programme et tes séances'}</div></div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className="gbtn glass sm" onClick={() => setHist(true)} aria-label="Historique"><Icon n="hist" s={18} /></button>
          <button className="gbtn glass sm" onClick={newChat} aria-label="Nouvelle conversation"><Icon n="edit" s={18} /></button>
        </div>
      </div>

      <div className="coach-msgs" ref={box}>
        {!chat.length && (
          <div className="coach-empty">
            <Mascot size={130} mood="cheer" />
            <h2 style={{ fontSize: 22, marginTop: 14 }}>Salut {s.profile.name || ''}</h2>
            <p className="mut" style={{ fontSize: 14, lineHeight: 1.5, margin: '6px 0 18px' }}>Pose-moi tes questions sur ta muscu, ta récup ou ce que tu manges. Je vois ta progression.</p>
            <div className="coach-ideas">{IDEAS.map((i) => <button key={i} className="chip" onClick={() => ask(i)}>{i}</button>)}</div>
          </div>
        )}
        {chat.map((m, i) => m.role === 'assistant' ? (
          <div key={i} className="bubble-row">
            <Mascot size={30} still mood={m.content ? 'happy' : 'think'} />
            <div className={`bubble assistant ${m.error ? 'err' : ''}`}>{m.content ? <Rich text={m.content} go={go} /> : (busy || inflight) ? <span className="typing"><i /><i /><i /></span> : <p className="r-p">Réponse coupée, renvoie ta question.</p>}{m.mem?.length > 0 && <div className="mem-chip">🧠 Retenu : {m.mem.join(' · ')}</div>}</div>
          </div>
        ) : (
          <div key={i} className="bubble user">{m.content}</div>
        ))}
        <div ref={end} />
      </div>

      <form className="coach-input" onSubmit={(e) => { e.preventDefault(); ask() }}>
        <input value={text} onChange={(e) => setText(e.target.value)} onFocus={() => setKb(true)} onBlur={() => setTimeout(() => setKb(false), 120)} placeholder="Écris à ton coach…" enterKeyHint="send" maxLength={2000} />
        <button type="submit" className="send" disabled={!text.trim() || busy || inflight} aria-label="Envoyer"><Icon n="send" s={18} w={2.4} /></button>
      </form>
      <p className="mut coach-note">{isPremium(s) ? 'Conseils généraux, pas un avis médical.' : <>{coachLeft(s)} / {FREE_COACH} messages gratuits aujourd'hui · <button className="cn-plus" onClick={() => openPaywall('coach')}>Grind+</button></>}</p>

      <Sheet open={hist} onClose={() => setHist(false)}>
        <div className="row between" style={{ marginBottom: 14 }}>
          <h2 style={{ fontSize: 22 }}>Conversations</h2>
          <button className="btn sm" onClick={newChat}><Icon n="edit" s={16} /> Nouvelle</button>
        </div>
        {!chats.length && <p className="mut">Aucune conversation pour l'instant.</p>}
        {chats.length > 0 && (
          <div className="card list" style={{ marginBottom: 0 }}>
            {[...chats].sort((a, b) => b.updatedAt - a.updatedAt).map((c) => (
              <div key={c.id} className={`srow ${c.id === s.chatId ? 'cur' : ''}`}>
                <button className="sl" style={{ textAlign: 'left' }} onClick={() => openChat(c.id)}>
                  <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.title}</div>
                  <div className="mut" style={{ fontSize: 12, fontWeight: 400 }}>{when(c.updatedAt)} · {Math.ceil(c.messages.length / 2)} échange{c.messages.length > 2 ? 's' : ''}</div>
                </button>
                <button className="mut" onClick={() => { if (window.confirm('Supprimer cette conversation ?')) delChat(c.id) }} aria-label="Supprimer"><Icon n="trash" s={17} /></button>
              </div>
            ))}
          </div>
        )}
      </Sheet>
    </div>
  )
}
