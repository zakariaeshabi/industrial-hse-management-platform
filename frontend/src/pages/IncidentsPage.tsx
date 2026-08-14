import {
  AlertTriangle,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Filter,
  MapPin,
  Plus,
  RefreshCw,
  Search,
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
import { fetchIncidents } from '../services/incident.service'
import type {
  IncidentFilters,
  IncidentRiskLevel,
  IncidentStatus,
  IncidentType,
} from '../types/incident'

import './IncidentsPage.css'

const initialFilters: IncidentFilters = {
  page: 1,
  limit: 10,
  status: 'all',
  incidentType: 'all',
  riskLevel: 'all',
}

const incidentTypeLabels: Record<
  IncidentType,
  string
> = {
  ACCIDENT: 'Accident',
  NEAR_MISS: 'Presque-accident',
  HAZARD: 'Danger',
  ENVIRONMENTAL: 'Environnemental',
  OTHER: 'Autre',
}

const statusConfig: Record<
  IncidentStatus,
  {
    label: string
    className: string
  }
> = {
  REPORTED: {
    label: 'Déclaré',
    className:
      'incident-status--reported',
  },
  UNDER_INVESTIGATION: {
    label: 'En investigation',
    className:
      'incident-status--investigation',
  },
  ACTION_REQUIRED: {
    label: 'Action requise',
    className:
      'incident-status--action',
  },
  RESOLVED: {
    label: 'Résolu',
    className:
      'incident-status--resolved',
  },
  CLOSED: {
    label: 'Clôturé',
    className:
      'incident-status--closed',
  },
}

const riskConfig: Record<
  IncidentRiskLevel,
  {
    label: string
    className: string
  }
> = {
  LOW: {
    label: 'Faible',
    className: 'incident-risk--low',
  },
  MODERATE: {
    label: 'Modéré',
    className: 'incident-risk--moderate',
  },
  HIGH: {
    label: 'Élevé',
    className: 'incident-risk--high',
  },
  CRITICAL: {
    label: 'Critique',
    className: 'incident-risk--critical',
  },
}

const dateFormatter =
  new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

function formatDate(
  value: string,
): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Date invalide'
  }

  return dateFormatter.format(date)
}

