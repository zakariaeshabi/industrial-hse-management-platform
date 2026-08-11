import {
  CalendarClock,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  Filter,
  Gauge,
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

import { useAuth } from '../hooks/useAuth'
import { fetchInspections } from '../services/inspection.service'
import type {
  InspectionFilters,
  InspectionListResult,
  InspectionStatus,
} from '../types/inspection'

import './InspectionsPage.css'

const initialFilters: InspectionFilters = {
  page: 1,
  limit: 10,
  status: 'all',
}

const statusConfig: Record<
  InspectionStatus,
  {
    label: string
    className: string
  }
> = {
  PLANNED: {
    label: 'Planifiée',
    className: 'inspection-status--planned',
  },
  IN_PROGRESS: {
    label: 'En cours',
    className: 'inspection-status--progress',
  },
  COMPLETED: {
    label: 'Terminée',
    className: 'inspection-status--completed',
  },
  CANCELLED: {
    label: 'Annulée',
    className: 'inspection-status--cancelled',
  },
}

const dateFormatter = new Intl.DateTimeFormat(
  'fr-FR',
  {
    dateStyle: 'medium',
    timeStyle: 'short',
  },
)

function formatDate(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Date invalide'
  }

  return dateFormatter.format(date)
}

export function InspectionsPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [filters, setFilters] =
    useState<InspectionFilters>({
      ...initialFilters,
    })

  const [searchInput, setSearchInput] =
    useState('')

  const [result, setResult] =
    useState<InspectionListResult | null>(null)

  const [isLoading, setIsLoading] =
    useState(true)

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null)

  const [refreshKey, setRefreshKey] =
    useState(0)

  useEffect(() => {
    let isCancelled = false

    fetchInspections(filters)
      .then((inspectionResult) => {
        if (isCancelled) return

        setResult(inspectionResult)
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        console.error(
          'Erreur de chargement des inspections :',
          error,
        )

        if (!isCancelled) {
          setErrorMessage(
            'Impossible de charger les inspections.',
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

  const canPlan =
    user?.permissions.includes(
      'inspections.plan',
    ) ?? false

  const applyFilters = (
    changes: Partial<InspectionFilters>,
  ) => {
    setIsLoading(true)
    setErrorMessage(null)

    setFilters((currentFilters) => ({
      ...currentFilters,
      ...changes,
      page: 1,
    }))
  }

  const handleSearch = (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    applyFilters({
      search: searchInput.trim() || undefined,
    })
  }

  const handleReset = () => {
    setSearchInput('')
    setIsLoading(true)
    setErrorMessage(null)
    setFilters({ ...initialFilters })
  }

  const handleRefresh = () => {
    setIsLoading(true)
    setErrorMessage(null)
    setRefreshKey((current) => current + 1)
  }

  const handlePageChange = (page: number) => {
    setIsLoading(true)
    setErrorMessage(null)

    setFilters((currentFilters) => ({
      ...currentFilters,
      page,
    }))
  }

  const inspections =
    result?.inspections ?? []

  const pagination = result?.pagination

  return (
    <main className="inspections-page">
      <header className="inspections-page__header">
        <div>
          <p className="inspections-page__eyebrow">
            Contrôle opérationnel
          </p>

          <h1>Gestion des inspections</h1>

          <p className="inspections-page__subtitle">
            Planifiez les contrôles, suivez leur
            exécution et consultez les résultats HSE.
          </p>
        </div>

        {canPlan && (
          <button
            className="primary-button"
            type="button"
            onClick={() =>
              navigate('/inspections/new')
            }
          >
            <CalendarPlus size={19} />
            Planifier une inspection
          </button>
        )}
      </header>

      <section
        className="inspections-toolbar"
        aria-label="Filtres des inspections"
      >
        <div className="inspections-toolbar__title">
          <Filter size={18} />
          <span>Filtres</span>
        </div>

        <form
          className="inspections-filters"
          onSubmit={handleSearch}
        >
          <label className="inspections-search">
            <Search size={18} />

            <input
              type="search"
              value={searchInput}
              placeholder="Référence, titre, zone, checklist..."
              onChange={(event) =>
                setSearchInput(event.target.value)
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
                    .value as InspectionFilters['status'],
              })
            }
          >
            <option value="all">
              Tous les statuts
            </option>
            <option value="PLANNED">
              Planifiées
            </option>
            <option value="IN_PROGRESS">
              En cours
            </option>
            <option value="COMPLETED">
              Terminées
            </option>
            <option value="CANCELLED">
              Annulées
            </option>
          </select>

          <button
            className="inspections-filter-button"
            type="submit"
          >
            Rechercher
          </button>

          <button
            className="inspections-icon-button"
            type="button"
            title="Réinitialiser les filtres"
            aria-label="Réinitialiser les filtres"
            onClick={handleReset}
          >
            <RefreshCw size={18} />
          </button>
        </form>
      </section>

      <section className="inspections-table-card">
        <div className="inspections-table-card__header">
          <div>
            <h2>Inspections enregistrées</h2>

            <p>
              {pagination
                ? `${pagination.total} inspection(s)`
                : 'Chargement...'}
            </p>
          </div>

          <button
            className="inspections-refresh-button"
            type="button"
            disabled={isLoading}
            onClick={handleRefresh}
          >
            <RefreshCw
              size={17}
              className={
                isLoading
                  ? 'inspections-spin'
                  : undefined
              }
            />
            Actualiser
          </button>
        </div>

        {errorMessage ? (
          <div className="inspections-message inspections-message--error">
            <ClipboardCheck size={30} />
            <strong>{errorMessage}</strong>

            <button
              type="button"
              onClick={handleRefresh}
            >
              Réessayer
            </button>
          </div>
        ) : isLoading && !result ? (
          <div className="inspections-message">
            <RefreshCw
              className="inspections-spin"
              size={30}
            />
            <span>
              Chargement des inspections...
            </span>
          </div>
        ) : inspections.length === 0 ? (
          <div className="inspections-message">
            <ClipboardCheck size={34} />
            <strong>
              Aucune inspection trouvée
            </strong>
            <span>
              Modifiez les filtres ou planifiez une
              nouvelle inspection.
            </span>
          </div>
        ) : (
          <div className="inspections-table-wrapper">
            <table className="inspections-table">
              <thead>
                <tr>
                  <th>Inspection</th>
                  <th>Planification</th>
                  <th>Site / Zone</th>
                  <th>Inspecteur</th>
                  <th>Checklist</th>
                  <th>Statut</th>
                  <th>Score</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>

              <tbody>
                {inspections.map((inspection) => {
                  const status =
                    statusConfig[
                      inspection.status
                    ]

                  return (
                    <tr key={inspection.id}>
                      <td>
                        <div className="inspection-identity">
                          <span className="inspection-identity__reference">
                            {inspection.reference}
                          </span>

                          <strong>
                            {inspection.title}
                          </strong>

                          {inspection.description && (
                            <small>
                              {inspection.description}
                            </small>
                          )}
                        </div>
                      </td>

                      <td>
                        <span className="inspection-data">
                          <CalendarClock size={16} />
                          {formatDate(
                            inspection.scheduledAt,
                          )}
                        </span>

                        {inspection.isOverdue && (
                          <span className="inspection-overdue">
                            En retard
                          </span>
                        )}
                      </td>

                      <td>
                        <div className="inspection-location">
                          <strong>
                            <MapPin size={15} />
                            {inspection.site.code}
                          </strong>

                          <small>
                            {inspection.area ??
                              inspection.site.name}
                          </small>
                        </div>
                      </td>

                      <td>
                        <span className="inspection-data">
                          <UserRound size={16} />
                          {
                            inspection.inspector
                              .firstName
                          }{' '}
                          {
                            inspection.inspector
                              .lastName
                          }
                        </span>
                      </td>

                      <td>
                        <div className="inspection-checklist">
                          <span>
                            {
                              inspection.checklist
                                .reference
                            }
                          </span>

                          <small>
                            {
                              inspection.checklist
                                .title
                            }
                          </small>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`inspection-status ${status.className}`}
                        >
                          {status.label}
                        </span>
                      </td>

                      <td>
                        <span className="inspection-score">
                          <Gauge size={16} />

                          {inspection
                            .complianceScore === null
                            ? '—'
                            : `${Math.round(
                                inspection
                                  .complianceScore,
                              )}%`}
                        </span>
                      </td>

                      <td>
                        <button
                          className="inspections-view-button"
                          type="button"
                          aria-label={`Consulter ${inspection.reference}`}
                          onClick={() =>
                            navigate(
                              `/inspections/${inspection.id}`,
                            )
                          }
                        >
                          <Eye size={18} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {pagination &&
          pagination.totalPages > 0 && (
            <footer className="inspections-pagination">
              <p>
                Page {pagination.page} sur{' '}
                {pagination.totalPages}
              </p>

              <div>
                <button
                  type="button"
                  disabled={
                    !pagination.hasPreviousPage ||
                    isLoading
                  }
                  onClick={() =>
                    handlePageChange(
                      pagination.page - 1,
                    )
                  }
                >
                  <ChevronLeft size={17} />
                  Précédente
                </button>

                <button
                  type="button"
                  disabled={
                    !pagination.hasNextPage ||
                    isLoading
                  }
                  onClick={() =>
                    handlePageChange(
                      pagination.page + 1,
                    )
                  }
                >
                  Suivante
                  <ChevronRight size={17} />
                </button>
              </div>
            </footer>
          )}
      </section>
    </main>
  )
}