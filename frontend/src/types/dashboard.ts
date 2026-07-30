export type KpiTone = 'teal' | 'green' | 'amber' | 'red'

export type TrendDirection = 'up' | 'down'

export type KpiIconName =
  | 'clipboard-check'
  | 'shield-check'
  | 'triangle-alert'
  | 'clock-alert'

export interface KpiMetric {
  id: string
  label: string
  value: number
  unit?: string
  trend: number
  trendDirection: TrendDirection
  comparison: string
  tone: KpiTone
  icon: KpiIconName
}

export interface CompliancePoint {
  month: string
  rate: number
}

export type RiskLevel = 'low' | 'moderate' | 'high' | 'critical'

export interface RiskCell {
  probability: number
  severity: number
  count: number
  level: RiskLevel
}

export type InspectionStatus = 'Terminée' | 'En cours' | 'Planifiée'

export interface Inspection {
  id: string
  title: string
  zone: string
  responsible: string
  date: string
  status: InspectionStatus
  score: number | null
}