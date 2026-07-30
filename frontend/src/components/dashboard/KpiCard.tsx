import {
  ClipboardCheck,
  ClockAlert,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'

import type {
  KpiIconName,
  KpiMetric,
} from '../../types/dashboard'

interface KpiCardProps {
  metric: KpiMetric
}

const iconMap: Record<KpiIconName, LucideIcon> = {
  'clipboard-check': ClipboardCheck,
  'shield-check': ShieldCheck,
  'triangle-alert': TriangleAlert,
  'clock-alert': ClockAlert,
}

export function KpiCard({ metric }: KpiCardProps) {
  const Icon = iconMap[metric.icon]

  const TrendIcon =
    metric.trendDirection === 'up' ? TrendingUp : TrendingDown

  const isImprovement =
    metric.id === 'active-non-conformities' ||
    metric.id === 'overdue-actions'
      ? metric.trendDirection === 'down'
      : metric.trendDirection === 'up'

  const trendSign = metric.trendDirection === 'up' ? '+' : '-'

  const trendUnit =
    metric.id === 'compliance-rate' ? ' %' : ''

  return (
    <article className={`kpi-card kpi-card--${metric.tone}`}>
      <div className="kpi-card__icon" aria-hidden="true">
        <Icon size={28} strokeWidth={2} />
      </div>

      <div className="kpi-card__content">
        <p className="kpi-card__label">{metric.label}</p>

        <p className="kpi-card__value">
          {metric.value}
          {metric.unit && (
            <span className="kpi-card__unit">{metric.unit}</span>
          )}
        </p>

        <div
          className={`kpi-card__trend ${
            isImprovement
              ? 'kpi-card__trend--positive'
              : 'kpi-card__trend--negative'
          }`}
        >
          <TrendIcon size={16} strokeWidth={2.2} aria-hidden="true" />

          <span>
            {trendSign}
            {metric.trend}
            {trendUnit} {metric.comparison}
          </span>
        </div>
      </div>
    </article>
  )
}