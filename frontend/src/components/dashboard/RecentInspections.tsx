import { ChevronRight, SlidersHorizontal } from 'lucide-react'

import { recentInspections } from '../../data/dashboardData'
import type { InspectionStatus } from '../../types/dashboard'

const statusClasses: Record<InspectionStatus, string> = {
  Terminée: 'status-badge--completed',
  'En cours': 'status-badge--progress',
  Planifiée: 'status-badge--planned',
}

const getScoreClass = (score: number) => {
  if (score >= 90) return 'inspection-score--excellent'
  if (score >= 75) return 'inspection-score--warning'

  return 'inspection-score--critical'
}

export function RecentInspections() {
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
          aria-label="Filtrer les inspections"
        >
          <SlidersHorizontal size={17} aria-hidden="true" />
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
                <span className="sr-only">Consulter</span>
              </th>
            </tr>
          </thead>

          <tbody>
            {recentInspections.map((inspection) => (
              <tr key={inspection.id}>
                <td>
                  <div className="inspection-name">
                    <strong>{inspection.title}</strong>
                    <span>{inspection.id}</span>
                  </div>
                </td>

                <td>{inspection.zone}</td>

                <td>{inspection.responsible}</td>

                <td>{inspection.date}</td>

                <td>
                  <span
                    className={`status-badge ${
                      statusClasses[inspection.status]
                    }`}
                  >
                    {inspection.status}
                  </span>
                </td>

                <td>
                  {inspection.score !== null ? (
                    <strong
                      className={`inspection-score ${getScoreClass(
                        inspection.score,
                      )}`}
                    >
                      {inspection.score} %
                    </strong>
                  ) : (
                    <span className="inspection-score--empty">—</span>
                  )}
                </td>

                <td>
                  <button
                    className="table-action"
                    type="button"
                    aria-label={`Consulter ${inspection.title}`}
                  >
                    <ChevronRight size={19} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}