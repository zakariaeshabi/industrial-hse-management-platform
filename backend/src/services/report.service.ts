import type {
  RowDataPacket,
} from 'mysql2'

import { databasePool } from '../config/database'
import type {
  ReportOverviewQuery,
} from '../validators/report.validator'

interface ReportSummaryRow
  extends RowDataPacket {
  inspectionsTotal: number | string
  inspectionsCompleted: number | string
  averageComplianceScore:
    | number
    | string
    | null

  incidentsTotal: number | string
  incidentsCritical: number | string
  incidentsClosed: number | string

  nonConformitiesTotal:
    | number
    | string
  nonConformitiesActive:
    | number
    | string
  nonConformitiesClosed:
    | number
    | string
  nonConformitiesOverdue:
    | number
    | string

  correctiveActionsTotal:
    | number
    | string
  correctiveActionsCompleted:
    | number
    | string
  correctiveActionsPending:
    | number
    | string
  correctiveActionsOverdue:
    | number
    | string
}

interface MonthlyActivityRow
  extends RowDataPacket {
  monthKey: string

  inspections: number | string
  incidents: number | string
  nonConformities: number | string
  correctiveActions: number | string
}

interface RiskDistributionRow
  extends RowDataPacket {
  riskLevel:
    | 'LOW'
    | 'MODERATE'
    | 'HIGH'
    | 'CRITICAL'

  incidents: number | string
  nonConformities: number | string
}

export interface ReportOverview {
  period: {
    from: string
    to: string
  }

