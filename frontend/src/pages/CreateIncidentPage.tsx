import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  LoaderCircle,
  MapPin,
  ShieldAlert,
  UserRound,
} from 'lucide-react'
import {
  useEffect,
  useState,
  type FormEvent,
} from 'react'
import { useNavigate } from 'react-router'

import { useAuth } from '../hooks/useAuth'
import { getApiErrorMessage } from '../services/auth.service'
import {
  createIncident,
  fetchIncidentAssignees,
  type IncidentAssigneeOption,
} from '../services/incident.service'
import type {
  IncidentRiskLevel,
  IncidentType,
} from '../types/incident'

import './CreateIncidentPage.css'

const incidentTypeLabels: Record<
  IncidentType,
  string
> = {
  ACCIDENT: 'Accident',
  NEAR_MISS: 'Presque-accident',
  HAZARD: 'Danger identifié',
  ENVIRONMENTAL:
    'Événement environnemental',
  OTHER: 'Autre',
}

const riskLabels: Record<
  IncidentRiskLevel,
  string
> = {
  LOW: 'Faible',
  MODERATE: 'Modéré',
  HIGH: 'Élevé',
  CRITICAL: 'Critique',
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function generateReference(): string {
  const date = new Date()

  return [
    'INC-JFC2-',
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    '-',
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join('')
}

function toLocalDateTime(
  date: Date,
): string {
  const offset =
    date.getTimezoneOffset() * 60_000

  return new Date(
    date.getTime() - offset,
  )
    .toISOString()
    .slice(0, 16)
}

function getRiskLevel(
  score: number,
): IncidentRiskLevel {
  if (score <= 4) {
    return 'LOW'
  }

  if (score <= 9) {
    return 'MODERATE'
  }

  if (score <= 16) {
    return 'HIGH'
  }

  return 'CRITICAL'
}

export function CreateIncidentPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [reference] =
    useState(generateReference)

  const [title, setTitle] =
    useState('')

  const [description, setDescription] =
    useState('')

  const [incidentType, setIncidentType] =
    useState<IncidentType>('HAZARD')

  const [severity, setSeverity] =
    useState(3)

  const [probability, setProbability] =
    useState(3)

  const [area, setArea] =
    useState('')

  const [occurredAt, setOccurredAt] =
    useState(() =>
      toLocalDateTime(new Date()),
    )

  const [
    assignedToId,
    setAssignedToId,
  ] = useState('')

  const [
    immediateActions,
    setImmediateActions,
  ] = useState('')

  const [assignees, setAssignees] =
    useState<
      IncidentAssigneeOption[]
    >([])

  const [
    assigneeWarning,
    setAssigneeWarning,
  ] = useState<string | null>(null)

  const [isSubmitting, setIsSubmitting] =
    useState(false)

  const [
    errorMessage,
    setErrorMessage,
  ] = useState<string | null>(null)

  useEffect(() => {
    let isCancelled = false

    fetchIncidentAssignees()
      .then((users) => {
        if (isCancelled) {
          return
        }

        setAssignees(users)
        setAssigneeWarning(null)
      })
      .catch((error: unknown) => {
        console.error(
          'Impossible de charger les utilisateurs :',
          error,
        )

        if (!isCancelled) {
          setAssigneeWarning(
            'La liste des responsables est indisponible. L’incident peut être créé sans affectation.',
          )
        }
      })

    return () => {
      isCancelled = true
    }
  }, [])

  const siteId = user?.site?.id
  const riskScore =
    severity * probability

  const riskLevel =
    getRiskLevel(riskScore)

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()
    setErrorMessage(null)

    if (!siteId) {
      setErrorMessage(
        'Aucun site valide n’est associé à votre compte.',
      )
      return
    }

    if (title.trim().length < 3) {
      setErrorMessage(
        'Le titre doit contenir au moins 3 caractères.',
      )
      return
    }

    if (
      description.trim().length < 10
    ) {
      setErrorMessage(
        'La description doit contenir au moins 10 caractères.',
      )
      return
    }

    const occurredDate =
      new Date(occurredAt)

    if (
      Number.isNaN(
        occurredDate.getTime(),
      )
    ) {
      setErrorMessage(
        'La date de l’incident est invalide.',
      )
      return
    }

    if (
      occurredDate.getTime() >
      Date.now() + 5 * 60 * 1000
    ) {
      setErrorMessage(
        'La date de l’incident ne peut pas être située dans le futur.',
      )
      return
    }

    setIsSubmitting(true)

    try {
      await createIncident({
        reference,
        title: title.trim(),
        description:
          description.trim(),
        incidentType,
        severity,
        probability,
        siteId,
        area:
          area.trim() || undefined,
        occurredAt:
          occurredDate.toISOString(),
        assignedToId:
          assignedToId
            ? Number(assignedToId)
            : undefined,
        immediateActions:
          immediateActions.trim() ||
          undefined,
      })

      navigate('/incidents')
    } catch (error: unknown) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Impossible de déclarer cet incident.',
        ),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="create-incident-page">
      <button
        className="create-incident-back"
        type="button"
        onClick={() =>
          navigate('/incidents')
        }
      >
        <ArrowLeft size={18} />
        Retour aux incidents
      </button>

      <header className="create-incident-header">
        <div>
          <p>
            Signalement terrain
          </p>

          <h1>
            Déclarer un incident
          </h1>

          <span>
            Enregistrez les faits, évaluez
            le niveau de risque et
            précisez les premières
            actions prises.
          </span>
        </div>

        <div className="create-incident-header__icon">
          <AlertTriangle size={31} />
        </div>
      </header>

      <form
        className="create-incident-form"
        onSubmit={handleSubmit}
      >
        <section className="create-incident-section">
          <header>
            <ShieldAlert size={21} />

            <div>
              <h2>
                Identification
              </h2>

              <p>
                Informations générales sur
                l’événement.
              </p>
            </div>
          </header>

          <div className="create-incident-grid">
            <label>
              <span>Référence</span>

              <input
                type="text"
                value={reference}
                readOnly
              />
            </label>

            <label>
              <span>
                Type d’incident *
              </span>

              <select
                value={incidentType}
                onChange={(event) =>
                  setIncidentType(
                    event.target
                      .value as IncidentType,
                  )
                }
              >
                {Object.entries(
                  incidentTypeLabels,
                ).map(
                  ([value, label]) => (
                    <option
                      key={value}
                      value={value}
                    >
                      {label}
                    </option>
                  ),
                )}
              </select>
            </label>

            <label className="create-incident-field--wide">
              <span>Titre *</span>

              <input
                type="text"
                value={title}
                maxLength={200}
                placeholder="Exemple : Fuite détectée sur une conduite"
                onChange={(event) =>
                  setTitle(
                    event.target.value,
                  )
                }
              />
            </label>

            <label className="create-incident-field--wide">
              <span>Description *</span>

              <textarea
                rows={5}
                value={description}
                maxLength={10000}
                placeholder="Décrivez précisément les faits constatés..."
                onChange={(event) =>
                  setDescription(
                    event.target.value,
                  )
                }
              />
            </label>
          </div>
        </section>

        <section className="create-incident-section">
          <header>
            <CalendarClock size={21} />

            <div>
              <h2>
                Lieu et occurrence
              </h2>

              <p>
                Date, site et zone
                concernés.
              </p>
            </div>
          </header>

          <div className="create-incident-grid">
            <label>
              <span>Site</span>

              <div className="create-incident-readonly">
                <MapPin size={18} />

                <strong>
                  {user?.site
                    ? `${user.site.code} · ${user.site.name}`
                    : 'Site indisponible'}
                </strong>
              </div>
            </label>

            <label>
              <span>
                Date et heure *
              </span>

              <input
                type="datetime-local"
                value={occurredAt}
                max={toLocalDateTime(
                  new Date(),
                )}
                onChange={(event) =>
                  setOccurredAt(
                    event.target.value,
                  )
                }
              />
            </label>

            <label>
              <span>Zone</span>

              <input
                type="text"
                value={area}
                maxLength={150}
                placeholder="Zone de production"
                onChange={(event) =>
                  setArea(
                    event.target.value,
                  )
                }
              />
            </label>

            <label>
              <span>
                Responsable affecté
              </span>

              <div className="create-incident-select-icon">
                <UserRound size={18} />

                <select
                  value={assignedToId}
                  onChange={(event) =>
                    setAssignedToId(
                      event.target.value,
                    )
                  }
                >
                  <option value="">
                    Non affecté
                  </option>

                  {assignees.map(
                    (assignee) => (
                      <option
                        key={assignee.id}
                        value={assignee.id}
                      >
                        {
                          assignee.firstName
                        }{' '}
                        {
                          assignee.lastName
                        }{' '}
                        —{' '}
                        {
                          assignee.role.name
                        }
                      </option>
                    ),
                  )}
                </select>
              </div>
            </label>
          </div>

          {assigneeWarning && (
            <div className="create-incident-warning">
              {assigneeWarning}
            </div>
          )}
        </section>

        <section className="create-incident-section">
          <header>
            <AlertTriangle size={21} />

            <div>
              <h2>
                Évaluation du risque
              </h2>

              <p>
                Cotation automatique selon
                la sévérité et la
                probabilité.
              </p>
            </div>
          </header>

          <div className="create-incident-risk-layout">
            <div className="create-incident-grid">
              <label>
                <span>
                  Sévérité : {severity}/5
                </span>

                <input
                  type="range"
                  min={1}
                  max={5}
                  value={severity}
                  onChange={(event) =>
                    setSeverity(
                      Number(
                        event.target.value,
                      ),
                    )
                  }
                />
              </label>

              <label>
                <span>
                  Probabilité :{' '}
                  {probability}/5
                </span>

                <input
                  type="range"
                  min={1}
                  max={5}
                  value={probability}
                  onChange={(event) =>
                    setProbability(
                      Number(
                        event.target.value,
                      ),
                    )
                  }
                />
              </label>
            </div>

            <div
              className={`create-incident-risk create-incident-risk--${riskLevel.toLowerCase()}`}
            >
              <span>Niveau calculé</span>

              <strong>
                {riskScore}/25
              </strong>

              <p>
                {riskLabels[riskLevel]}
              </p>
            </div>
          </div>
        </section>

        <section className="create-incident-section">
          <header>
            <CheckCircle2 size={21} />

            <div>
              <h2>
                Actions immédiates
              </h2>

              <p>
                Mesures prises pour
                sécuriser la situation.
              </p>
            </div>
          </header>

          <label>
            <textarea
              rows={4}
              value={immediateActions}
              maxLength={5000}
              placeholder="Isolement de la zone, arrêt de l’équipement, intervention de maintenance..."
              onChange={(event) =>
                setImmediateActions(
                  event.target.value,
                )
              }
            />
          </label>
        </section>

        {errorMessage && (
          <div className="create-incident-error">
            {errorMessage}
          </div>
        )}

        <footer className="create-incident-footer">
          <button
            type="button"
            onClick={() =>
              navigate('/incidents')
            }
          >
            Annuler
          </button>

          <button
            className="create-incident-submit"
            type="submit"
            disabled={
              isSubmitting ||
              !siteId
            }
          >
            {isSubmitting ? (
              <>
                <LoaderCircle
                  className="incidents-spin"
                  size={18}
                />
                Enregistrement...
              </>
            ) : (
              <>
                <AlertTriangle
                  size={18}
                />
                Déclarer l’incident
              </>
            )}
          </button>
        </footer>
      </form>
    </main>
  )
}