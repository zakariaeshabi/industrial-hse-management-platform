import {
  Bell,
  CalendarPlus,
  ChevronDown,
} from 'lucide-react'
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useNavigate } from 'react-router'

import { KpiCard } from '../components/dashboard/KpiCard'
import { RecentInspections } from '../components/dashboard/RecentInspections'
import { RiskMatrix } from '../components/dashboard/RiskMatrix'
import { useAuth } from '../hooks/useAuth'
import { fetchDashboardSummary } from '../services/dashboard.service'
import type {
  DashboardSummary,
  KpiMetric,
} from '../types/dashboard'

const ComplianceChart = lazy(() =>
  import('../components/dashboard/ComplianceChart').then(
    (module) => ({
      default: module.ComplianceChart,
    }),
  ),
)

const formattedDate = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}).format(new Date())

export function DashboardPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [summary, setSummary] =
    useState<DashboardSummary | null>(null)

  const [isLoading, setIsLoading] =
    useState(true)

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null)

useEffect(() => {
  let isCancelled = false

  fetchDashboardSummary()
    .then((dashboardSummary) => {
      if (isCancelled) return

      setSummary(dashboardSummary)
      setErrorMessage(null)
    })
    .catch((error: unknown) => {
      console.error(
        'Erreur de chargement du tableau de bord :',
        error,
      )

      if (isCancelled) return

      setErrorMessage(
        'Impossible de charger les indicateurs.',
      )
    })
    .finally(() => {
      if (!isCancelled) {
        setIsLoading(false)
      }
    })

  return () => {
    isCancelled = true
  }
}, [])

  const helperText = isLoading
    ? 'Synchronisation en cours...'
    : errorMessage
      ? 'Données indisponibles'
      : 'Données MySQL en temps réel'

  const kpiMetrics = useMemo<KpiMetric[]>(
    () => [
      {
        id: 'planned-inspections',
        label: 'Inspections planifiées',
        value:
          summary?.inspections.planned ?? 0,
        tone: 'teal',
        icon: 'clipboard-check',
        helperText,
      },
      {
        id: 'compliance-rate',
        label: 'Taux de conformité',
        value: Math.round(
          Number(
            summary?.inspections
              .averageComplianceScore ?? 0,
          ),
        ),
        unit: '%',
        tone: 'green',
        icon: 'shield-check',
        helperText,
      },
      {
        id: 'active-non-conformities',
        label: 'Non-conformités actives',
        value:
          summary?.nonConformities.active ?? 0,
        tone: 'amber',
        icon: 'triangle-alert',
        helperText,
      },
      {
        id: 'overdue-actions',
        label: 'Actions en retard',
        value:
          summary?.correctiveActions.overdue ?? 0,
        tone: 'red',
        icon: 'clock-alert',
        helperText,
      },
    ],
    [helperText, summary],
  )

  const displayName = user
    ? `${user.firstName} ${user.lastName}`
    : 'Utilisateur'

  const initials = user
    ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`
        .toUpperCase()
    : 'U'

  const roleName =
    user?.role.name ?? 'Utilisateur'

  const unreadNotifications =
    summary?.unreadNotifications ?? 0

  return (
    <main className="dashboard">
      <header className="dashboard__topbar">
        <div className="dashboard__heading">
          <p className="dashboard__date">
            {formattedDate}
          </p>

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
              {isLoading
                ? 'Synchronisation...'
                : errorMessage
                  ? 'API indisponible'
                  : 'KPI synchronisés'}
            </span>
          </div>
        </div>

        <div className="dashboard__actions">
          <button
            className="notification-button"
            type="button"
            aria-label={`${unreadNotifications} notification(s) non lue(s)`}
          >
            <Bell size={20} aria-hidden="true" />

            {unreadNotifications > 0 && (
              <span className="notification-button__badge">
                {unreadNotifications > 99
                  ? '99+'
                  : unreadNotifications}
              </span>
            )}
          </button>

          <button className="user-menu" type="button">
            <span className="user-menu__avatar">
              {initials}
            </span>

            <span className="user-menu__identity">
              <strong>{displayName}</strong>
              <small>{roleName}</small>
            </span>

            <ChevronDown
              size={17}
              aria-hidden="true"
            />
          </button>

          <button
            className="primary-button"
            type="button"
            onClick={() => navigate('/inspections')}
          >
            <CalendarPlus
              size={19}
              aria-hidden="true"
            />
            Planifier une inspection
          </button>
        </div>
      </header>

      <section
        className="kpi-grid"
        aria-label="Indicateurs clés HSE"
      >
        {kpiMetrics.map((metric) => (
          <KpiCard
            key={metric.id}
            metric={metric}
          />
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