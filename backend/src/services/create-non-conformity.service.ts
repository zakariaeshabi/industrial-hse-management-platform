import type {
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type { CreateNonConformityBody } from '../validators/non-conformity.validator'

type NonConformitySeverity =
  | 'MINOR'
  | 'MAJOR'
  | 'CRITICAL'

type RiskLevel =
  | 'LOW'
  | 'MODERATE'
  | 'HIGH'
  | 'CRITICAL'

type NonConformityStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'PENDING_VERIFICATION'
  | 'CLOSED'
  | 'CANCELLED'

interface ExistingRow extends RowDataPacket {
  id: number
}

interface SiteRow extends RowDataPacket {
  id: number
}

interface LinkedEntityRow
  extends RowDataPacket {
  id: number
  siteId: number
}

interface UserRow extends RowDataPacket {
  id: number
}

interface NonConformityRow
  extends RowDataPacket {
  id: number
  reference: string
  title: string
  description: string
  requirementReference: string | null
  severity: NonConformitySeverity
  riskLevel: RiskLevel
  area: string | null
  dueDate: Date | null
  status: NonConformityStatus

  inspectionId: number | null
  inspectionReference: string | null

  incidentId: number | null
  incidentReference: string | null

  siteId: number
  siteCode: string
  siteName: string

  detectedById: number
  detectedByFirstName: string
  detectedByLastName: string

  assignedToId: number | null
  assignedToFirstName: string | null
  assignedToLastName: string | null

  createdAt: Date
  updatedAt: Date
}

export async function createNonConformity(
  body: CreateNonConformityBody,
  detectedBy: number,
) {
  const connection =
    await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [existingRows] =
      await connection.execute<ExistingRow[]>(
        `
          SELECT id
          FROM non_conformities
          WHERE reference = ?
          LIMIT 1
        `,
        [body.reference],
      )

    if (existingRows[0]) {
      throw new AppError(
        409,
        'Cette référence de non-conformité existe déjà.',
        'NON_CONFORMITY_REFERENCE_ALREADY_EXISTS',
      )
    }

    const [siteRows] =
      await connection.execute<SiteRow[]>(
        `
          SELECT id
          FROM sites
          WHERE id = ?
          LIMIT 1
        `,
        [body.siteId],
      )

    if (!siteRows[0]) {
      throw new AppError(
        422,
        'Le site sélectionné est introuvable.',
        'INVALID_NON_CONFORMITY_SITE',
      )
    }

    if (body.inspectionId) {
      const [inspectionRows] =
        await connection.execute<
          LinkedEntityRow[]
        >(
          `
            SELECT
              id,
              site_id AS siteId
            FROM inspections
            WHERE id = ?
            LIMIT 1
          `,
          [body.inspectionId],
        )

      const inspection = inspectionRows[0]

      if (!inspection) {
        throw new AppError(
          422,
          'L’inspection sélectionnée est introuvable.',
          'INVALID_NON_CONFORMITY_INSPECTION',
        )
      }

      if (inspection.siteId !== body.siteId) {
        throw new AppError(
          422,
          'L’inspection et la non-conformité doivent appartenir au même site.',
          'NON_CONFORMITY_SITE_MISMATCH',
        )
      }
    }

    if (body.incidentId) {
      const [incidentRows] =
        await connection.execute<
          LinkedEntityRow[]
        >(
          `
            SELECT
              id,
              site_id AS siteId
            FROM incidents
            WHERE id = ?
            LIMIT 1
          `,
          [body.incidentId],
        )

      const incident = incidentRows[0]

      if (!incident) {
        throw new AppError(
          422,
          'L’incident sélectionné est introuvable.',
          'INVALID_NON_CONFORMITY_INCIDENT',
        )
      }

      if (incident.siteId !== body.siteId) {
        throw new AppError(
          422,
          'L’incident et la non-conformité doivent appartenir au même site.',
          'NON_CONFORMITY_SITE_MISMATCH',
        )
      }
    }

    if (body.assignedToId) {
      const [assignedRows] =
        await connection.execute<UserRow[]>(
          `
            SELECT id
            FROM users
            WHERE id = ?
              AND is_active = 1
            LIMIT 1
          `,
          [body.assignedToId],
        )

      if (!assignedRows[0]) {
        throw new AppError(
          422,
          'Le responsable sélectionné est introuvable ou désactivé.',
          'INVALID_NON_CONFORMITY_ASSIGNEE',
        )
      }
    }

    const [insertResult] =
      await connection.execute<ResultSetHeader>(
        `
          INSERT INTO non_conformities (
            reference,
            inspection_id,
            incident_id,
            site_id,
            title,
            description,
            requirement_reference,
            severity,
            risk_level,
            area,
            detected_by,
            assigned_to,
            due_date,
            status
          )
          VALUES (
            ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, 'OPEN'
          )
        `,
        [
          body.reference,
          body.inspectionId ?? null,
          body.incidentId ?? null,
          body.siteId,
          body.title,
          body.description,
          body.requirementReference ?? null,
          body.severity,
          body.riskLevel,
          body.area ?? null,
          detectedBy,
          body.assignedToId ?? null,
          body.dueDate ?? null,
        ],
      )

    const [nonConformityRows] =
      await connection.execute<
        NonConformityRow[]
      >(
        `
          SELECT
            non_conformity.id,
            non_conformity.reference,
            non_conformity.title,
            non_conformity.description,
            non_conformity.requirement_reference
              AS requirementReference,
            non_conformity.severity,
            non_conformity.risk_level
              AS riskLevel,
            non_conformity.area,
            non_conformity.due_date
              AS dueDate,
            non_conformity.status,

            inspection.id AS inspectionId,
            inspection.reference
              AS inspectionReference,

            incident.id AS incidentId,
            incident.reference
              AS incidentReference,

            site.id AS siteId,
            site.code AS siteCode,
            site.name AS siteName,

            detector.id AS detectedById,
            detector.first_name
              AS detectedByFirstName,
            detector.last_name
              AS detectedByLastName,

            assignee.id AS assignedToId,
            assignee.first_name
              AS assignedToFirstName,
            assignee.last_name
              AS assignedToLastName,

            non_conformity.created_at
              AS createdAt,
            non_conformity.updated_at
              AS updatedAt
          FROM non_conformities AS non_conformity
          INNER JOIN sites AS site
            ON site.id = non_conformity.site_id
          INNER JOIN users AS detector
            ON detector.id =
              non_conformity.detected_by
          LEFT JOIN users AS assignee
            ON assignee.id =
              non_conformity.assigned_to
          LEFT JOIN inspections AS inspection
            ON inspection.id =
              non_conformity.inspection_id
          LEFT JOIN incidents AS incident
            ON incident.id =
              non_conformity.incident_id
          WHERE non_conformity.id = ?
          LIMIT 1
        `,
        [insertResult.insertId],
      )

    const nonConformity =
      nonConformityRows[0]

    if (!nonConformity) {
      throw new AppError(
        500,
        'Impossible de récupérer la non-conformité créée.',
        'NON_CONFORMITY_CREATION_FAILED',
      )
    }

    await connection.commit()

    return {
      id: nonConformity.id,
      reference: nonConformity.reference,
      title: nonConformity.title,
      description:
        nonConformity.description,
      requirementReference:
        nonConformity.requirementReference,
      severity: nonConformity.severity,
      riskLevel: nonConformity.riskLevel,
      area: nonConformity.area,
      dueDate: nonConformity.dueDate,
      status: nonConformity.status,

      inspection:
        nonConformity.inspectionId === null
          ? null
          : {
              id: nonConformity.inspectionId,
              reference:
                nonConformity.inspectionReference,
            },

      incident:
        nonConformity.incidentId === null
          ? null
          : {
              id: nonConformity.incidentId,
              reference:
                nonConformity.incidentReference,
            },

      site: {
        id: nonConformity.siteId,
        code: nonConformity.siteCode,
        name: nonConformity.siteName,
      },

      detectedBy: {
        id: nonConformity.detectedById,
        firstName:
          nonConformity.detectedByFirstName,
        lastName:
          nonConformity.detectedByLastName,
      },

      assignedTo:
        nonConformity.assignedToId === null
          ? null
          : {
              id: nonConformity.assignedToId,
              firstName:
                nonConformity.assignedToFirstName,
              lastName:
                nonConformity.assignedToLastName,
            },

      createdAt: nonConformity.createdAt,
      updatedAt: nonConformity.updatedAt,
    }
  } catch (error) {
    await connection.rollback()

    const errorCode =
      typeof error === 'object' &&
      error !== null &&
      'code' in error
        ? error.code
        : undefined

    if (errorCode === 'ER_DUP_ENTRY') {
      throw new AppError(
        409,
        'Cette référence de non-conformité existe déjà.',
        'NON_CONFORMITY_REFERENCE_ALREADY_EXISTS',
      )
    }

    throw error
  } finally {
    connection.release()
  }
}