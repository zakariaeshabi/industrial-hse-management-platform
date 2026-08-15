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
import {
  useEffect,
  useState,
} from 'react'
import {
  useNavigate,
  useParams,
} from 'react-router'

import { NonConformityClosurePanel } from '../components/non-conformities/NonConformityClosurePanel'
import { fetchNonConformityDetail } from '../services/non-conformity.service'
import type {
  NonConformityDetail,
  NonConformityRiskLevel,
  NonConformitySeverity,
  NonConformityStatus,
} from '../types/non-conformity'

import './NonConformityDetailPage.css'

const statusLabels: Record<
  NonConformityStatus,
  string
> = {
  OPEN: 'Ouverte',
  IN_PROGRESS: 'En cours',
  PENDING_VERIFICATION:
    'En vérification',
  CLOSED: 'Clôturée',
  CANCELLED: 'Annulée',
}

const severityLabels: Record<
  NonConformitySeverity,
  string
> = {
  MINOR: 'Mineure',
  MAJOR: 'Majeure',
  CRITICAL: 'Critique',
}

const riskLabels: Record<
  NonConformityRiskLevel,
  string
> = {
  LOW: 'Faible',
  MODERATE: 'Modéré',
  HIGH: 'Élevé',
  CRITICAL: 'Critique',
}

const dateFormatter =
  new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
  })

const dateTimeFormatter =
  new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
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

