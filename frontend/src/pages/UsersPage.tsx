import {
  BadgeCheck,
  BadgeX,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Filter,
  LoaderCircle,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  UserRound,
  UsersRound,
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
  fetchUsers,
  updateUserStatus,
} from '../services/user.service'
import type {
  UserFilters,
  UserListItem,
  UserRoleCode,
} from '../types/user'
import './UsersPage.css'

const initialFilters: UserFilters = {
  page: 1,
  limit: 20,
  status: 'all',
}

const roleLabels: Record<
  UserRoleCode,
  string
> = {
  ADMIN: 'Administrateur',
  HSE_MANAGER: 'Responsable HSE',
  INSPECTOR: 'Inspecteur',
  AUDITOR: 'Auditeur',
}

function getInitials(
  firstName: string,
  lastName: string,
) {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`
    .toUpperCase()
}

export function UsersPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const canView =
    user?.permissions.includes('users.view') ??
    false

  const canCreate =
    user?.permissions.includes('users.create') ??
    false

  const canManageStatus =
    user?.permissions.includes(
      'users.manage_status',
    ) ?? false

  const [filters, setFilters] =
    useState<UserFilters>(initialFilters)

  const [searchInput, setSearchInput] =
    useState('')

  const [result, setResult] = useState<
    Awaited<ReturnType<typeof fetchUsers>> | null
  >(null)

  const [isLoading, setIsLoading] =
    useState(true)

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null)

  const [refreshKey, setRefreshKey] =
    useState(0)

  const [updatingUserId, setUpdatingUserId] =
    useState<number | null>(null)

  useEffect(() => {
    let cancelled = false

    fetchUsers(filters)
      .then((data) => {
        if (cancelled) return

        setResult(data)
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        console.error(
          'Chargement des utilisateurs impossible :',
          error,
        )

        if (!cancelled) {
          setErrorMessage(
            getApiErrorMessage(
              error,
              'Impossible de charger les utilisateurs.',
            ),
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
    changes: Partial<UserFilters>,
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
        searchInput.trim() || undefined,
    })
  }

  const handleReset = () => {
    setSearchInput('')
    setIsLoading(true)
    setFilters({ ...initialFilters })
  }

  const handleRefresh = () => {
    setIsLoading(true)
    setRefreshKey((current) => current + 1)
  }

  const handlePageChange = (
    page: number,
  ) => {
    setIsLoading(true)

    setFilters((current) => ({
      ...current,
      page,
    }))
  }

  const handleStatusChange = async (
    selectedUser: UserListItem,
  ) => {
    if (
      updatingUserId !== null ||
      !canManageStatus
    ) {
      return
    }

    const nextStatus =
      !selectedUser.isActive

    if (
      selectedUser.id === user?.id &&
      !nextStatus
    ) {
      setErrorMessage(
        'Vous ne pouvez pas désactiver votre propre compte.',
      )
      return
    }

    const action = nextStatus
      ? 'réactiver'
      : 'désactiver'

    const confirmed = window.confirm(
      `Voulez-vous vraiment ${action} le compte de ${selectedUser.firstName} ${selectedUser.lastName} ?`,
    )

    if (!confirmed) return

    setUpdatingUserId(selectedUser.id)
    setErrorMessage(null)

    try {
      await updateUserStatus(
        selectedUser.id,
        nextStatus,
      )

      setIsLoading(true)
      setRefreshKey((current) => current + 1)
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          `Impossible de ${action} ce compte.`,
        ),
      )
    } finally {
      setUpdatingUserId(null)
    }
  }

  const items = result?.users ?? []
  const pagination = result?.pagination

  if (!canView) {
    return (
      <main className="users-access-denied">
        <ShieldAlert size={44} />

        <h1>Accès non autorisé</h1>

        <p>
          Vous ne disposez pas de la permission
          nécessaire pour consulter les utilisateurs.
        </p>
      </main>
    )
  }

  return (
    <main className="users-page">
      <header className="users-page__header">
        <div>
          <p className="users-page__eyebrow">
            Administration et habilitations
          </p>

          <h1>Gestion des utilisateurs</h1>

          <span>
            Gérez les comptes, les rôles et les accès
            à la plateforme HSE.
          </span>
        </div>

        <div className="users-page__header-actions">
          {canCreate && (
            <button
              className="users-page__create-button"
              type="button"
              onClick={() => navigate('/users/new')}
            >
              <Plus
                size={19}
                aria-hidden="true"
              />
              Créer un utilisateur
            </button>
          )}

          <div className="users-page__header-icon">
            <UsersRound
              size={32}
              aria-hidden="true"
            />
          </div>
        </div>
      </header>

      <section className="users-toolbar">
        <div className="users-toolbar__title">
          <Filter
            size={20}
            aria-hidden="true"
          />
          <strong>Filtres</strong>
        </div>

        <form
          className="users-filters"
          onSubmit={handleSearch}
        >
          <label className="users-search">
            <Search
              size={19}
              aria-hidden="true"
            />

            <input
              value={searchInput}
              maxLength={100}
              placeholder="Nom, e-mail, matricule, département..."
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
            />
          </label>

          <select
            aria-label="Statut du compte"
            value={filters.status}
            onChange={(event) =>
              applyFilters({
                status:
                  event.target
                    .value as UserFilters['status'],
              })
            }
          >
            <option value="all">
              Tous les statuts
            </option>

            <option value="active">
              Comptes actifs
            </option>

            <option value="inactive">
              Comptes désactivés
            </option>
          </select>

          <select
            aria-label="Rôle utilisateur"
            value={filters.role ?? 'all'}
            onChange={(event) =>
              applyFilters({
                role:
                  event.target.value === 'all'
                    ? undefined
                    : (event.target
                        .value as UserRoleCode),
              })
            }
          >
            <option value="all">
              Tous les rôles
            </option>

            {Object.entries(roleLabels).map(
              ([code, label]) => (
                <option
                  key={code}
                  value={code}
                >
                  {label}
                </option>
              ),
            )}
          </select>

          <button
            className="users-filter-button"
            type="submit"
          >
            Rechercher
          </button>

          <button
            className="users-reset-button"
            type="button"
            onClick={handleReset}
          >
            Réinitialiser
          </button>
        </form>
      </section>

      {errorMessage && (
        <div className="users-error">
          <CircleAlert
            size={20}
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      )}

      <section className="users-panel">
        <header className="users-panel__header">
          <div>
            <h2>Comptes utilisateurs</h2>

            <p>
              {pagination?.total ?? 0}{' '}
              utilisateur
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
                  ? 'users-spin'
                  : undefined
              }
              size={19}
              aria-hidden="true"
            />
            Actualiser
          </button>
        </header>

        {isLoading ? (
          <div className="users-state">
            <LoaderCircle
              className="users-spin"
              size={34}
            />
            <p>Chargement des utilisateurs...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="users-state">
            <UsersRound size={42} />

            <h2>Aucun utilisateur</h2>

            <p>
              Aucun compte ne correspond aux filtres
              sélectionnés.
            </p>
          </div>
        ) : (
          <div className="users-table-wrapper">
            <table className="users-table">
              <thead>
                <tr>
                  <th>Utilisateur</th>
                  <th>Matricule</th>
                  <th>Rôle</th>
                  <th>Site</th>
                  <th>Statut</th>
                  <th>Gestion</th>
                </tr>
              </thead>

              <tbody>
                {items.map((item) => {
                  const isOwnAccount =
                    item.id === user?.id

                  const isUpdating =
                    updatingUserId === item.id

                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="users-table__identity">
                          <div className="users-table__avatar">
                            {getInitials(
                              item.firstName,
                              item.lastName,
                            )}
                          </div>

                          <div>
                            <strong>
                              {item.firstName}{' '}
                              {item.lastName}
                            </strong>

                            <span>{item.email}</span>

                            {(item.jobTitle ||
                              item.department) && (
                              <small>
                                {[
                                  item.jobTitle,
                                  item.department,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </small>
                            )}
                          </div>
                        </div>
                      </td>

                      <td>
                        <strong>
                          {item.employeeNumber}
                        </strong>
                      </td>

                      <td>
                        <div className="users-table__role">
                          <UserRound size={17} />

                          <span>
                            {roleLabels[
                              item.role.code
                            ] ?? item.role.name}
                          </span>
                        </div>
                      </td>

                      <td>
                        <div className="users-table__site">
                          <MapPin size={17} />

                          <span>
                            <strong>
                              {item.site.code}
                            </strong>
                            <small>
                              {item.site.name}
                            </small>
                          </span>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`users-status users-status--${
                            item.isActive
                              ? 'active'
                              : 'inactive'
                          }`}
                        >
                          {item.isActive ? (
                            <BadgeCheck size={16} />
                          ) : (
                            <BadgeX size={16} />
                          )}

                          {item.isActive
                            ? 'Actif'
                            : 'Désactivé'}
                        </span>
                      </td>

                      <td>
                        {canManageStatus ? (
                          <button
                            className={`users-status-button users-status-button--${
                              item.isActive
                                ? 'disable'
                                : 'enable'
                            }`}
                            type="button"
                            disabled={
                              isUpdating ||
                              isLoading ||
                              (isOwnAccount &&
                                item.isActive)
                            }
                            title={
                              isOwnAccount &&
                              item.isActive
                                ? 'Vous ne pouvez pas désactiver votre propre compte.'
                                : undefined
                            }
                            onClick={() => {
                              void handleStatusChange(
                                item,
                              )
                            }}
                          >
                            {isUpdating ? (
                              <LoaderCircle
                                className="users-spin"
                                size={17}
                              />
                            ) : item.isActive ? (
                              <BadgeX size={17} />
                            ) : (
                              <BadgeCheck size={17} />
                            )}

                            {isUpdating
                              ? 'Traitement...'
                              : item.isActive
                                ? 'Désactiver'
                                : 'Réactiver'}
                          </button>
                        ) : (
                          <span className="users-table__readonly">
                            Lecture seule
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <footer className="users-pagination">
          <span>
            Page {pagination?.page ?? 1} sur{' '}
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
                  (pagination?.page ?? 1) - 1,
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
                  (pagination?.page ?? 1) + 1,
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