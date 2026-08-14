import {
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  ClipboardCheck,
  Filter,
  MapPin,
  RefreshCw,
  Search,
  UserRound,
} from 'lucide-react'
import {
  useEffect,
  useState,
  type FormEvent,
} from 'react'
import { useNavigate } from 'react-router'

import { fetchCorrectiveActions } from '../services/corrective-action.service'
import type {
  CorrectiveActionFilters,
  CorrectiveActionPriority,
  CorrectiveActionStatus,
} from '../types/corrective-action'

import './CorrectiveActionsPage.css'

const initialFilters: CorrectiveActionFilters = {
  page: 1,
  limit: 10,
  status: 'all',
  priority: 'all',
  overdue: 'all',
}

const statusLabels: Record<
  CorrectiveActionStatus,
  string
> = {
  PLANNED: 'Planifiée',
  IN_PROGRESS: 'En cours',
  PENDING_VERIFICATION: 'À vérifier',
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
    dateStyle: 'medium',
  })

function formatDate(value: string): string {
  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? 'Date invalide'
    : dateFormatter.format(date)
}

export function CorrectiveActionsPage() {
  const navigate = useNavigate()

  const [filters, setFilters] =
    useState<CorrectiveActionFilters>(
      initialFilters,
    )

  const [searchInput, setSearchInput] =
    useState('')

  const [result, setResult] = useState<
    Awaited<
      ReturnType<
        typeof fetchCorrectiveActions
      >
    > | null
  >(null)

  const [isLoading, setIsLoading] =
    useState(true)

  const [
    errorMessage,
    setErrorMessage,
  ] = useState<string | null>(null)

  const [refreshKey, setRefreshKey] =
    useState(0)

  useEffect(() => {
    let cancelled = false

    fetchCorrectiveActions(filters)
      .then((data) => {
        if (cancelled) {
          return
        }

        setResult(data)
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        console.error(
          'Chargement des actions correctives impossible :',
          error,
        )

        if (!cancelled) {
          setErrorMessage(
            'Impossible de charger les actions correctives.',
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
  }, [filters, refreshKey])

  const applyFilters = (
    changes: Partial<CorrectiveActionFilters>,
  ) => {
    setIsLoading(true)

    setFilters((current) => ({
      ...current,
      ...changes,
      page: 1,
    }))
  }

  const handleSearch = (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    applyFilters({
      search:
        searchInput.trim() ||
        undefined,
    })
  }

  const resetFilters = () => {
    setSearchInput('')
    setIsLoading(true)
    setFilters({ ...initialFilters })
  }

  const refreshActions = () => {
    setIsLoading(true)

    setRefreshKey(
      (current) => current + 1,
    )
  }

  const changePage = (page: number) => {
    setIsLoading(true)

    setFilters((current) => ({
      ...current,
      page,
    }))
  }

  const actions =
    result?.correctiveActions ?? []

  const pagination = result?.pagination

  return (
    <main className="corrective-actions-page">
      <header className="corrective-actions-header">
        <div>
          <p>
            Traitement et amélioration continue
          </p>

          <h1>Actions correctives</h1>

          <span>
            Pilotez les mesures engagées,
            les responsables, les échéances
            et la progression du traitement.
          </span>
        </div>

        <div className="corrective-actions-header__icon">
          <ClipboardCheck
            size={33}
            aria-hidden="true"
          />
        </div>
      </header>

      <section className="corrective-actions-toolbar">
        <div className="corrective-actions-toolbar__title">
          <Filter
            size={20}
            aria-hidden="true"
          />

          <strong>Filtres</strong>
        </div>

        <form
          className="corrective-actions-filters"
          onSubmit={handleSearch}
        >
          <label className="corrective-actions-search">
            <Search
              size={20}
              aria-hidden="true"
            />

            <input
              value={searchInput}
              placeholder="Référence, titre ou non-conformité..."
              onChange={(event) =>
                setSearchInput(
                  event.target.value,
                )
              }
            />
          </label>

          <select
            aria-label="Statut"
            value={filters.status}
            onChange={(event) =>
              applyFilters({
                status:
                  event.target
                    .value as CorrectiveActionFilters['status'],
              })
            }
          >
            <option value="all">
              Tous les statuts
            </option>

            {Object.entries(
              statusLabels,
            ).map(([value, label]) => (
              <option
                key={value}
                value={value}
              >
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Priorité"
            value={filters.priority}
            onChange={(event) =>
              applyFilters({
                priority:
                  event.target
                    .value as CorrectiveActionFilters['priority'],
              })
            }
          >
            <option value="all">
              Toutes les priorités
            </option>

            {Object.entries(
              priorityLabels,
            ).map(([value, label]) => (
              <option
                key={value}
                value={value}
              >
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Échéance"
            value={filters.overdue}
            onChange={(event) =>
              applyFilters({
                overdue:
                  event.target
                    .value as CorrectiveActionFilters['overdue'],
              })
            }
          >
            <option value="all">
              Toutes les échéances
            </option>

            <option value="yes">
              En retard
            </option>

            <option value="no">
              À jour
            </option>
          </select>

          <button
            className="corrective-actions-filter-button"
            type="submit"
          >
            Rechercher
          </button>

          <button
            className="corrective-actions-reset-button"
            type="button"
            onClick={resetFilters}
          >
            Réinitialiser
          </button>
        </form>
      </section>

      {errorMessage && (
        <div className="corrective-actions-error">
          <CircleAlert
            size={20}
            aria-hidden="true"
          />

          {errorMessage}
        </div>
      )}

      <section className="corrective-actions-panel">
        <header className="corrective-actions-panel__header">
          <div>
            <h2>
              Plan d’actions correctives
            </h2>

            <p>
              {pagination?.total ?? 0}{' '}
              action
              {(pagination?.total ?? 0) > 1
                ? 's'
                : ''}
            </p>
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={refreshActions}
          >
            <RefreshCw
              className={
                isLoading
                  ? 'corrective-actions-spin'
                  : undefined
              }
              size={19}
              aria-hidden="true"
            />

            Actualiser
          </button>
        </header>

        {isLoading ? (
          <div className="corrective-actions-state">
            <RefreshCw
              className="corrective-actions-spin"
              size={34}
              aria-hidden="true"
            />

            <p>Chargement...</p>
          </div>
        ) : actions.length === 0 ? (
          <div className="corrective-actions-state">
            <CheckCircle2
              size={46}
              aria-hidden="true"
            />

            <h2>
              Aucune action corrective
            </h2>

            <p>
              Aucun résultat ne correspond
              aux filtres sélectionnés.
            </p>
          </div>
        ) : (
          <div className="corrective-actions-list">
            {actions.map((action) => (
              <article
                className="corrective-action-card"
                key={action.id}
              >
                <div className="corrective-action-card__main">
                  <strong>
                    {action.reference}
                  </strong>

                  <h3>{action.title}</h3>

                  <p>
                    {action.description}
                  </p>

                  <div className="corrective-action-card__badges">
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
                      {
                        statusLabels[
                          action.status
                        ]
                      }
                    </span>

                    {action.isOverdue && (
                      <span className="corrective-action-overdue">
                        En retard
                      </span>
                    )}
                  </div>
                </div>

                <div className="corrective-action-card__information">
                  <span>
                    <MapPin
                      size={18}
                      aria-hidden="true"
                    />

                    <span>
                      <b>Site</b>

                      {action.site.code}
                    </span>
                  </span>

                  <span>
                    <CalendarClock
                      size={18}
                      aria-hidden="true"
                    />

                    <span>
                      <b>Échéance</b>

                      {formatDate(
                        action.dueDate,
                      )}
                    </span>
                  </span>

                  <span>
                    <UserRound
                      size={18}
                      aria-hidden="true"
                    />

                    <span>
                      <b>Responsable</b>

                      {
                        action.responsible
                          .firstName
                      }{' '}
                      {
                        action.responsible
                          .lastName
                      }
                    </span>
                  </span>
                </div>

                <div className="corrective-action-card__progress">
                  <div className="corrective-action-card__progress-heading">
                    <span>Progression</span>

                    <strong>
                      {
                        action.progressPercent
                      }
                      %
                    </strong>
                  </div>

                  <div
                    className="corrective-action-progress"
                    role="progressbar"
                    aria-label={`Progression de ${action.reference}`}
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

                  <small>
                    Non-conformité
                  </small>

                  <strong className="corrective-action-card__non-conformity">
                    {
                      action
                        .nonConformity
                        .reference
                    }
                  </strong>

                  <button
                    className="corrective-action-card__detail-button"
                    type="button"
                    onClick={() =>
                      navigate(
                        `/corrective-actions/${action.id}`,
                      )
                    }
                  >
                    Voir la fiche
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        <footer className="corrective-actions-pagination">
          <span>
            Page {pagination?.page ?? 1}{' '}
            sur{' '}
            {Math.max(
              1,
              pagination?.totalPages ??
                0,
            )}
          </span>

          <div>
            <button
              type="button"
              disabled={
                !pagination?.hasPreviousPage ||
                isLoading
              }
              onClick={() =>
                changePage(
                  (pagination?.page ?? 1) -
                    1,
                )
              }
            >
              <ChevronLeft
                size={18}
                aria-hidden="true"
              />

              Précédente
            </button>

            <button
              type="button"
              disabled={
                !pagination?.hasNextPage ||
                isLoading
              }
              onClick={() =>
                changePage(
                  (pagination?.page ?? 1) +
                    1,
                )
              }
            >
              Suivante

              <ChevronRight
                size={18}
                aria-hidden="true"
              />
            </button>
          </div>
        </footer>
      </section>
    </main>
  )
}