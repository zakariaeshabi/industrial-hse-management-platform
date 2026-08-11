import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Eye,
  FileQuestion,
  Filter,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react'
import {
  useEffect,
  useState,
  type FormEvent,
} from 'react'
import { useNavigate } from 'react-router'

import { useAuth } from '../hooks/useAuth'
import {
  fetchChecklistCategories,
  fetchChecklists,
} from '../services/checklist.service'
import type {
  ChecklistCategory,
  ChecklistFilters,
  ChecklistListResult,
  ChecklistStatus,
} from '../types/checklist'

import './ChecklistsPage.css'

const initialFilters: ChecklistFilters = {
  page: 1,
  limit: 10,
  status: 'all',
}

const statusConfig: Record<
  ChecklistStatus,
  {
    label: string
    className: string
  }
> = {
  DRAFT: {
    label: 'Brouillon',
    className: 'checklist-status--draft',
  },
  PUBLISHED: {
    label: 'Publiée',
    className: 'checklist-status--published',
  },
  ARCHIVED: {
    label: 'Archivée',
    className: 'checklist-status--archived',
  },
}

const dateFormatter = new Intl.DateTimeFormat(
  'fr-FR',
  {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  },
)

function formatDate(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return '—'
  }

  return dateFormatter.format(date)
}

