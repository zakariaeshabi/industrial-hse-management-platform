import axios from 'axios'
import {
  ArrowLeft,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Hash,
  LoaderCircle,
  MapPin,
  Save,
  UserRound,
} from 'lucide-react'
import {
  useEffect,
  useState,
  type FormEvent,
} from 'react'
import { useNavigate } from 'react-router'

import { useAuth } from '../hooks/useAuth'
import { fetchChecklists } from '../services/checklist.service'
import {
  createInspection,
  fetchActiveInspectors,
} from '../services/inspection.service'
import type { ChecklistListItem } from '../types/checklist'
import type { InspectionUserOption } from '../types/inspection'

import './CreateInspectionPage.css'

interface InspectionForm {
  reference: string
  title: string
  description: string
  checklistId: string
  inspectorId: string
  area: string
  scheduledAt: string
}

interface ApiErrorPayload {
  message?: string
  errors?: Record<string, string[]>
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function generateReference(): string {
  const date = new Date()

  const datePart = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join('')

  const timePart = [
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join('')

  return `INS-JFC2-${datePart}-${timePart}`
}

function toDateTimeInputValue(
  date: Date,
): string {
  const timezoneOffset =
    date.getTimezoneOffset() * 60_000

  return new Date(
    date.getTime() - timezoneOffset,
  )
    .toISOString()
    .slice(0, 16)
}

function getDefaultSchedule(): string {
  const date = new Date()

  date.setDate(date.getDate() + 1)
  date.setHours(9, 0, 0, 0)

  return toDateTimeInputValue(date)
}

function getMinimumSchedule(): string {
  const date = new Date()

  date.setMinutes(date.getMinutes() + 5)

  return toDateTimeInputValue(date)
}

function getErrorMessage(
  error: unknown,
): string {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const fieldErrors =
      error.response?.data.errors ?? {}

    const firstFieldError =
      Object.values(fieldErrors).flat()[0]

    return (
      firstFieldError ??
      error.response?.data.message ??
      'Impossible de planifier l’inspection.'
    )
  }

  return 'Une erreur inattendue est survenue.'
}

export function CreateInspectionPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [form, setForm] =
    useState<InspectionForm>(() => ({
      reference: generateReference(),
      title: '',
      description: '',
      checklistId: '',
      inspectorId: '',
      area: '',
      scheduledAt: getDefaultSchedule(),
    }))

  const [checklists, setChecklists] =
    useState<ChecklistListItem[]>([])

  const [inspectors, setInspectors] =
    useState<InspectionUserOption[]>([])

  const [isLoadingOptions, setIsLoadingOptions] =
    useState(true)

  const [isSubmitting, setIsSubmitting] =
    useState(false)

  const [optionsError, setOptionsError] =
    useState<string | null>(null)

  const [submitError, setSubmitError] =
    useState<string | null>(null)

  const canPlan =
    user?.permissions.includes(
      'inspections.plan',
    ) ?? false

  useEffect(() => {
    let isCancelled = false

    Promise.all([
      fetchChecklists({
        page: 1,
        limit: 100,
        status: 'PUBLISHED',
      }),
      fetchActiveInspectors(),
    ])
      .then(
        ([
          checklistResult,
          inspectorResult,
        ]) => {
          if (isCancelled) return

          setChecklists(
            checklistResult.checklists,
          )

          setInspectors(inspectorResult)
          setOptionsError(null)
        },
      )
      .catch((error: unknown) => {
        console.error(
          'Erreur de préparation du formulaire :',
          error,
        )

        if (!isCancelled) {
          setOptionsError(
            getErrorMessage(error),
          )
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoadingOptions(false)
        }
      })

    return () => {
      isCancelled = true
    }
  }, [])

