import type {
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'

type InspectionStatus =
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'

interface EvidenceFileInput {
  originalName: string
  storedName: string
  filePath: string
  mimeType: string
  fileSizeBytes: number
  description?: string
}

interface UserAccessRow extends RowDataPacket {
  roleCode: string
}

interface InspectionAccessRow extends RowDataPacket {
  id: number
  reference: string
  status: InspectionStatus
  inspectorId: number
}

interface EvidenceRow extends RowDataPacket {
  id: number
  inspectionId: number
  originalName: string
  storedName: string
  filePath: string
  mimeType: string
  fileSizeBytes: number
  description: string | null
  uploadedById: number | null
  uploadedByFirstName: string | null
  uploadedByLastName: string | null
  createdAt: Date
}

export async function createInspectionEvidence(
  inspectionId: number,
  uploadedBy: number,
  file: EvidenceFileInput,
) {
  if (file.originalName.length > 255) {
    throw new AppError(
      422,
      'Le nom original du fichier est trop long.',
      'EVIDENCE_FILE_NAME_TOO_LONG',
    )
  }

  const connection =
    await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [accessRows] =
      await connection.execute<UserAccessRow[]>(
        `
          SELECT
            role.code AS roleCode
          FROM users AS account
          INNER JOIN roles AS role
            ON role.id = account.role_id
          WHERE account.id = ?
            AND account.is_active = 1
          LIMIT 1
        `,
        [uploadedBy],
      )

    const access = accessRows[0]

    if (!access) {
      throw new AppError(
        401,
        'Utilisateur authentifié introuvable ou désactivé.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const [inspectionRows] =
      await connection.execute<
        InspectionAccessRow[]
      >(
        `
          SELECT
            id,
            reference,
            status,
            inspector_id AS inspectorId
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
        'Inspection introuvable.',
        'INSPECTION_NOT_FOUND',
      )
    }

    if (
      access.roleCode === 'INSPECTOR' &&
      inspection.inspectorId !== uploadedBy
    ) {
      throw new AppError(
        403,
        'Vous ne pouvez pas ajouter de preuve à cette inspection.',
        'INSPECTION_ACCESS_DENIED',
      )
    }

    if (inspection.status !== 'IN_PROGRESS') {
      throw new AppError(
        409,
        'Les preuves peuvent être ajoutées uniquement pendant une inspection en cours.',
        'INSPECTION_NOT_IN_PROGRESS',
      )
    }

    const [insertResult] =
      await connection.execute<ResultSetHeader>(
        `
          INSERT INTO evidence_files (
            inspection_id,
            original_name,
            stored_name,
            file_path,
            mime_type,
            file_size_bytes,
            description,
            uploaded_by
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          inspectionId,
          file.originalName,
          file.storedName,
          file.filePath,
          file.mimeType,
          file.fileSizeBytes,
          file.description ?? null,
          uploadedBy,
        ],
      )

    const [evidenceRows] =
      await connection.execute<EvidenceRow[]>(
        `
          SELECT
            evidence.id,
            evidence.inspection_id AS inspectionId,
            evidence.original_name AS originalName,
            evidence.stored_name AS storedName,
            evidence.file_path AS filePath,
            evidence.mime_type AS mimeType,
            evidence.file_size_bytes AS fileSizeBytes,
            evidence.description,
            evidence.uploaded_by AS uploadedById,
            uploader.first_name AS uploadedByFirstName,
            uploader.last_name AS uploadedByLastName,
            evidence.created_at AS createdAt
          FROM evidence_files AS evidence
          LEFT JOIN users AS uploader
            ON uploader.id = evidence.uploaded_by
          WHERE evidence.id = ?
          LIMIT 1
        `,
        [insertResult.insertId],
      )

    const evidence = evidenceRows[0]

    if (!evidence) {
      throw new AppError(
        500,
        'Impossible de récupérer la preuve enregistrée.',
        'EVIDENCE_CREATION_FAILED',
      )
    }

    await connection.commit()

    return {
      id: evidence.id,
      inspectionId: evidence.inspectionId,
      originalName: evidence.originalName,
      storedName: evidence.storedName,
      filePath: evidence.filePath,
      mimeType: evidence.mimeType,
      fileSizeBytes: Number(
        evidence.fileSizeBytes,
      ),
      description: evidence.description,
      uploadedBy:
        evidence.uploadedById === null
          ? null
          : {
              id: evidence.uploadedById,
              firstName:
                evidence.uploadedByFirstName,
              lastName:
                evidence.uploadedByLastName,
            },
      createdAt: evidence.createdAt,
    }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}