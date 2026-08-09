import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type { CompleteInspectionBody } from '../validators/inspection.validator'

type InspectionStatus =
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'

interface InspectionCompletionRow extends RowDataPacket {
  id: number
  status: InspectionStatus
  inspectorId: number
  checklistId: number
}

interface RequiredAnswerSummaryRow
  extends RowDataPacket {
  totalRequired: number | string
  answeredRequired: number | string
}

interface ScoreRow extends RowDataPacket {
  evaluatedWeight: number | string | null
  compliantWeight: number | string | null
}

interface CompletedInspectionRow
  extends RowDataPacket {
  id: number
  reference: string
  title: string
  status: InspectionStatus
  complianceScore: string | null
  generalObservation: string | null
  signatureName: string | null
  signedAt: Date | null
  startedAt: Date | null
  completedAt: Date | null
}

export async function completeInspection(
  inspectionId: number,
  input: CompleteInspectionBody,
  currentUserId: number,
) {
  const connection = await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [inspectionRows] =
      await connection.execute<InspectionCompletionRow[]>(
        `
          SELECT
            id,
            status,
            inspector_id AS inspectorId,
            checklist_id AS checklistId
          FROM inspections
          WHERE id = ?
          LIMIT 1
          FOR UPDATE
        `,
        [inspectionId],
      )

    const inspection = inspectionRows[0]

    if (!inspection) {
      throw new AppError(
        404,
        'L’inspection demandée est introuvable.',
        'INSPECTION_NOT_FOUND',
      )
    }

    if (inspection.inspectorId !== currentUserId) {
      throw new AppError(
        403,
        'Seul l’inspecteur affecté peut finaliser cette inspection.',
        'NOT_ASSIGNED_INSPECTOR',
      )
    }

    if (inspection.status !== 'IN_PROGRESS') {
      throw new AppError(
        409,
        'Seule une inspection en cours peut être finalisée.',
        'INSPECTION_NOT_IN_PROGRESS',
      )
    }

    const [requiredRows] =
      await connection.execute<
        RequiredAnswerSummaryRow[]
      >(
        `
          SELECT
            COUNT(question.id) AS totalRequired,
            COUNT(answer.id) AS answeredRequired
          FROM checklist_questions AS question
          LEFT JOIN inspection_answers AS answer
            ON answer.question_id = question.id
            AND answer.inspection_id = ?
          WHERE question.checklist_id = ?
            AND question.is_required = 1
        `,
        [
          inspectionId,
          inspection.checklistId,
        ],
      )

    const totalRequired = Number(
      requiredRows[0]?.totalRequired ?? 0,
    )

    const answeredRequired = Number(
      requiredRows[0]?.answeredRequired ?? 0,
    )

    const missingRequired =
      totalRequired - answeredRequired

    if (missingRequired > 0) {
      throw new AppError(
        409,
        `${missingRequired} question(s) obligatoire(s) reste(nt) sans réponse.`,
        'REQUIRED_ANSWERS_MISSING',
      )
    }

    const [scoreRows] =
      await connection.execute<ScoreRow[]>(
        `
          SELECT
            SUM(
              CASE
                WHEN answer.is_compliant IS NOT NULL
                THEN question.weight
                ELSE 0
              END
            ) AS evaluatedWeight,
            SUM(
              CASE
                WHEN answer.is_compliant = 1
                THEN question.weight
                ELSE 0
              END
            ) AS compliantWeight
          FROM checklist_questions AS question
          LEFT JOIN inspection_answers AS answer
            ON answer.question_id = question.id
            AND answer.inspection_id = ?
          WHERE question.checklist_id = ?
        `,
        [
          inspectionId,
          inspection.checklistId,
        ],
      )

    const evaluatedWeight = Number(
      scoreRows[0]?.evaluatedWeight ?? 0,
    )

    const compliantWeight = Number(
      scoreRows[0]?.compliantWeight ?? 0,
    )

    const complianceScore =
      evaluatedWeight > 0
        ? Math.round(
            (compliantWeight /
              evaluatedWeight) *
              10000,
          ) / 100
        : null

    await connection.execute(
      `
        UPDATE inspections
        SET
          status = 'COMPLETED',
          compliance_score = ?,
          general_observation = ?,
          signature_name = ?,
          signed_at = CURRENT_TIMESTAMP,
          completed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      [
        complianceScore,
        input.generalObservation?.trim() || null,
        input.signatureName.trim(),
        inspectionId,
      ],
    )

    const [completedRows] =
      await connection.execute<
        CompletedInspectionRow[]
      >(
        `
          SELECT
            id,
            reference,
            title,
            status,
            compliance_score AS complianceScore,
            general_observation AS generalObservation,
            signature_name AS signatureName,
            signed_at AS signedAt,
            started_at AS startedAt,
            completed_at AS completedAt
          FROM inspections
          WHERE id = ?
          LIMIT 1
        `,
        [inspectionId],
      )

    const completedInspection =
      completedRows[0]

    if (!completedInspection) {
      throw new Error(
        'Impossible de récupérer l’inspection finalisée.',
      )
    }

    await connection.commit()

    return {
      ...completedInspection,
      complianceScore:
        completedInspection.complianceScore === null
          ? null
          : Number(
              completedInspection.complianceScore,
            ),
    }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}