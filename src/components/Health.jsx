import { useState } from 'react'
import { useStore, dkey } from '../store'
import { STEPS_URL, SHORTCUT_NAME, pullSteps, runShortcut, ago } from '../sync'
import { startPedometer } from '../sensors'
import { Icon, toast, fmt } from './ui'

function Copy({ label, value }) {
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); toast('Copié') } catch { toast('Copie impossible, sélectionne le texte') }
  }
  return (
    <div style={{ marginBottom: 12 }}>
      <div className="label" style={{ marginBottom: 6 }}>{label}</div>
      <div className="row" style={{ gap: 8 }}>
        <code style={{ flex: 1, minWidth: 0, fontSize: 12, padding: '11px 12px', borderRadius: 14, background: 'rgba(255,255,255,.06)', border: '1px solid var(--line)', overflowWrap: 'anywhere', userSelect: 'all' }}>{value}</code>
        <button className="btn ghost sm" onClick={copy}>Copier</button>
      </div>
    </div>
  )
}

const STEPS = [
  ['Lis tes pas', <>App <b>Raccourcis</b> › <b>+</b>. Ajoute <b>Rechercher des échantillons de santé</b> : Type <b>Nombre de pas</b>, Date de début <b>Aujourd'hui</b>.</>],
  ['Fais le total', <>Ajoute <b>Calculer les statistiques</b> › <b>Somme</b>.</>],
  ['Envoie à Grind', <>Ajoute <b>Obtenir le contenu de l'URL</b>. Colle <b>ton lien</b>, puis juste après le <b>=</b> de la fin, insère la variable <b>Statistiques</b>. Touche <b>Afficher plus</b> › Méthode <b>POST</b>.</>],
  ['Nomme-le', <>Appelle-le <b>{SHORTCUT_NAME}</b> et lance-le une fois pour autoriser Santé. C'est fini.</>],
]

export default function Health() {
  const [s] = useStore()
  const [busy, setBusy] = useState(false)
  const { token, connected, lastUpdate } = s.sync
  const today = s.steps[dkey()] || 0

  const refresh = async () => {
    setBusy(true)
    const r = await pullSteps(token)
    setBusy(false)
    toast(r.ok ? (r.count ? 'Pas mis à jour' : 'Rien reçu pour l\'instant') : r.error || 'Erreur')
  }

  return (
    <>
      <div className="card neon" style={{ '--d': '2s' }}>
        <div className="row between">
          <div>
            <div className="label">Pas depuis l'app Santé</div>
            <h3 style={{ fontSize: 21, marginTop: 6 }}>{connected ? 'Connecté' : 'Pas encore connecté'}</h3>
            <div className="mut" style={{ fontSize: 13, marginTop: 3 }}>{connected ? `Dernier envoi ${ago(lastUpdate)} · ${fmt(today)} pas aujourd'hui` : 'Suis les étapes en dessous, ça prend 3 minutes'}</div>
          </div>
          {connected && <div className="pulse" />}
        </div>
        <div className="grid2" style={{ marginTop: 14 }}>
          <button className="btn sm" onClick={runShortcut}>Synchroniser</button>
          <button className="btn ghost sm" onClick={refresh} disabled={busy}>{busy ? '…' : 'Actualiser'}</button>
        </div>
        <p className="mut" style={{ fontSize: 12, marginBottom: 0 }}>« Synchroniser » lance le raccourci puis te ramène ici. Ce sont les vrais pas comptés par ton iPhone et ta montre.</p>
      </div>

      <div className="card">
        <Copy label="Ton lien perso (garde-le pour toi)" value={`${STEPS_URL}?token=${token}&steps=`} />
        <p className="mut" style={{ fontSize: 12, margin: 0 }}>Ton code est déjà dedans, tu n'as rien d'autre à recopier.</p>
      </div>

      <div className="card">
        <div className="label" style={{ marginBottom: 6 }}>Installer le raccourci · 2 min</div>
        {STEPS.map(([t, d], i) => (
          <div className="list-item" key={i} style={{ alignItems: 'flex-start' }}>
            <div className="ico" style={{ width: 32, height: 32, fontWeight: 700, fontSize: 14 }}>{i + 1}</div>
            <div style={{ flex: 1, fontSize: 14, lineHeight: 1.45 }}><b>{t}</b><div className="mut">{d}</div></div>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="label" style={{ marginBottom: 6 }}>Bonus : tout seul</div>
        <p className="mut" style={{ fontSize: 13, margin: 0, lineHeight: 1.45 }}>Sans ça, le bouton « Synchroniser » suffit. Pour que ça se fasse sans toi : Raccourcis › <b>Automatisation</b> › <b>+</b> › <b>Heure de la journée</b> › 22 h, quotidien, <b>Exécuter immédiatement</b> › {SHORTCUT_NAME}.</p>
      </div>

      <div className="card">
        <div className="label" style={{ marginBottom: 6 }}>Pas d'iPhone ?</div>
        <p className="mut" style={{ fontSize: 13, marginTop: 0 }}>Le podomètre du navigateur compte la marche régulière quand l'appli est ouverte. Moins précis que Santé, et il se coupe dès que Santé envoie tes pas.</p>
        <button className="btn ghost block" onClick={async () => toast((await startPedometer()) ? 'Podomètre activé' : 'Capteur de mouvement indisponible')}><Icon n="walk" s={17} /> Activer le podomètre du navigateur</button>
      </div>
    </>
  )
}