export function IncidentsPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const canCreate =
    user?.permissions.includes(
      'incidents.create',
    ) ?? false

  const [filters, setFilters] =
    useState<IncidentFilters>({
      ...initialFilters,
    })

  const [searchInput, setSearchInput] =
    useState('')

  const [incidents, setIncidents] =
    useState<
      Awaited<
        ReturnType<
          typeof fetchIncidents
        >
      >['incidents']
    >([])

  const [pagination, setPagination] =
    useState<
      Awaited<
        ReturnType<
          typeof fetchIncidents
        >
      >['pagination'] | null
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
    let isCancelled = false

    fetchIncidents(filters)
      .then((result) => {
        if (isCancelled) {
          return
        }

        setIncidents(result.incidents)
        setPagination(
          result.pagination,
        )
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        console.error(
          'Erreur de chargement des incidents :',
          error,
        )

        if (!isCancelled) {
          setErrorMessage(
            'Impossible de charger les incidents.',
          )
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      isCancelled = true
    }
  }, [filters, refreshKey])

  const applyFilters = (
    changes: Partial<IncidentFilters>,
  ) => {
    setIsLoading(true)
    setErrorMessage(null)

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

  const handleReset = () => {
    setSearchInput('')
    setIsLoading(true)
    setErrorMessage(null)

    setFilters({
      ...initialFilters,
    })
  }

  const handleRefresh = () => {
    setIsLoading(true)
    setErrorMessage(null)

    setRefreshKey(
      (current) => current + 1,
    )
  }

  const handlePageChange = (
    page: number,
  ) => {
    setIsLoading(true)
    setErrorMessage(null)

    setFilters((current) => ({
      ...current,
      page,
    }))
  }

  return (
    <main className="incidents-page">
      <header className="incidents-page__header">
        <div>
          <p className="incidents-page__eyebrow">
            Prévention et sécurité
          </p>

          <h1>
            Gestion des incidents
          </h1>

          <p className="incidents-page__subtitle">
            Consultez les accidents,
            presque-accidents, dangers et
            événements environnementaux
            déclarés sur le site.
          </p>
        </div>

        <div className="incidents-page__header-actions">
          {canCreate && (
            <button
              className="primary-button"
              type="button"
              onClick={() =>
                navigate('/incidents/new')
              }
            >
              <Plus size={19} />
              Déclarer un incident
            </button>
          )}

          <div className="incidents-page__header-icon">
            <AlertTriangle size={31} />
          </div>
        </div>
      </header>

      <section
        className="incidents-toolbar"
        aria-label="Filtres des incidents"
      >
        <div className="incidents-toolbar__heading">
          <Filter size={18} />
          <strong>Filtres</strong>
        </div>

        <form
          className="incidents-filters"
          onSubmit={handleSearch}
        >
          <label className="incidents-search">
            <Search size={18} />

            <input
              type="search"
              value={searchInput}
              placeholder="Référence, titre, zone, déclarant..."
              onChange={(event) =>
                setSearchInput(
                  event.target.value,
                )
              }
            />
          </label>

          <select
            value={filters.status}
            aria-label="Filtrer par statut"
            onChange={(event) =>
              applyFilters({
                status:
                  event.target
                    .value as IncidentFilters['status'],
              })
            }
          >
            <option value="all">
              Tous les statuts
            </option>

            {Object.entries(
              statusConfig,
            ).map(
              ([value, configuration]) => (
                <option
                  key={value}
                  value={value}
                >
                  {configuration.label}
                </option>
              ),
            )}
          </select>

          <select
            value={
              filters.incidentType
            }
            aria-label="Filtrer par type"
            onChange={(event) =>
              applyFilters({
                incidentType:
                  event.target
                    .value as IncidentFilters['incidentType'],
              })
            }
          >
            <option value="all">
              Tous les types
            </option>

            {Object.entries(
              incidentTypeLabels,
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
            value={filters.riskLevel}
            aria-label="Filtrer par risque"
            onChange={(event) =>
              applyFilters({
                riskLevel:
                  event.target
                    .value as IncidentFilters['riskLevel'],
              })
            }
          >

            
            <option value="all">
              Tous les risques
            </option>

            {Object.entries(
              riskConfig,
            ).map(
              ([value, configuration]) => (
                <option
                  key={value}
                  value={value}
                >
                  {configuration.label}
                </option>
              ),
            )}
          </select>

          <button
            className="incidents-filter-button"
            type="submit"
          >
            Rechercher
          </button>

          <button
            className="incidents-reset-button"
            type="button"
            onClick={handleReset}
          >
            Réinitialiser
          </button>
        </form>
      </section>

      {errorMessage && (
        <div className="incidents-error">
          <CircleAlert size={20} />
          {errorMessage}
        </div>
      )}

      <section className="incidents-panel">
        <header className="incidents-panel__header">
          <div>
            <h2>Registre des incidents</h2>

            <p>
              {pagination?.total ?? 0}{' '}
              incident
              {(pagination?.total ?? 0) > 1
                ? 's'
                : ''}{' '}
              trouvé
              {(pagination?.total ?? 0) > 1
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
                  ? 'incidents-spin'
                  : undefined
              }
              size={18}
            />
            Actualiser
          </button>
        </header>

        {isLoading ? (
          <div className="incidents-state">
            <RefreshCw
              className="incidents-spin"
              size={31}
            />

            <p>
              Chargement des incidents...
            </p>
          </div>
        ) : incidents.length === 0 ? (
          <div className="incidents-state">
            <ShieldAlert size={43} />

            <h2>
              Aucun incident trouvé
            </h2>

            <p>
              Aucun incident ne correspond
              aux filtres sélectionnés.
            </p>
          </div>
        ) : (
          <div className="incidents-list">
            {incidents.map(
              (incident) => {
                const status =
                  statusConfig[
                    incident.status
                  ]

                const risk =
                  riskConfig[
                    incident.riskLevel
                  ]

                return (
                  <article
                    className="incident-card"
                    key={incident.id}
                  >
                    <div className="incident-card__main">
                      <div className="incident-card__reference">
                        <AlertTriangle
                          size={18}
                        />

                        <span>
                          {
                            incident.reference
                          }
                        </span>
                      </div>

                      <h3>
                        {incident.title}
                      </h3>

                      <p>
                        {
                          incident.description
                        }
                      </p>

                      <span className="incident-card__type">
                        {
                          incidentTypeLabels[
                            incident
                              .incidentType
                          ]
                        }
                      </span>
                    </div>

                    <div className="incident-card__information">
                      <div>
                        <CalendarClock
                          size={18}
                        />

                        <span>
                          <strong>
                            Date
                          </strong>

                          {formatDate(
                            incident.occurredAt,
                          )}
                        </span>
                      </div>

                      <div>
                        <MapPin size={18} />

                        <span>
                          <strong>
                            Site / zone
                          </strong>

                          {
                            incident.site
                              .code
                          }

                          {incident.area
                            ? ` · ${incident.area}`
                            : ''}
                        </span>
                      </div>

                      <div>
                        <UserRound
                          size={18}
                        />

                        <span>
                          <strong>
                            Affectation
                          </strong>

                          {incident.assignedTo
                            ? `${incident.assignedTo.firstName} ${incident.assignedTo.lastName}`
                            : 'Non affecté'}
                        </span>
                      </div>
                    </div>

                    <div className="incident-card__risk">
                      <span
                        className={`incident-risk ${risk.className}`}
                      >
                        {risk.label}
                      </span>

                      <strong>
                        {incident.riskScore}
                        /25
                      </strong>

                      <small>
                        Sévérité{' '}
                        {incident.severity}/5
                        · Probabilité{' '}
                        {
                          incident.probability
                        }
                        /5
                      </small>
                    </div>

                    <div className="incident-card__status">
                      <span
                        className={`incident-status ${status.className}`}
                      >
                        {status.label}
                      </span>

                      <small>
                        Déclaré par
                      </small>

                      <strong>
                        {
                          incident.reportedBy
                            .firstName
                        }{' '}
                        {
                          incident.reportedBy
                            .lastName
                        }
                      </strong>
                    </div>
                  </article>
                )
              },
            )}
          </div>
        )}

        <footer className="incidents-pagination">
          <span>
            Page {pagination?.page ?? 1}{' '}
            sur{' '}
            {Math.max(
              1,
              pagination?.totalPages ?? 0,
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
                  filters.page - 1,
                )
              }
            >
              <ChevronLeft size={18} />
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
                  filters.page + 1,
                )
              }
            >
              Suivante
              <ChevronRight size={18} />
            </button>
          </div>
        </footer>
      </section>
    </main>
  )
}