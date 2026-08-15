export interface ReportFilters {
  from: string
  to: string
}

export type ReportRiskLevel =
  | 'LOW'
  | 'MODERATE'
  | 'HIGH'
  | 'CRITICAL'

export interface ReportSummary {
  inspections: {
    total: number
    completed: number
    averageComplianceScore: number | null
  }

  incidents: {
    total: number
    critical: number
    closed: number
  }

  nonConformities: {
    total: number
    active: number
    closed: number
    overdue: number
  }

  correctiveActions: {
    total: number
    completed: number
    pendingVerification: number
    overdue: number
  }
}

export interface ReportMonthlyActivity {
  month: string
  inspections: number
  incidents: number
  nonConformities: number
  correctiveActions: number
}

export interface ReportRiskDistribution {
  riskLevel: ReportRiskLevel
  incidents: number
  nonConformities: number
}

export interface ReportOverview {
  period: {
    from: string
    to: string
  }

  summary: ReportSummary

  monthlyActivity: ReportMonthlyActivity[]

  riskDistribution: ReportRiskDistribution[]

  generatedAt: string
}