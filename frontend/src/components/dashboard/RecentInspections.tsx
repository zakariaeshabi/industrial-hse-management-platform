import {
  ChevronRight,
  CircleAlert,
  LoaderCircle,
  SlidersHorizontal,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'

import { fetchInspections } from '../../services/inspection.service'
import type {
  InspectionFilters,
  InspectionStatus,
} from '../../types/inspection'

const dashboardFilters: InspectionFilters = {
  page: 1,
  limit: 4,
  status: 'all',
}

const statusLabels: Record<InspectionStatus, string> = {
  PLANNED: 'Planifiée',
  IN_PROGRESS: 'En cours',
  COMPLETED: 'Terminée',
  CANCELLED: 'Annulée',
}

const statusClasses: Record<InspectionStatus, string> = {
  PLANNED: 'status-badge--planned',
  IN_PROGRESS: 'status-badge--progress',
  COMPLETED: 'status-badge--completed',
  CANCELLED: 'status-badge--cancelled',
}

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

function formatDate(value: string) {
  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? 'Date invalide'
    : dateFormatter.format(date)
}

function getScoreClass(score: number) {
  if (score >= 90) {
    return 'inspection-score--excellent'
  }

  if (score >= 75) {
    return 'inspection-score--warning'
  }

  return 'inspection-score--critical'
}

export function RecentInspections() {
  const navigate = useNavigate()

  const [result, setResult] = useState<
    Awaited<ReturnType<typeof fetchInspections>> | null
  >(null)

  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(
    null,
  )
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    fetchInspections(dashboardFilters)
      .then((data) => {
        if (cancelled) {
          return
        }

        setResult(data)
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        console.error(
          'Chargement des inspections récentes impossible :',
          error,
        )

        if (!cancelled) {
          setErrorMessage(
            'Impossible de charger les inspections récentes.',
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
  }, [refreshKey])

  const handleRetry = () => {
    setIsLoading(true)
    setErrorMessage(null)
    setRefreshKey((current) => current + 1)
  }

  const inspections = result?.inspections ?? []

  return (
    <section
      className="dashboard-card recent-inspections"
      aria-labelledby="recent-inspections-title"
    >
      <div className="dashboard-card__header">
        <div>
          <p className="dashboard-card__eyebrow">
            Activité récente
          </p>

          <h2 id="recent-inspections-title">
            Inspections récentes
          </h2>
        </div>

        <button
          className="secondary-button"
          type="button"
          aria-label="Afficher et filtrer les inspections"
          onClick={() => navigate('/inspections')}
        >
          <SlidersHorizontal
            size={17}
            aria-hidden="true"
          />
          Filtrer
        </button>
      </div>

      <div className="inspection-table-wrapper">
        <table className="inspection-table">
          <thead>
            <tr>
              <th scope="col">Inspection</th>
              <th scope="col">Zone</th>
              <th scope="col">Responsable</th>
              <th scope="col">Date</th>
              <th scope="col">Statut</th>
              <th scope="col">Conformité</th>
              <th scope="col">
                <span className="sr-only">
                  Consulter
                </span>
              </th>
            </tr>
          </thead>

          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7}>
                  <div className="inspection-table-state">
                    <LoaderCircle
                      className="dashboard-table-spin"
                      size={25}
                      aria-hidden="true"
                    />
                    <span>
                      Chargement des inspections...
                    </span>
                  </div>
                </td>
              </tr>
            ) : errorMessage ? (
              <tr>
                <td colSpan={7}>
                  <div className="inspection-table-state inspection-table-state--error">
                    <CircleAlert
                      size={23}
                      aria-hidden="true"
                    />

                    <span>{errorMessage}</span>

                    <button
                      className="secondary-button"
                      type="button"
                      onClick={handleRetry}
                    >
                      Réessayer
                    </button>
                  </div>
                </td>
              </tr>
            ) : inspections.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <div className="inspection-table-state">
                    <span>
                      Aucune inspection enregistrée.
                    </span>

                    <button
                      className="primary-button"
                      type="button"
                      onClick={() =>
                        navigate('/inspections/new')
                      }
                    >
                      Planifier une inspection
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              inspections.map((inspection) => (
                <tr key={inspection.id}>
                  <td>
                    <button
                      className="inspection-name inspection-name--button"
                      type="button"
                      onClick={() =>
                        navigate(
                          `/inspections/${inspection.id}`,
                        )
                      }
                    >
                      <strong>{inspection.title}</strong>
                      <span>{inspection.reference}</span>
                    </button>
                  </td>

                  <td>
                    {inspection.area ??
                      inspection.site.name}
                  </td>

                  <td>
                    {inspection.inspector.firstName}{' '}
                    {inspection.inspector.lastName}
                  </td>

                  <td>
                    {formatDate(inspection.scheduledAt)}
                  </td>

                  <td>
                    <span
                      className={`status-badge ${
                        statusClasses[inspection.status]
                      }`}
                    >
                      {statusLabels[inspection.status]}
                    </span>
                  </td>

                  <td>
                    {inspection.complianceScore !== null ? (
                      <strong
                        className={`inspection-score ${getScoreClass(
                          inspection.complianceScore,
                        )}`}
                      >
                        {inspection.complianceScore} %
                      </strong>
                    ) : (
                      <span className="inspection-score--empty">
                        —
                      </span>
                    )}
                  </td>

                  <td>
                    <button
                      className="table-action"
                      type="button"
                      aria-label={`Consulter ${inspection.title}`}
                      onClick={() =>
                        navigate(
                          `/inspections/${inspection.id}`,
                        )
                      }
                    >
                      <ChevronRight
                        size={19}
                        aria-hidden="true"
                      />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}