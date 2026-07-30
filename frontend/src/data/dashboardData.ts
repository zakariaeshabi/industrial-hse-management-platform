import type {
  CompliancePoint,
  Inspection,
  KpiMetric,
  RiskCell,
  RiskLevel,
} from '../types/dashboard'

export const kpiMetrics: KpiMetric[] = [
  {
    id: 'planned-inspections',
    label: 'Inspections planifiées',
    value: 24,
    trend: 2,
    trendDirection: 'up',
    comparison: 'vs mois dernier',
    tone: 'teal',
    icon: 'clipboard-check',
  },
  {
    id: 'compliance-rate',
    label: 'Taux de conformité',
    value: 92,
    unit: '%',
    trend: 4,
    trendDirection: 'up',
    comparison: 'vs mois dernier',
    tone: 'green',
    icon: 'shield-check',
  },
  {
    id: 'active-non-conformities',
    label: 'Non-conformités actives',
    value: 8,
    trend: 1,
    trendDirection: 'down',
    comparison: 'vs mois dernier',
    tone: 'amber',
    icon: 'triangle-alert',
  },
  {
    id: 'overdue-actions',
    label: 'Actions en retard',
    value: 3,
    trend: 1,
    trendDirection: 'up',
    comparison: 'vs mois dernier',
    tone: 'red',
    icon: 'clock-alert',
  },
]

export const complianceData: CompliancePoint[] = [
  { month: 'Jan', rate: 82 },
  { month: 'Fév', rate: 84 },
  { month: 'Mar', rate: 86 },
  { month: 'Avr', rate: 88 },
  { month: 'Mai', rate: 90 },
  { month: 'Juin', rate: 91 },
  { month: 'Juil', rate: 92 },
]

const riskCounts = [
  [2, 4, 6, 8, 6],
  [1, 3, 5, 7, 4],
  [0, 2, 3, 4, 2],
  [0, 1, 1, 2, 1],
  [0, 0, 1, 1, 0],
]

const getRiskLevel = (
  probability: number,
  severity: number,
): RiskLevel => {
  const score = probability * severity

  if (score <= 4) return 'low'
  if (score <= 9) return 'moderate'
  if (score <= 16) return 'high'

  return 'critical'
}

export const riskCells: RiskCell[] = riskCounts.flatMap(
  (row, rowIndex) => {
    const probability = 5 - rowIndex

    return row.map((count, columnIndex) => {
      const severity = columnIndex + 1

      return {
        probability,
        severity,
        count,
        level: getRiskLevel(probability, severity),
      }
    })
  },
)

export const recentInspections: Inspection[] = [
  {
    id: 'INSP-2026-0048',
    title: 'Inspection sécurité - Convoyeurs',
    zone: 'Zone portuaire',
    responsible: 'H. El Amrani',
    date: '29/07/2026',
    status: 'Terminée',
    score: 96,
  },
  {
    id: 'INSP-2026-0047',
    title: 'Inspection environnement - Rejets',
    zone: 'Station de traitement',
    responsible: 'S. Lahlou',
    date: '28/07/2026',
    status: 'En cours',
    score: 78,
  },
  {
    id: 'INSP-2026-0046',
    title: 'Inspection électrique - Postes HT',
    zone: 'Atelier maintenance',
    responsible: 'M. Benali',
    date: '27/07/2026',
    status: 'Planifiée',
    score: null,
  },
  {
    id: 'INSP-2026-0045',
    title: 'Contrôle des équipements sous pression',
    zone: 'Unité utilités',
    responsible: 'A. Tazi',
    date: '26/07/2026',
    status: 'Terminée',
    score: 93,
  },
]