export function ChecklistsPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [filters, setFilters] =
    useState<ChecklistFilters>({
      ...initialFilters,
    })

  const [searchInput, setSearchInput] =
    useState('')

  const [categories, setCategories] =
    useState<ChecklistCategory[]>([])

  const [result, setResult] =
    useState<ChecklistListResult | null>(null)

  const [isLoading, setIsLoading] =
    useState(true)

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null)

  const [refreshKey, setRefreshKey] =
    useState(0)

  useEffect(() => {
    let isCancelled = false

    fetchChecklistCategories()
      .then((categoryList) => {
        if (!isCancelled) {
          setCategories(categoryList)
        }
      })
      .catch((error: unknown) => {
        console.error(
          'Erreur de chargement des catégories :',
          error,
        )
      })

    return () => {
      isCancelled = true
    }
  }, [])

  useEffect(() => {
    let isCancelled = false

    fetchChecklists(filters)
      .then((checklistResult) => {
        if (isCancelled) return

        setResult(checklistResult)
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        console.error(
          'Erreur de chargement des checklists :',
          error,
        )

        if (!isCancelled) {
          setErrorMessage(
            'Impossible de charger les checklists.',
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

  const canCreate =
    user?.permissions.includes(
      'checklists.create',
    ) ?? false

  const applyFilters = (
    changes: Partial<ChecklistFilters>,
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
    setRefreshKey((currentKey) => currentKey + 1)
  }

  const handlePageChange = (page: number) => {
    setIsLoading(true)
    setErrorMessage(null)

    setFilters((currentFilters) => ({
      ...currentFilters,
      page,
    }))
  }

  const checklists = result?.checklists ?? []
  const pagination = result?.pagination

  return (
    <main className="checklists-page">
      <header className="checklists-page__header">
        <div>
          <p className="checklists-page__eyebrow">
            Référentiel HSE
          </p>

          <h1>Gestion des checklists</h1>

          <p className="checklists-page__subtitle">
            Créez, publiez et gérez les référentiels
            utilisés pendant les inspections.
          </p>
        </div>

        {canCreate && (
          <button
            className="primary-button"
            type="button"
            onClick={() =>
              navigate('/checklists/new')
            }
          >
            <Plus size={19} aria-hidden="true" />
            Nouvelle checklist
          </button>
        )}
      </header>

      <section
        className="checklists-toolbar"
        aria-label="Filtres des checklists"
      >
        <div className="checklists-toolbar__title">
          <Filter size={18} aria-hidden="true" />
          <span>Filtres</span>
        </div>

        <form
          className="checklists-filters"
          onSubmit={handleSearch}
        >
          <label className="checklists-search">
            <Search size={18} aria-hidden="true" />

            <input
              type="search"
              value={searchInput}
              placeholder="Référence, titre ou description..."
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
                    .value as ChecklistFilters['status'],
              })
            }
          >
            <option value="all">
              Tous les statuts
            </option>
            <option value="DRAFT">
              Brouillons
            </option>
            <option value="PUBLISHED">
              Publiées
            </option>
            <option value="ARCHIVED">
              Archivées
            </option>
          </select>

          <select
            value={filters.category ?? ''}
            aria-label="Filtrer par catégorie"
            onChange={(event) =>
              applyFilters({
                category:
                  event.target.value || undefined,
              })
            }
          >
            <option value="">
              Toutes les catégories
            </option>

            {categories.map((category) => (
              <option
                key={category.id}
                value={category.code}
              >
                {category.name}
              </option>
            ))}
          </select>

          <button
            className="checklists-filter-button"
            type="submit"
          >
            Rechercher
          </button>

          <button
            className="checklists-icon-button"
            type="button"
            title="Réinitialiser les filtres"
            aria-label="Réinitialiser les filtres"
            onClick={handleReset}
          >
            <RefreshCw size={18} />
          </button>
        </form>
      </section>

      <section className="checklists-table-card">
        <div className="checklists-table-card__header">
          <div>
            <h2>Référentiels disponibles</h2>

            <p>
              {pagination
                ? `${pagination.total} checklist(s)`
                : 'Chargement...'}
            </p>
          </div>

          <button
            className="checklists-refresh-button"
            type="button"
            disabled={isLoading}
            onClick={handleRefresh}
          >
            <RefreshCw
              size={17}
              className={
                isLoading
                  ? 'checklists-spin'
                  : undefined
              }
            />
            Actualiser
          </button>
        </div>

        {errorMessage ? (
          <div className="checklists-message checklists-message--error">
            <ClipboardList size={28} />
            <strong>{errorMessage}</strong>

            <button
              type="button"
              onClick={handleRefresh}
            >
              Réessayer
            </button>
          </div>
        ) : isLoading && !result ? (
          <div className="checklists-message">
            <RefreshCw
              className="checklists-spin"
              size={28}
            />
            <span>Chargement des checklists...</span>
          </div>
        ) : checklists.length === 0 ? (
          <div className="checklists-message">
            <ClipboardList size={32} />
            <strong>Aucune checklist trouvée</strong>
            <span>
              Modifiez les filtres ou créez une nouvelle
              checklist.
            </span>
          </div>
        ) : (
          <div className="checklists-table-wrapper">
            <table className="checklists-table">
              <thead>
                <tr>
                  <th>Checklist</th>
                  <th>Catégorie</th>
                  <th>Questions</th>
                  <th>Durée</th>
                  <th>Version</th>
                  <th>Statut</th>
                  <th>Mise à jour</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>

              <tbody>
                {checklists.map((checklist) => {
                  const status =
                    statusConfig[checklist.status]

                  return (
                    <tr key={checklist.id}>
                      <td>
                        <div className="checklist-identity">
                          <span className="checklist-identity__reference">
                            {checklist.reference}
                          </span>

                          <strong>
                            {checklist.title}
                          </strong>

                          {checklist.description && (
                            <small>
                              {checklist.description}
                            </small>
                          )}
                        </div>
                      </td>

                      <td>
                        <span className="checklist-category">
                          {checklist.category.name}
                        </span>
                      </td>

                      <td>
                        <span className="checklist-data">
                          <FileQuestion size={16} />
                          {checklist.questionCount}
                        </span>
                      </td>

                      <td>
                        <span className="checklist-data">
                          <Clock3 size={16} />

                          {checklist
                            .estimatedDurationMinutes
                            ? `${checklist.estimatedDurationMinutes} min`
                            : '—'}
                        </span>
                      </td>

                      <td>
                        v{checklist.versionNumber}
                      </td>

                      <td>
                        <span
                          className={`checklist-status ${status.className}`}
                        >
                          {status.label}
                        </span>
                      </td>

                      <td>
                        {formatDate(
                          checklist.updatedAt,
                        )}
                      </td>

                      <td>
                        <button
                          className="checklists-view-button"
                          type="button"
                          aria-label={`Consulter ${checklist.reference}`}
                          onClick={() =>
                            navigate(
                              `/checklists/${checklist.id}`,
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
            <footer className="checklists-pagination">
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