  summary: {
    inspections: {
      total: number
      completed: number
      averageComplianceScore:
        | number
        | null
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

  monthlyActivity: Array<{
    month: string
    inspections: number
    incidents: number
    nonConformities: number
    correctiveActions: number
  }>

  riskDistribution: Array<{
    riskLevel:
      | 'LOW'
      | 'MODERATE'
      | 'HIGH'
      | 'CRITICAL'

    incidents: number
    nonConformities: number
  }>

  generatedAt: string
}

function toNumber(
  value:
    | number
    | string
    | null
    | undefined,
): number {
  return Number(value ?? 0)
}

function getMonthKeys(
  from: string,
  to: string,
): string[] {
  const start = new Date(
    `${from}T00:00:00Z`,
  )

  const end = new Date(
    `${to}T00:00:00Z`,
  )

  start.setUTCDate(1)
  end.setUTCDate(1)

  const months: string[] = []

  while (start <= end) {
    months.push(
      `${start.getUTCFullYear()}-${String(
        start.getUTCMonth() + 1,
      ).padStart(2, '0')}`,
    )

    start.setUTCMonth(
      start.getUTCMonth() + 1,
    )
  }

  return months
}

export async function getReportOverview(
  query: ReportOverviewQuery,
): Promise<ReportOverview> {
  const { from, to } = query

  const [summaryRows] =
    await databasePool.execute<
      ReportSummaryRow[]
    >(
      `
        SELECT
          (
            SELECT COUNT(*)
            FROM inspections
            WHERE scheduled_at >=
              period.fromDate
              AND scheduled_at <
                period.toDate
          ) AS inspectionsTotal,

          (
            SELECT COUNT(*)
            FROM inspections
            WHERE scheduled_at >=
              period.fromDate
              AND scheduled_at <
                period.toDate
              AND status = 'COMPLETED'
          ) AS inspectionsCompleted,

          (
            SELECT ROUND(
              AVG(compliance_score),
              2
            )
            FROM inspections
            WHERE scheduled_at >=
              period.fromDate
              AND scheduled_at <
                period.toDate
              AND status = 'COMPLETED'
              AND compliance_score
                IS NOT NULL
          ) AS averageComplianceScore,

          (
            SELECT COUNT(*)
            FROM incidents
            WHERE occurred_at >=
              period.fromDate
              AND occurred_at <
                period.toDate
          ) AS incidentsTotal,

          (
            SELECT COUNT(*)
            FROM incidents
            WHERE occurred_at >=
              period.fromDate
              AND occurred_at <
                period.toDate
              AND risk_level =
                'CRITICAL'
          ) AS incidentsCritical,

          (
            SELECT COUNT(*)
            FROM incidents
            WHERE occurred_at >=
              period.fromDate
              AND occurred_at <
                period.toDate
              AND status IN (
                'RESOLVED',
                'CLOSED'
              )
          ) AS incidentsClosed,

          (
            SELECT COUNT(*)
            FROM non_conformities
            WHERE created_at >=
              period.fromDate
              AND created_at <
                period.toDate
          ) AS nonConformitiesTotal,

          (
            SELECT COUNT(*)
            FROM non_conformities
            WHERE created_at >=
              period.fromDate
              AND created_at <
                period.toDate
              AND status IN (
                'OPEN',
                'IN_PROGRESS',
                'PENDING_VERIFICATION'
              )
          ) AS nonConformitiesActive,

          (
            SELECT COUNT(*)
            FROM non_conformities
            WHERE created_at >=
              period.fromDate
              AND created_at <
                period.toDate
              AND status = 'CLOSED'
          ) AS nonConformitiesClosed,

          (
            SELECT COUNT(*)
            FROM non_conformities
            WHERE created_at >=
              period.fromDate
              AND created_at <
                period.toDate
              AND due_date <
                CURRENT_DATE
              AND status NOT IN (
                'CLOSED',
                'CANCELLED'
              )
          ) AS nonConformitiesOverdue,

          (
            SELECT COUNT(*)
            FROM corrective_actions
            WHERE created_at >=
              period.fromDate
              AND created_at <
                period.toDate
          ) AS correctiveActionsTotal,

          (
            SELECT COUNT(*)
            FROM corrective_actions
            WHERE created_at >=
              period.fromDate
              AND created_at <
                period.toDate
              AND status = 'COMPLETED'
          ) AS correctiveActionsCompleted,

          (
            SELECT COUNT(*)
            FROM corrective_actions
            WHERE created_at >=
              period.fromDate
              AND created_at <
                period.toDate
              AND status =
                'PENDING_VERIFICATION'
          ) AS correctiveActionsPending,

          (
            SELECT COUNT(*)
            FROM corrective_actions
            WHERE created_at >=
              period.fromDate
              AND created_at <
                period.toDate
              AND due_date <
                CURRENT_DATE
              AND status NOT IN (
                'COMPLETED',
                'CANCELLED'
              )
          ) AS correctiveActionsOverdue

        FROM (
          SELECT
            CAST(? AS DATE)
              AS fromDate,

            DATE_ADD(
              CAST(? AS DATE),
              INTERVAL 1 DAY
            ) AS toDate
        ) AS period
      `,
      [from, to],
    )

  const [monthlyRows] =
    await databasePool.execute<
      MonthlyActivityRow[]
    >(
      `
        SELECT
          activity.monthKey,

          SUM(
            activity.inspections
          ) AS inspections,

          SUM(
            activity.incidents
          ) AS incidents,

          SUM(
            activity.nonConformities
          ) AS nonConformities,

          SUM(
            activity.correctiveActions
          ) AS correctiveActions

        FROM (
          SELECT
            DATE_FORMAT(
              scheduled_at,
              '%Y-%m'
            ) AS monthKey,

            COUNT(*) AS inspections,
            0 AS incidents,
            0 AS nonConformities,
            0 AS correctiveActions

          FROM inspections

          WHERE scheduled_at >=
            CAST(? AS DATE)
            AND scheduled_at <
              DATE_ADD(
                CAST(? AS DATE),
                INTERVAL 1 DAY
              )

          GROUP BY monthKey

          UNION ALL

          SELECT
            DATE_FORMAT(
              occurred_at,
              '%Y-%m'
            ) AS monthKey,

            0 AS inspections,
            COUNT(*) AS incidents,
            0 AS nonConformities,
            0 AS correctiveActions

          FROM incidents

          WHERE occurred_at >=
            CAST(? AS DATE)
            AND occurred_at <
              DATE_ADD(
                CAST(? AS DATE),
                INTERVAL 1 DAY
              )

          GROUP BY monthKey

          UNION ALL

          SELECT
            DATE_FORMAT(
              created_at,
              '%Y-%m'
            ) AS monthKey,

            0 AS inspections,
            0 AS incidents,
            COUNT(*) AS nonConformities,
            0 AS correctiveActions

          FROM non_conformities

          WHERE created_at >=
            CAST(? AS DATE)
            AND created_at <
              DATE_ADD(
                CAST(? AS DATE),
                INTERVAL 1 DAY
              )

          GROUP BY monthKey

          UNION ALL

          SELECT
            DATE_FORMAT(
              created_at,
              '%Y-%m'
            ) AS monthKey,

            0 AS inspections,
            0 AS incidents,
            0 AS nonConformities,
            COUNT(*) AS correctiveActions

          FROM corrective_actions

          WHERE created_at >=
            CAST(? AS DATE)
            AND created_at <
              DATE_ADD(
                CAST(? AS DATE),
                INTERVAL 1 DAY
              )

          GROUP BY monthKey
        ) AS activity

        GROUP BY activity.monthKey

        ORDER BY activity.monthKey
      `,
      [
        from,
        to,
        from,
        to,
        from,
        to,
        from,
        to,
      ],
    )

  const [riskRows] =
    await databasePool.execute<
      RiskDistributionRow[]
    >(
      `
        SELECT
          risks.riskLevel,

          SUM(
            risks.incidents
          ) AS incidents,

          SUM(
            risks.nonConformities
          ) AS nonConformities

        FROM (
          SELECT
            risk_level AS riskLevel,
            COUNT(*) AS incidents,
            0 AS nonConformities

          FROM incidents

          WHERE occurred_at >=
            CAST(? AS DATE)
            AND occurred_at <
              DATE_ADD(
                CAST(? AS DATE),
                INTERVAL 1 DAY
              )

          GROUP BY risk_level

          UNION ALL

          SELECT
            risk_level AS riskLevel,
            0 AS incidents,
            COUNT(*) AS nonConformities

          FROM non_conformities

          WHERE created_at >=
            CAST(? AS DATE)
            AND created_at <
              DATE_ADD(
                CAST(? AS DATE),
                INTERVAL 1 DAY
              )

          GROUP BY risk_level
        ) AS risks

        GROUP BY risks.riskLevel
      `,
      [
        from,
        to,
        from,
        to,
      ],
    )

  const summary =
    summaryRows[0]

  if (!summary) {
    throw new Error(
      'Impossible de générer le rapport HSE.',
    )
  }

  const monthlyMap = new Map(
    monthlyRows.map((row) => [
      row.monthKey,
      row,
    ]),
  )

  const monthlyActivity =
    getMonthKeys(from, to).map(
      (month) => {
        const row =
          monthlyMap.get(month)

        return {
          month,
          inspections: toNumber(
            row?.inspections,
          ),
          incidents: toNumber(
            row?.incidents,
          ),
          nonConformities:
            toNumber(
              row?.nonConformities,
            ),
          correctiveActions:
            toNumber(
              row?.correctiveActions,
            ),
        }
      },
    )

  const riskLevels = [
    'LOW',
    'MODERATE',
    'HIGH',
    'CRITICAL',
  ] as const

  const riskMap = new Map(
    riskRows.map((row) => [
      row.riskLevel,
      row,
    ]),
  )

  return {
    period: {
      from,
      to,
    },

    summary: {
      inspections: {
        total: toNumber(
          summary.inspectionsTotal,
        ),

        completed: toNumber(
          summary.inspectionsCompleted,
        ),

        averageComplianceScore:
          summary.averageComplianceScore ===
          null
            ? null
            : toNumber(
                summary
                  .averageComplianceScore,
              ),
      },

      incidents: {
        total: toNumber(
          summary.incidentsTotal,
        ),

        critical: toNumber(
          summary.incidentsCritical,
        ),

        closed: toNumber(
          summary.incidentsClosed,
        ),
      },

      nonConformities: {
        total: toNumber(
          summary
            .nonConformitiesTotal,
        ),

        active: toNumber(
          summary
            .nonConformitiesActive,
        ),

        closed: toNumber(
          summary
            .nonConformitiesClosed,
        ),

        overdue: toNumber(
          summary
            .nonConformitiesOverdue,
        ),
      },

      correctiveActions: {
        total: toNumber(
          summary
            .correctiveActionsTotal,
        ),

        completed: toNumber(
          summary
            .correctiveActionsCompleted,
        ),

        pendingVerification:
          toNumber(
            summary
              .correctiveActionsPending,
          ),

        overdue: toNumber(
          summary
            .correctiveActionsOverdue,
        ),
      },
    },

    monthlyActivity,

    riskDistribution:
      riskLevels.map(
        (riskLevel) => {
          const row =
            riskMap.get(riskLevel)

          return {
            riskLevel,
            incidents: toNumber(
              row?.incidents,
            ),

            nonConformities:
              toNumber(
                row?.nonConformities,
              ),
          }
        },
      ),

    generatedAt:
      new Date().toISOString(),
  }
}