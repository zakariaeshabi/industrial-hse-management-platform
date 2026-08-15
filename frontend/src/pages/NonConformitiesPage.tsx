import {
  AlertOctagon,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Filter,
  MapPin,
  Plus,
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

import { useAuth } from '../hooks/useAuth'
import { fetchNonConformities } from '../services/non-conformity.service'
import type {
  NonConformityFilters,
  NonConformityRiskLevel,
  NonConformitySeverity,
  NonConformityStatus,
} from '../types/non-conformity'

import './NonConformitiesPage.css'
import './NonConformitiesActions.css'

const initialFilters: NonConformityFilters = {
  page: 1,
  limit: 10,
  status: 'all',
  severity: 'all',
  riskLevel: 'all',
  overdue: 'all',
}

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
    dateStyle: 'medium',
  })

function formatDate(
  value: string | null,
): string {
  if (!value) {
    return 'Sans échéance'
  }

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? 'Date invalide'
    : dateFormatter.format(date)
}

export function NonConformitiesPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const canCreate =
    user?.permissions.includes(
      'non_conformities.create',
    ) ?? false

  const [filters, setFilters] =
    useState<NonConformityFilters>(
      initialFilters,
    )

  const [
    searchInput,
    setSearchInput,
  ] = useState('')

  const [result, setResult] =
    useState<
      Awaited<
        ReturnType<
          typeof fetchNonConformities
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

    fetchNonConformities(filters)
      .then((data) => {
        if (cancelled) {
          return
        }

        setResult(data)
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        console.error(
          'Chargement des non-conformités impossible :',
          error,
        )

        if (!cancelled) {
          setErrorMessage(
            'Impossible de charger les non-conformités.',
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
    changes: Partial<NonConformityFilters>,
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

    setFilters({
      ...initialFilters,
    })
  }

  const handleRefresh = () => {
    setIsLoading(true)

    setRefreshKey(
      (current) => current + 1,
    )
  }

  const handlePageChange = (
    page: number,
  ) => {
    if (page < 1) {
      return
    }

    setIsLoading(true)

    setFilters((current) => ({
      ...current,
      page,
    }))
  }

  const items =
    result?.nonConformities ?? []

  const pagination = result?.pagination

  return (
    <main className="non-conformities-page">
      <header className="non-conformities-header">
        <div>
          <p>
            Maîtrise et amélioration
            continue
          </p>

          <h1>
            Suivi des non-conformités
          </h1>

          <span>
            Centralisez les écarts,
            surveillez les échéances et
            pilotez leur traitement.
          </span>
        </div>

        <div className="non-conformities-header__actions">
          {canCreate && (
            <button
              className="primary-button"
              type="button"
              onClick={() =>
                navigate(
                  '/non-conformities/new',
                )
              }
            >
              <Plus
                size={19}
                aria-hidden="true"
              />

              Créer une non-conformité
            </button>
          )}

          <div className="non-conformities-header__icon">
            <AlertOctagon
              size={31}
              aria-hidden="true"
            />
          </div>
        </div>
      </header>

      <section className="non-conformities-toolbar">
        <div className="non-conformities-toolbar__title">
          <Filter
            size={19}
            aria-hidden="true"
          />

          <strong>Filtres</strong>
        </div>

        <form
          className="non-conformities-filters"
          onSubmit={handleSearch}
        >
          <label className="non-conformities-search">
            <Search
              size={18}
              aria-hidden="true"
            />

            <input
              value={searchInput}
              placeholder="Référence, titre, zone, exigence..."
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
                    .value as NonConformityFilters['status'],
              })
            }
          >
            <option value="all">
              Tous les statuts
            </option>

            {Object.entries(
              statusLabels,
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

          <select
            aria-label="Gravité"
            value={filters.severity}
            onChange={(event) =>
              applyFilters({
                severity:
                  event.target
                    .value as NonConformityFilters['severity'],
              })
            }
          >
            <option value="all">
              Toutes les gravités
            </option>

            {Object.entries(
              severityLabels,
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

          <select
            aria-label="Risque"
            value={filters.riskLevel}
            onChange={(event) =>
              applyFilters({
                riskLevel:
                  event.target
                    .value as NonConformityFilters['riskLevel'],
              })
            }
          >
            <option value="all">
              Tous les risques
            </option>

            {Object.entries(
              riskLabels,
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

          <select
            aria-label="Échéance"
            value={filters.overdue}
            onChange={(event) =>
              applyFilters({
                overdue:
                  event.target
                    .value as NonConformityFilters['overdue'],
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
            className="non-conformities-filter-button"
            type="submit"
            disabled={isLoading}
          >
            Rechercher
          </button>

          <button
            className="non-conformities-reset-button"
            type="button"
            disabled={isLoading}
            onClick={resetFilters}
          >
            Réinitialiser
          </button>
        </form>
      </section>

      {errorMessage && (
        <div
          className="non-conformities-error"
          role="alert"
        >
          <CircleAlert
            size={20}
            aria-hidden="true"
          />

          {errorMessage}
        </div>
      )}

      <section className="non-conformities-panel">
        <header>
          <div>
            <h2>Registre des écarts</h2>

            <p>
              {pagination?.total ?? 0}{' '}
              non-conformité
              {(pagination?.total ?? 0) >
              1
                ? 's'
                : ''}
            </p>
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={handleRefresh}
          >
            <RefreshCw
              className={
                isLoading
                  ? 'non-conformities-spin'
                  : undefined
              }
              size={18}
              aria-hidden="true"
            />

            Actualiser
          </button>
        </header>

        {isLoading ? (
          <div className="non-conformities-state">
            <RefreshCw
              className="non-conformities-spin"
              size={32}
              aria-hidden="true"
            />

            <p>Chargement...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="non-conformities-state">
            <AlertOctagon
              size={42}
              aria-hidden="true"
            />

            <h2>
              Aucune non-conformité
            </h2>

            <p>
              Aucun résultat ne correspond
              aux filtres.
            </p>
          </div>
        ) : (
          <div className="non-conformities-list">
            {items.map((item) => (
              <article
                className="non-conformity-card"
                key={item.id}
              >
                <div className="non-conformity-card__main">
                  <strong>
                    {item.reference}
                  </strong>

                  <h3>{item.title}</h3>

                  <p>{item.description}</p>

                  <div>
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
                      {
                        statusLabels[
                          item.status
                        ]
                      }
                    </span>

                    {item.isOverdue && (
                      <span className="nc-overdue">
                        En retard
                      </span>
                    )}
                  </div>
                </div>

                <div className="non-conformity-card__info">
                  <span>
                    <MapPin
                      size={17}
                      aria-hidden="true"
                    />

                    <span>
                      <b>Site / zone</b>

                      {item.site.code}

                      {item.area
                        ? ` · ${item.area}`
                        : ''}
                    </span>
                  </span>

                  <span>
                    <CalendarClock
                      size={17}
                      aria-hidden="true"
                    />

                    <span>
                      <b>Échéance</b>

                      {formatDate(
                        item.dueDate,
                      )}
                    </span>
                  </span>

                  <span>
                    <UserRound
                      size={17}
                      aria-hidden="true"
                    />

                    <span>
                      <b>Responsable</b>

                      {item.assignedTo
                        ? [
                            item
                              .assignedTo
                              .firstName,
                            item
                              .assignedTo
                              .lastName,
                          ]
                            .filter(Boolean)
                            .join(' ')
                            .trim() ||
                          'Non affecté'
                        : 'Non affecté'}
                    </span>
                  </span>
                </div>

                <div className="non-conformity-card__risk">
                  <span
                    className={`nc-risk nc-risk--${item.riskLevel.toLowerCase()}`}
                  >
                    {
                      riskLabels[
                        item.riskLevel
                      ]
                    }
                  </span>

                  <small>Risque</small>

                  {item.requirementReference && (
                    <p>
                      {
                        item.requirementReference
                      }
                    </p>
                  )}

                  <button
                    className="nc-detail-button"
                    type="button"
                    onClick={() =>
                      navigate(
                        `/non-conformities/${item.id}`,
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

        <footer className="non-conformities-pagination">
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
                handlePageChange(
                  (pagination?.page ??
                    filters.page) - 1,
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
                handlePageChange(
                  (pagination?.page ??
                    filters.page) + 1,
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