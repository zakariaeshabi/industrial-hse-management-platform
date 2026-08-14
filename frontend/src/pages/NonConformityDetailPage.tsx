import {
  AlertOctagon,
  ArrowLeft,
  CalendarClock,
  ClipboardCheck,
  Link2,
  LoaderCircle,
  MapPin,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'

import { fetchNonConformityDetail } from '../services/non-conformity.service'
import type { NonConformityDetail } from '../types/non-conformity'
import './NonConformityDetailPage.css'

const statusLabels = {
  OPEN: 'Ouverte', IN_PROGRESS: 'En cours', PENDING_VERIFICATION: 'En vérification', CLOSED: 'Clôturée', CANCELLED: 'Annulée',
} as const
const severityLabels = { MINOR: 'Mineure', MAJOR: 'Majeure', CRITICAL: 'Critique' } as const
const riskLabels = { LOW: 'Faible', MODERATE: 'Modéré', HIGH: 'Élevé', CRITICAL: 'Critique' } as const
const dateFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' })
const dateTimeFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })

function formatDate(value: string | null, withTime = false) {
  if (!value) return 'Non renseignée'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date invalide'
  return withTime ? dateTimeFormatter.format(date) : dateFormatter.format(date)
}

export function NonConformityDetailPage() {
  const navigate = useNavigate()
  const { nonConformityId } = useParams()
  const parsedId = Number(nonConformityId)
  const [item, setItem] = useState<NonConformityDetail | null>(null)
  const [isLoading, setIsLoading] = useState(
    Number.isInteger(parsedId) && parsedId > 0,
  )
  const [errorMessage, setErrorMessage] = useState<string | null>(
    Number.isInteger(parsedId) && parsedId > 0
      ? null
      : 'Identifiant de non-conformité invalide.',
  )

  useEffect(() => {
    let cancelled = false
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      return () => { cancelled = true }
    }

    fetchNonConformityDetail(parsedId)
      .then((data) => { if (!cancelled) { setItem(data); setErrorMessage(null) } })
      .catch((error: unknown) => { console.error('Détail indisponible :', error); if (!cancelled) setErrorMessage('Impossible de charger cette non-conformité.') })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [parsedId])

  if (isLoading) return <main className="nc-detail-state"><LoaderCircle className="nc-detail-spin" size={34} /><p>Chargement de la fiche...</p></main>
  if (!item || errorMessage) return <main className="nc-detail-state"><AlertOctagon size={42} /><h1>Fiche indisponible</h1><p>{errorMessage}</p><button onClick={() => navigate('/non-conformities')}>Retour au registre</button></main>

  return (
    <main className="nc-detail-page">
      <button className="nc-detail-back" onClick={() => navigate('/non-conformities')}><ArrowLeft size={18} />Retour aux non-conformités</button>
      <header className="nc-detail-header"><div><p>{item.reference}</p><h1>{item.title}</h1><span>Créée le {formatDate(item.createdAt, true)} · Mise à jour le {formatDate(item.updatedAt, true)}</span></div><div className="nc-detail-badges"><span className={`nc-severity nc-severity--${item.severity.toLowerCase()}`}>{severityLabels[item.severity]}</span><span className={`nc-status nc-status--${item.status.toLowerCase()}`}>{statusLabels[item.status]}</span></div></header>

      <div className="nc-detail-grid">
        <section className="nc-detail-main"><header><ClipboardCheck size={21} /><h2>Description de l’écart</h2></header><p>{item.description}</p>{item.requirementReference && <div className="nc-detail-requirement"><ShieldCheck size={19} /><span><small>Exigence applicable</small><strong>{item.requirementReference}</strong></span></div>}</section>
        <aside className="nc-detail-summary"><h2>Synthèse</h2><div><MapPin size={18} /><span><small>Site / zone</small><strong>{item.site.code} · {item.area ?? item.site.location ?? item.site.name}</strong></span></div><div><CalendarClock size={18} /><span><small>Échéance</small><strong>{formatDate(item.dueDate)}</strong></span></div><div><AlertOctagon size={18} /><span><small>Niveau de risque</small><strong>{riskLabels[item.riskLevel]}</strong></span></div></aside>
      </div>

      <section className="nc-detail-people"><header><UserRound size={21} /><h2>Responsabilités</h2></header><div><article><small>Détectée par</small><strong>{item.detectedBy.firstName} {item.detectedBy.lastName}</strong><span>{item.detectedBy.email}</span></article><article><small>Responsable affecté</small><strong>{item.assignedTo ? `${item.assignedTo.firstName} ${item.assignedTo.lastName}` : 'Non affecté'}</strong><span>{item.assignedTo?.email ?? 'Aucun responsable désigné'}</span></article></div></section>

      {(item.inspection || item.incident) && <section className="nc-detail-link"><Link2 size={21} /><div><h2>Origine associée</h2><p>{item.inspection ? `Inspection ${item.inspection.reference ?? ''} · ${item.inspection.title ?? ''}` : `Incident ${item.incident?.reference ?? ''} · ${item.incident?.title ?? ''}`}</p></div></section>}

      {(item.rootCause || item.closureComment) && <section className="nc-detail-closure"><h2>Clôture</h2><div><article><small>Cause racine</small><p>{item.rootCause ?? 'Non renseignée'}</p></article><article><small>Commentaire de clôture</small><p>{item.closureComment ?? 'Non renseigné'}</p></article></div>{item.closedBy && <footer>Clôturée par {item.closedBy.firstName} {item.closedBy.lastName}, le {formatDate(item.closedAt, true)}</footer>}</section>}
    </main>
  )
}
