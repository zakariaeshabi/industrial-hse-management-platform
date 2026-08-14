import { AlertOctagon, ArrowLeft, LoaderCircle, MapPin } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'

import { useAuth } from '../hooks/useAuth'
import { getApiErrorMessage } from '../services/auth.service'
import { createNonConformity } from '../services/non-conformity.service'
import type { NonConformityRiskLevel, NonConformitySeverity } from '../types/non-conformity'
import './CreateNonConformityPage.css'

const pad = (value: number) => String(value).padStart(2, '0')
function generateReference() {
  const date = new Date()
  return `NC-JFC2-${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
}

export function CreateNonConformityPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [reference] = useState(generateReference)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [requirementReference, setRequirementReference] = useState('')
  const [severity, setSeverity] = useState<NonConformitySeverity>('MAJOR')
  const [riskLevel, setRiskLevel] = useState<NonConformityRiskLevel>('MODERATE')
  const [area, setArea] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)
    if (!user?.site?.id) return setErrorMessage('Aucun site valide n’est associé à votre compte.')
    if (title.trim().length < 3) return setErrorMessage('Le titre doit contenir au moins 3 caractères.')
    if (description.trim().length < 10) return setErrorMessage('La description doit contenir au moins 10 caractères.')

    setIsSubmitting(true)
    try {
      await createNonConformity({
        reference,
        siteId: user.site.id,
        title: title.trim(),
        description: description.trim(),
        requirementReference: requirementReference.trim() || undefined,
        severity,
        riskLevel,
        area: area.trim() || undefined,
        dueDate: dueDate || undefined,
      })
      navigate('/non-conformities')
    } catch (error: unknown) {
      setErrorMessage(getApiErrorMessage(error, 'Impossible de créer cette non-conformité.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="create-nc-page">
      <button className="create-nc-back" type="button" onClick={() => navigate('/non-conformities')}><ArrowLeft size={18} />Retour aux non-conformités</button>
      <header className="create-nc-header"><div><p>Maîtrise des écarts</p><h1>Créer une non-conformité</h1><span>Documentez l’écart, évaluez sa criticité et fixez son échéance de traitement.</span></div><div className="create-nc-header__icon"><AlertOctagon size={32} /></div></header>
      <form className="create-nc-form" onSubmit={handleSubmit}>
        <section><header><h2>Identification</h2><p>Description générale de l’écart constaté.</p></header><div className="create-nc-grid"><label><span>Référence</span><input value={reference} readOnly /></label><label><span>Site</span><div className="create-nc-readonly"><MapPin size={18} /><strong>{user?.site ? `${user.site.code} · ${user.site.name}` : 'Indisponible'}</strong></div></label><label className="create-nc-wide"><span>Titre *</span><input value={title} maxLength={200} placeholder="Exemple : Protection machine non conforme" onChange={(event) => setTitle(event.target.value)} /></label><label className="create-nc-wide"><span>Description *</span><textarea rows={5} value={description} maxLength={10000} placeholder="Décrivez précisément l’écart observé..." onChange={(event) => setDescription(event.target.value)} /></label></div></section>
        <section><header><h2>Classification et traitement</h2><p>Exigence applicable, criticité et échéance.</p></header><div className="create-nc-grid"><label><span>Exigence réglementaire</span><input value={requirementReference} maxLength={200} placeholder="ISO 45001 - 8.1" onChange={(event) => setRequirementReference(event.target.value)} /></label><label><span>Zone</span><input value={area} maxLength={150} placeholder="Zone de production" onChange={(event) => setArea(event.target.value)} /></label><label><span>Gravité *</span><select value={severity} onChange={(event) => setSeverity(event.target.value as NonConformitySeverity)}><option value="MINOR">Mineure</option><option value="MAJOR">Majeure</option><option value="CRITICAL">Critique</option></select></label><label><span>Niveau de risque *</span><select value={riskLevel} onChange={(event) => setRiskLevel(event.target.value as NonConformityRiskLevel)}><option value="LOW">Faible</option><option value="MODERATE">Modéré</option><option value="HIGH">Élevé</option><option value="CRITICAL">Critique</option></select></label><label><span>Date limite</span><input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></label></div></section>
        {errorMessage && <div className="create-nc-error">{errorMessage}</div>}
        <footer><button type="button" onClick={() => navigate('/non-conformities')}>Annuler</button><button className="create-nc-submit" type="submit" disabled={isSubmitting || !user?.site?.id}>{isSubmitting ? <><LoaderCircle className="create-nc-spin" size={18} />Enregistrement...</> : <><AlertOctagon size={18} />Créer la non-conformité</>}</button></footer>
      </form>
    </main>
  )
}
