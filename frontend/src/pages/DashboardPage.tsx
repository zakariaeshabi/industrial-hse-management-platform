
import {
  Bell,
  CalendarPlus,
  ChevronDown,
} from 'lucide-react'
import { lazy, Suspense } from 'react'
import { KpiCard } from '../components/dashboard/KpiCard'
import { RecentInspections } from '../components/dashboard/RecentInspections'
import { RiskMatrix } from '../components/dashboard/RiskMatrix'
import { kpiMetrics } from '../data/dashboardData'

const ComplianceChart = lazy(() =>
  import('../components/dashboard/ComplianceChart').then((module) => ({
    default: module.ComplianceChart,
  })),
)

const formattedDate = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}).format(new Date())

export function DashboardPage() {
  return (
    <main className="dashboard">
      <header className="dashboard__topbar">
        <div className="dashboard__heading">
          <p className="dashboard__date">{formattedDate}</p>

          <div className="dashboard__title-row">
            <div>
              <h1>HSE Command Center</h1>

              <p className="dashboard__subtitle">
                JFC 2
                <span aria-hidden="true">•</span>
                Jorf Lasfar
              </p>
            </div>

            <span className="demo-badge">
              Mode démonstration
            </span>
          </div>
        </div>

        <div className="dashboard__actions">
          <button
            className="notification-button"
            type="button"
            aria-label="Consulter les notifications"
          >
            <Bell size={20} aria-hidden="true" />
            <span className="notification-button__badge">3</span>
          </button>

          <button className="user-menu" type="button">
            <span className="user-menu__avatar">ZS</span>

            <span className="user-menu__identity">
              <strong>Zakariae Shabi</strong>
              <small>Administrateur</small>
            </span>

            <ChevronDown size={17} aria-hidden="true" />
          </button>

          <button className="primary-button" type="button">
            <CalendarPlus size={19} aria-hidden="true" />
            Planifier une inspection
          </button>
        </div>
      </header>

      <section
        className="kpi-grid"
        aria-label="Indicateurs clés HSE"
      >
        {kpiMetrics.map((metric) => (
          <KpiCard key={metric.id} metric={metric} />
        ))}
      </section>

      <section
        className="dashboard__analytics"
        aria-label="Analyse de la performance HSE"
      >
        <Suspense
  fallback={
    <div className="chart-loading">
      Chargement du graphique...
    </div>
  }
>
  <ComplianceChart />
</Suspense>
        <RiskMatrix />
      </section>

      <RecentInspections />
    </main>
  )
}