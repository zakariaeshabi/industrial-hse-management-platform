import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  ClipboardCheck,
  FileCheck2,
  Gauge,
  LoaderCircle,
  MapPin,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import {
  useEffect,
  useState,
} from 'react'
import {
  Link,
  useParams,
} from 'react-router'
import { CorrectiveActionWorkflow } from '../components/corrective-actions/CorrectiveActionWorkflow'    
import { fetchCorrectiveActionDetail } from '../services/corrective-action.service'
import type {
  CorrectiveActionDetail,
  CorrectiveActionPriority,
  CorrectiveActionStatus,
} from '../types/corrective-action'

import './CorrectiveActionDetailPage.css'

const statusLabels: Record<
  CorrectiveActionStatus,
  string
> = {
  PLANNED: 'Planifiée',
  IN_PROGRESS: 'En cours',
  PENDING_VERIFICATION:
    'En attente de vérification',
  COMPLETED: 'Terminée',
  CANCELLED: 'Annulée',
}

const priorityLabels: Record<
  CorrectiveActionPriority,
  string
> = {
  LOW: 'Faible',
  MEDIUM: 'Moyenne',
  HIGH: 'Élevée',
  CRITICAL: 'Critique',
}

const dateFormatter =
  new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
  })

const dateTimeFormatter =
  new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
    timeStyle: 'short',
  })

function formatDate(
  value: string | null,
  withTime = false,
): string {
  if (!value) {
    return 'Non renseignée'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Date invalide'
  }

  return withTime
    ? dateTimeFormatter.format(date)
    : dateFormatter.format(date)
}

function getFullName(person: {
  firstName: string | null
  lastName: string | null
}): string {
  const fullName = [
    person.firstName,
    person.lastName,
  ]
    .filter(Boolean)
    .join(' ')
    .trim()

  return fullName || 'Non renseigné'
}

