import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'

interface DashboardSummaryRow
  extends RowDataPacket {
  inspectionsTotal: number | string
  inspectionsPlanned: number | string
  inspectionsInProgress: number | string
  inspectionsCompleted: number | string
  inspectionsCancelled: number | string
  averageComplianceScore:
    | number
    | string
    | null

  incidentsTotal: number | string
  incidentsActive: number | string
  incidentsCritical: number | string
  incidentsResolved: number | string
  incidentsClosed: number | string

  nonConformitiesTotal: number | string
  nonConformitiesActive: number | string
  nonConformitiesCritical: number | string
  nonConformitiesOverdue: number | string
  nonConformitiesClosed: number | string

  correctiveActionsTotal: number | string
  correctiveActionsActive: number | string
  correctiveActionsOverdue: number | string
  correctiveActionsPending:
    | number
    | string
  correctiveActionsCompleted:
    | number
    | string

  unreadNotifications: number | string
}

function toNumber(
  value: number | string | null | undefined,
): number {
  return Number(value ?? 0)
}

export async function getDashboardSummary(
  currentUserId: number,
): Promise<Record<string, unknown>> {
  const [rows] =
    await databasePool.execute<
      DashboardSummaryRow[]
    >(
      `
        SELECT
          (
            SELECT COUNT(*)
            FROM inspections
          ) AS inspectionsTotal,

          (
            SELECT COUNT(*)
            FROM inspections
            WHERE status = 'PLANNED'
          ) AS inspectionsPlanned,

          (
            SELECT COUNT(*)
            FROM inspections
            WHERE status = 'IN_PROGRESS'
          ) AS inspectionsInProgress,

          (
            SELECT COUNT(*)
            FROM inspections
            WHERE status = 'COMPLETED'
          ) AS inspectionsCompleted,

          (
            SELECT COUNT(*)
            FROM inspections
            WHERE status = 'CANCELLED'
          ) AS inspectionsCancelled,

          (
            SELECT ROUND(
              AVG(compliance_score),
              2
            )
            FROM inspections
            WHERE status = 'COMPLETED'
              AND compliance_score
                IS NOT NULL
          ) AS averageComplianceScore,

          (
            SELECT COUNT(*)
            FROM incidents
          ) AS incidentsTotal,

          (
            SELECT COUNT(*)
            FROM incidents
            WHERE status NOT IN (
              'RESOLVED',
              'CLOSED'
            )
          ) AS incidentsActive,

          (
            SELECT COUNT(*)
            FROM incidents
            WHERE risk_level = 'CRITICAL'
              AND status NOT IN (
                'RESOLVED',
                'CLOSED'
              )
          ) AS incidentsCritical,

          (
            SELECT COUNT(*)
            FROM incidents
            WHERE status = 'RESOLVED'
          ) AS incidentsResolved,

          (
            SELECT COUNT(*)
            FROM incidents
            WHERE status = 'CLOSED'
          ) AS incidentsClosed,

          (
            SELECT COUNT(*)
            FROM non_conformities
          ) AS nonConformitiesTotal,

          (
            SELECT COUNT(*)
            FROM non_conformities
            WHERE status IN (
              'OPEN',
              'IN_PROGRESS',
              'PENDING_VERIFICATION'
            )
          ) AS nonConformitiesActive,

          (
            SELECT COUNT(*)
            FROM non_conformities
            WHERE risk_level = 'CRITICAL'
              AND status NOT IN (
                'CLOSED',
                'CANCELLED'
              )
          ) AS nonConformitiesCritical,

          (
            SELECT COUNT(*)
            FROM non_conformities
            WHERE due_date < CURRENT_DATE
              AND status NOT IN (
                'CLOSED',
                'CANCELLED'
              )
          ) AS nonConformitiesOverdue,

          (
            SELECT COUNT(*)
            FROM non_conformities
            WHERE status = 'CLOSED'
          ) AS nonConformitiesClosed,

          (
            SELECT COUNT(*)
            FROM corrective_actions
          ) AS correctiveActionsTotal,

          (
            SELECT COUNT(*)
            FROM corrective_actions
            WHERE status IN (
              'PLANNED',
              'IN_PROGRESS'
            )
          ) AS correctiveActionsActive,

          (
            SELECT COUNT(*)
            FROM corrective_actions
            WHERE due_date < CURRENT_DATE
              AND status NOT IN (
                'COMPLETED',
                'CANCELLED'
              )
          ) AS correctiveActionsOverdue,

          (
            SELECT COUNT(*)
            FROM corrective_actions
            WHERE status =
              'PENDING_VERIFICATION'
          ) AS correctiveActionsPending,

          (
            SELECT COUNT(*)
            FROM corrective_actions
            WHERE status = 'COMPLETED'
          ) AS correctiveActionsCompleted,

          (
            SELECT COUNT(*)
            FROM notifications
            WHERE user_id = ?
              AND is_read = 0
          ) AS unreadNotifications
      `,
      [currentUserId],
    )

  const summary = rows[0]

  if (!summary) {
    throw new Error(
      'Impossible de calculer les indicateurs du dashboard.',
    )
  }

  return {
    inspections: {
      total: toNumber(
        summary.inspectionsTotal,
      ),
      planned: toNumber(
        summary.inspectionsPlanned,
      ),
      inProgress: toNumber(
        summary.inspectionsInProgress,
      ),
      completed: toNumber(
        summary.inspectionsCompleted,
      ),
      cancelled: toNumber(
        summary.inspectionsCancelled,
      ),
      averageComplianceScore:
        summary.averageComplianceScore === null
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
      active: toNumber(
        summary.incidentsActive,
      ),
      critical: toNumber(
        summary.incidentsCritical,
      ),
      resolved: toNumber(
        summary.incidentsResolved,
      ),
      closed: toNumber(
        summary.incidentsClosed,
      ),
    },

    nonConformities: {
      total: toNumber(
        summary.nonConformitiesTotal,
      ),
      active: toNumber(
        summary.nonConformitiesActive,
      ),
      critical: toNumber(
        summary.nonConformitiesCritical,
      ),
      overdue: toNumber(
        summary.nonConformitiesOverdue,
      ),
      closed: toNumber(
        summary.nonConformitiesClosed,
      ),
    },

    correctiveActions: {
      total: toNumber(
        summary.correctiveActionsTotal,
      ),
      active: toNumber(
        summary.correctiveActionsActive,
      ),
      overdue: toNumber(
        summary.correctiveActionsOverdue,
      ),
      pendingVerification: toNumber(
        summary.correctiveActionsPending,
      ),
      completed: toNumber(
        summary.correctiveActionsCompleted,
      ),
    },

    unreadNotifications: toNumber(
      summary.unreadNotifications,
    ),

    generatedAt: new Date().toISOString(),
  }
}