export function NonConformityDetailPage() {
  const navigate = useNavigate()

  const { nonConformityId } =
    useParams<{
      nonConformityId: string
    }>()

  const parsedId =
    Number(nonConformityId)

  const hasValidId =
    Number.isInteger(parsedId) &&
    parsedId > 0

  const [item, setItem] =
    useState<NonConformityDetail | null>(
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
      : 'Identifiant de non-conformité invalide.',
  )

  const [refreshKey, setRefreshKey] =
    useState(0)

  useEffect(() => {
    if (!hasValidId) {
      return
    }

    let cancelled = false

    fetchNonConformityDetail(parsedId)
      .then((data) => {
        if (cancelled) {
          return
        }

        setItem(data)
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        console.error(
          'Détail de la non-conformité indisponible :',
          error,
        )

        if (!cancelled) {
          setErrorMessage(
            'Impossible de charger cette non-conformité.',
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
    parsedId,
    refreshKey,
  ])

  const handleClosed = () => {
    setIsLoading(true)

    setRefreshKey(
      (current) => current + 1,
    )
  }

  if (isLoading) {
    return (
      <main className="nc-detail-state">
        <LoaderCircle
          className="nc-detail-spin"
          size={34}
          aria-hidden="true"
        />

        <p>Chargement de la fiche...</p>
      </main>
    )
  }

  if (!item || errorMessage) {
    return (
      <main className="nc-detail-state">
        <AlertOctagon
          size={42}
          aria-hidden="true"
        />

        <h1>Fiche indisponible</h1>

        <p>
          {errorMessage ??
            'Cette non-conformité est indisponible.'}
        </p>

        <button
          type="button"
          onClick={() =>
            navigate(
              '/non-conformities',
            )
          }
        >
          Retour au registre
        </button>
      </main>
    )
  }

  return (
    <main className="nc-detail-page">
      <button
        className="nc-detail-back"
        type="button"
        onClick={() =>
          navigate(
            '/non-conformities',
          )
        }
      >
        <ArrowLeft
          size={18}
          aria-hidden="true"
        />

        Retour aux non-conformités
      </button>

      <header className="nc-detail-header">
        <div>
          <p>{item.reference}</p>

          <h1>{item.title}</h1>

          <span>
            Créée le{' '}
            {formatDate(
              item.createdAt,
              true,
            )}
            {' · '}
            Mise à jour le{' '}
            {formatDate(
              item.updatedAt,
              true,
            )}
          </span>
        </div>

        <div className="nc-detail-badges">
          <span
            className={`nc-severity nc-severity--${item.severity.toLowerCase()}`}
          >
            {
              severityLabels[
                item.severity
              ]
            }
          </span>

          <span
            className={`nc-status nc-status--${item.status.toLowerCase()}`}
          >
            {statusLabels[item.status]}
          </span>
        </div>
      </header>

      <div className="nc-detail-grid">
        <section className="nc-detail-main">
          <header>
            <ClipboardCheck
              size={21}
              aria-hidden="true"
            />

            <h2>
              Description de l’écart
            </h2>
          </header>

          <p>{item.description}</p>

          {item.requirementReference && (
            <div className="nc-detail-requirement">
              <ShieldCheck
                size={19}
                aria-hidden="true"
              />

              <span>
                <small>
                  Exigence applicable
                </small>

                <strong>
                  {
                    item.requirementReference
                  }
                </strong>
              </span>
            </div>
          )}
        </section>

        <aside className="nc-detail-summary">
          <h2>Synthèse</h2>

          <div>
            <MapPin
              size={18}
              aria-hidden="true"
            />

            <span>
              <small>Site / zone</small>

              <strong>
                {item.site.code}
                {' · '}
                {item.area ??
                  item.site.location ??
                  item.site.name}
              </strong>
            </span>
          </div>

          <div>
            <CalendarClock
              size={18}
              aria-hidden="true"
            />

            <span>
              <small>Échéance</small>

              <strong>
                {formatDate(
                  item.dueDate,
                )}
              </strong>
            </span>
          </div>

          <div>
            <AlertOctagon
              size={18}
              aria-hidden="true"
            />

            <span>
              <small>
                Niveau de risque
              </small>

              <strong>
                {
                  riskLabels[
                    item.riskLevel
                  ]
                }
              </strong>
            </span>
          </div>
        </aside>
      </div>

      <section className="nc-detail-people">
        <header>
          <UserRound
            size={21}
            aria-hidden="true"
          />

          <h2>Responsabilités</h2>
        </header>

        <div>
          <article>
            <small>Détectée par</small>

            <strong>
              {getFullName(
                item.detectedBy,
              )}
            </strong>

            <span>
              {item.detectedBy.email}
            </span>
          </article>

          <article>
            <small>
              Responsable affecté
            </small>

            <strong>
              {item.assignedTo
                ? getFullName(
                    item.assignedTo,
                  )
                : 'Non affecté'}
            </strong>

            <span>
              {item.assignedTo?.email ??
                'Aucun responsable désigné'}
            </span>
          </article>
        </div>
      </section>

      {(item.inspection ||
        item.incident) && (
        <section className="nc-detail-link">
          <Link2
            size={21}
            aria-hidden="true"
          />

          <div>
            <h2>Origine associée</h2>

            <p>
              {item.inspection
                ? `Inspection ${
                    item.inspection
                      .reference ?? ''
                  } · ${
                    item.inspection
                      .title ?? ''
                  }`
                : `Incident ${
                    item.incident
                      ?.reference ?? ''
                  } · ${
                    item.incident
                      ?.title ?? ''
                  }`}
            </p>
          </div>
        </section>
      )}

      {(item.rootCause ||
        item.closureComment) && (
        <section className="nc-detail-closure">
          <h2>
            Informations de clôture
          </h2>

          <div>
            <article>
              <small>Cause racine</small>

              <p>
                {item.rootCause ??
                  'Non renseignée'}
              </p>
            </article>

            <article>
              <small>
                Commentaire de clôture
              </small>

              <p>
                {item.closureComment ??
                  'Non renseigné'}
              </p>
            </article>
          </div>

          {item.closedBy && (
            <footer>
              Clôturée par{' '}
              {getFullName(
                item.closedBy,
              )}
              , le{' '}
              {formatDate(
                item.closedAt,
                true,
              )}
            </footer>
          )}
        </section>
      )}

      <NonConformityClosurePanel
        nonConformityId={item.id}
        status={item.status}
        onClosed={handleClosed}
      />
    </main>
  )
}