export function CorrectiveActionDetailPage() {
  const { correctiveActionId } =
    useParams<{
      correctiveActionId: string
    }>()

  const numericCorrectiveActionId =
    Number(correctiveActionId)

  const hasValidId =
    Number.isInteger(
      numericCorrectiveActionId,
    ) &&
    numericCorrectiveActionId > 0

  const [action, setAction] =
    useState<CorrectiveActionDetail | null>(
      null,
    )

  const [isLoading, setIsLoading] =
    useState(hasValidId)

  const [
    errorMessage,
    setErrorMessage,
  ] = useState<string | null>(
    hasValidId
      ? null
      : 'Identifiant de l’action corrective invalide.',
  )

  useEffect(() => {
    if (!hasValidId) {
      return
    }

    let cancelled = false

    fetchCorrectiveActionDetail(
      numericCorrectiveActionId,
    )
      .then((data) => {
        if (cancelled) {
          return
        }

        setAction(data)
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        console.error(
          'Chargement de l’action corrective impossible :',
          error,
        )

        if (!cancelled) {
          setErrorMessage(
            'Impossible de charger cette action corrective.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [
    hasValidId,
    numericCorrectiveActionId,
  ])

  if (isLoading) {
    return (
      <main className="corrective-action-detail-page">
        <div className="corrective-action-detail-state">
          <LoaderCircle
            className="corrective-action-detail-spin"
            size={38}
            aria-hidden="true"
          />

          <p>
            Chargement de l’action corrective...
          </p>
        </div>
        
      </main>
    )
  }

  if (errorMessage || !action) {
    return (
      <main className="corrective-action-detail-page">
        <Link
          className="corrective-action-detail-back"
          to="/corrective-actions"
        >
          <ArrowLeft
            size={19}
            aria-hidden="true"
          />

          Retour aux actions correctives
        </Link>

        <div className="corrective-action-detail-state corrective-action-detail-state--error">
          <CircleAlert
            size={42}
            aria-hidden="true"
          />

          <h1>
            Action corrective introuvable
          </h1>

          <p>
            {errorMessage ??
              'Cette action corrective est indisponible.'}
          </p>
        </div>
      </main>
    )
  }

  return (
    <main className="corrective-action-detail-page">
      <Link
        className="corrective-action-detail-back"
        to="/corrective-actions"
      >
        <ArrowLeft
          size={19}
          aria-hidden="true"
        />

        Retour aux actions correctives
      </Link>

      <header className="corrective-action-detail-header">
        <div>
          <p>{action.reference}</p>

          <h1>{action.title}</h1>

          <span>
            Créée le{' '}
            {formatDate(
              action.createdAt,
              true,
            )}
            {' · '}
            Mise à jour le{' '}
            {formatDate(
              action.updatedAt,
              true,
            )}
          </span>
        </div>

        <div className="corrective-action-detail-badges">
          <span
            className={`corrective-action-priority corrective-action-priority--${action.priority.toLowerCase()}`}
          >
            {
              priorityLabels[
                action.priority
              ]
            }
          </span>

          <span
            className={`corrective-action-status corrective-action-status--${action.status.toLowerCase()}`}
          >
            {statusLabels[action.status]}
          </span>

          {action.isOverdue && (
            <span className="corrective-action-overdue">
              En retard
            </span>
          )}
        </div>
      </header>

      <section className="corrective-action-detail-grid">
        <article className="corrective-action-detail-card corrective-action-detail-description">
          <div className="corrective-action-detail-card__title">
            <ClipboardCheck
              size={25}
              aria-hidden="true"
            />

            <h2>
              Description de l’action
            </h2>
          </div>

          <p>{action.description}</p>

          <div className="corrective-action-detail-progress-heading">
            <span>Progression</span>

            <strong>
              {action.progressPercent} %
            </strong>
          </div>

          <div
            className="corrective-action-detail-progress"
            role="progressbar"
            aria-label="Progression de l’action corrective"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={
              action.progressPercent
            }
          >
            <span
              style={{
                width: `${action.progressPercent}%`,
              }}
            />
          </div>

          {action.completionNotes && (
            <div className="corrective-action-detail-notes">
              <FileCheck2
                size={22}
                aria-hidden="true"
              />

              <div>
                <small>
                  Notes de réalisation
                </small>

                <p>
                  {action.completionNotes}
                </p>
              </div>
            </div>
          )}
        </article>

        <aside className="corrective-action-detail-card corrective-action-detail-summary">
          <h2>Synthèse</h2>

          <div>
            <MapPin
              size={20}
              aria-hidden="true"
            />

            <span>
              <small>Site</small>

              <strong>
                {action.site.code} ·{' '}
                {action.site.location ??
                  action.site.name}
              </strong>
            </span>
          </div>

          <div>
            <CalendarClock
              size={20}
              aria-hidden="true"
            />

            <span>
              <small>Échéance</small>

              <strong>
                {formatDate(
                  action.dueDate,
                )}
              </strong>
            </span>
          </div>

          <div>
            <Gauge
              size={20}
              aria-hidden="true"
            />

            <span>
              <small>Priorité</small>

              <strong>
                {
                  priorityLabels[
                    action.priority
                  ]
                }
              </strong>
            </span>
          </div>

          <div>
            <CheckCircle2
              size={20}
              aria-hidden="true"
            />

            <span>
              <small>Statut</small>

              <strong>
                {
                  statusLabels[
                    action.status
                  ]
                }
              </strong>
            </span>
          </div>
        </aside>
      </section>

      <section className="corrective-action-detail-card corrective-action-detail-non-conformity">
        <div className="corrective-action-detail-card__title">
          <ShieldCheck
            size={25}
            aria-hidden="true"
          />

          <h2>
            Non-conformité associée
          </h2>
        </div>

        <div className="corrective-action-detail-linked">
          <div>
            <small>Référence</small>

            <strong>
              {
                action.nonConformity
                  .reference
              }
            </strong>
          </div>

          <div>
            <small>Titre</small>

            <strong>
              {action.nonConformity.title}
            </strong>
          </div>

          <Link
            to={`/non-conformities/${action.nonConformity.id}`}
          >
            Voir la non-conformité
          </Link>
        </div>
      </section>

      <section className="corrective-action-detail-card corrective-action-detail-people">
        <div className="corrective-action-detail-card__title">
          <UserRound
            size={25}
            aria-hidden="true"
          />

          <h2>Responsabilités</h2>
        </div>

        <div className="corrective-action-detail-people__grid">
          <div>
            <small>
              Responsable affecté
            </small>

            <strong>
              {getFullName(
                action.responsible,
              )}
            </strong>

            <span>
              {action.responsible.email}
            </span>
          </div>

          <div>
            <small>Créée par</small>

            <strong>
              {getFullName(
                action.createdBy,
              )}
            </strong>

            <span>
              {action.createdBy.email}
            </span>
          </div>

          <div>
            <small>Vérifiée par</small>

            <strong>
              {action.verifiedBy
                ? getFullName(
                    action.verifiedBy,
                  )
                : 'Non vérifiée'}
            </strong>

            <span>
              {action.verifiedBy?.email ??
                'Validation en attente'}
            </span>
          </div>
        </div>
      </section>

            <section className="corrective-action-detail-card corrective-action-detail-dates">
        <div>
          <small>Terminée le</small>

          <strong>
            {formatDate(
              action.completedAt,
              true,
            )}
          </strong>
        </div>

        <div>
          <small>Vérifiée le</small>

          <strong>
            {formatDate(
              action.verifiedAt,
              true,
            )}
          </strong>
        </div>
      </section>

      <CorrectiveActionWorkflow
        key={`${action.id}-${action.updatedAt}`}
        action={action}
        onUpdated={setAction}
      />
    </main>
  )
}