  const updateField = (
    field: keyof InspectionForm,
    value: string,
  ) => {
    setForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }))
  }

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()
    setSubmitError(null)

    if (!user?.site) {
      setSubmitError(
        'Aucun site n’est associé à votre compte.',
      )
      return
    }

    if (!form.checklistId) {
      setSubmitError(
        'Sélectionnez une checklist publiée.',
      )
      return
    }

    if (!form.inspectorId) {
      setSubmitError(
        'Sélectionnez un inspecteur.',
      )
      return
    }

    const scheduledDate = new Date(
      form.scheduledAt,
    )

    if (
      Number.isNaN(scheduledDate.getTime()) ||
      scheduledDate.getTime() <= Date.now()
    ) {
      setSubmitError(
        'La date doit être située dans le futur.',
      )
      return
    }

    setIsSubmitting(true)

    try {
      await createInspection({
        reference:
          form.reference.trim().toUpperCase(),
        title: form.title.trim(),
        description:
          form.description.trim() || undefined,
        checklistId: Number(
          form.checklistId,
        ),
        siteId: user.site.id,
        area: form.area.trim() || undefined,
        scheduledAt:
          scheduledDate.toISOString(),
        inspectorId: Number(
          form.inspectorId,
        ),
      })

      navigate('/inspections', {
        replace: true,
      })
    } catch (error: unknown) {
      console.error(
        'Erreur de planification :',
        error,
      )

      setSubmitError(
        getErrorMessage(error),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!canPlan) {
    return (
      <main className="create-inspection-page">
        <section className="create-inspection-access">
          <ClipboardCheck size={38} />

          <h1>Accès non autorisé</h1>

          <p>
            Vous ne disposez pas de la permission
            nécessaire pour planifier une inspection.
          </p>

          <button
            type="button"
            onClick={() =>
              navigate('/inspections')
            }
          >
            Retour aux inspections
          </button>
        </section>
      </main>
    )
  }

  return (
    <main className="create-inspection-page">
      <header className="create-inspection-header">
        <button
          className="create-inspection-back"
          type="button"
          onClick={() =>
            navigate('/inspections')
          }
        >
          <ArrowLeft size={18} />
          Retour aux inspections
        </button>

        <p className="create-inspection-eyebrow">
          Contrôle opérationnel
        </p>

        <h1>Planifier une inspection</h1>

        <p className="create-inspection-subtitle">
          Préparez une mission terrain à partir
          d’une checklist HSE publiée.
        </p>
      </header>

      <div className="create-inspection-layout">
        <form
          className="create-inspection-form"
          onSubmit={handleSubmit}
        >
          <div className="create-inspection-section">
            <div className="create-inspection-section__title">
              <ClipboardCheck size={21} />

              <div>
                <h2>Informations générales</h2>
                <p>
                  Identifiez clairement la mission
                  d’inspection.
                </p>
              </div>
            </div>

            <div className="create-inspection-grid">
              <label className="create-inspection-field">
                <span>
                  <Hash size={15} />
                  Référence
                </span>

                <input
                  required
                  type="text"
                  minLength={3}
                  maxLength={50}
                  pattern="[A-Za-z0-9-]+"
                  value={form.reference}
                  onChange={(event) =>
                    updateField(
                      'reference',
                      event.target.value,
                    )
                  }
                />
              </label>

              <label className="create-inspection-field">
                <span>
                  <FileText size={15} />
                  Titre
                </span>

                <input
                  required
                  type="text"
                  minLength={3}
                  maxLength={200}
                  placeholder="Ex. Inspection sécurité des convoyeurs"
                  value={form.title}
                  onChange={(event) =>
                    updateField(
                      'title',
                      event.target.value,
                    )
                  }
                />
              </label>

              <label className="create-inspection-field create-inspection-field--full">
                <span>Description</span>

                <textarea
                  rows={4}
                  maxLength={5000}
                  placeholder="Objectifs et périmètre du contrôle..."
                  value={form.description}
                  onChange={(event) =>
                    updateField(
                      'description',
                      event.target.value,
                    )
                  }
                />
              </label>
            </div>
          </div>

          <div className="create-inspection-section">
            <div className="create-inspection-section__title">
              <CalendarDays size={21} />

              <div>
                <h2>Organisation de la mission</h2>
                <p>
                  Choisissez la checklist, l’inspecteur
                  et la date prévue.
                </p>
              </div>
            </div>

            {optionsError && (
              <div className="create-inspection-alert create-inspection-alert--error">
                {optionsError}
              </div>
            )}

            <div className="create-inspection-grid">
              <label className="create-inspection-field">
                <span>Checklist publiée</span>

                <select
                  required
                  value={form.checklistId}
                  disabled={isLoadingOptions}
                  onChange={(event) =>
                    updateField(
                      'checklistId',
                      event.target.value,
                    )
                  }
                >
                  <option value="">
                    Sélectionner une checklist
                  </option>

                  {checklists.map((checklist) => (
                    <option
                      key={checklist.id}
                      value={checklist.id}
                    >
                      {checklist.reference} —{' '}
                      {checklist.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="create-inspection-field">
                <span>
                  <UserRound size={15} />
                  Inspecteur
                </span>

                <select
                  required
                  value={form.inspectorId}
                  disabled={isLoadingOptions}
                  onChange={(event) =>
                    updateField(
                      'inspectorId',
                      event.target.value,
                    )
                  }
                >
                  <option value="">
                    Sélectionner un inspecteur
                  </option>

                  {inspectors.map((inspector) => (
                    <option
                      key={inspector.id}
                      value={inspector.id}
                    >
                      {inspector.firstName}{' '}
                      {inspector.lastName} —{' '}
                      {inspector.employeeNumber}
                    </option>
                  ))}
                </select>
              </label>

              <label className="create-inspection-field">
                <span>
                  <MapPin size={15} />
                  Zone
                </span>

                <input
                  type="text"
                  maxLength={150}
                  placeholder="Ex. Zone de production"
                  value={form.area}
                  onChange={(event) =>
                    updateField(
                      'area',
                      event.target.value,
                    )
                  }
                />
              </label>

              <label className="create-inspection-field">
                <span>
                  <CalendarDays size={15} />
                  Date et heure
                </span>

                <input
                  required
                  type="datetime-local"
                  min={getMinimumSchedule()}
                  value={form.scheduledAt}
                  onChange={(event) =>
                    updateField(
                      'scheduledAt',
                      event.target.value,
                    )
                  }
                />
              </label>
            </div>
          </div>

          {submitError && (
            <div className="create-inspection-alert create-inspection-alert--error">
              {submitError}
            </div>
          )}

          <footer className="create-inspection-actions">
            <button
              className="create-inspection-cancel"
              type="button"
              disabled={isSubmitting}
              onClick={() =>
                navigate('/inspections')
              }
            >
              Annuler
            </button>

            <button
              className="create-inspection-submit"
              type="submit"
              disabled={
                isSubmitting ||
                isLoadingOptions ||
                Boolean(optionsError) ||
                checklists.length === 0 ||
                inspectors.length === 0
              }
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle
                    className="create-inspection-spin"
                    size={18}
                  />
                  Planification...
                </>
              ) : (
                <>
                  <Save size={18} />
                  Planifier l’inspection
                </>
              )}
            </button>
          </footer>
        </form>

        <aside className="create-inspection-sidebar">
          <section className="create-inspection-site-card">
            <MapPin size={23} />

            <p>Site concerné</p>

            <strong>
              {user?.site?.code ?? 'Non défini'}
            </strong>

            <span>
              {user?.site?.name ??
                'Aucun site associé'}
            </span>

            {user?.site?.location && (
              <small>
                {user.site.location}
              </small>
            )}
          </section>

          <section className="create-inspection-help">
            <h2>Avant de planifier</h2>

            <ol>
              <li>
                Vérifiez que la checklist est publiée.
              </li>
              <li>
                Affectez un inspecteur actif.
              </li>
              <li>
                Choisissez une date future.
              </li>
              <li>
                Précisez la zone du contrôle.
              </li>
            </ol>
          </section>
        </aside>
      </div>
    </main>
  )
}