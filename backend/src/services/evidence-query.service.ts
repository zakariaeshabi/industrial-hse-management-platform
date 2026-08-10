import { stat } from 'node:fs/promises'
import {
  resolve,
  sep,
} from 'node:path'

import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'

interface UserAccessRow extends RowDataPacket {
  roleCode: string
}

interface InspectionAccessRow
  extends RowDataPacket {
  id: number
  inspectorId: number
}

interface EvidenceListRow extends RowDataPacket {
  id: number
  originalName: string
  mimeType: string
  fileSizeBytes: number
  description: string | null
  uploadedById: number | null
  uploadedByFirstName: string | null
  uploadedByLastName: string | null
  createdAt: Date
}

interface EvidenceDownloadRow
  extends RowDataPacket {
  id: number
  originalName: string
  filePath: string
  mimeType: string
  fileSizeBytes: number
}

async function assertInspectionReadAccess(
  inspectionId: number,
  currentUserId: number,
): Promise<void> {
  const [accessRows] =
    await databasePool.execute<UserAccessRow[]>(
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
      [currentUserId],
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
    await databasePool.execute<
      InspectionAccessRow[]
    >(
      `
        SELECT
          id,
          inspector_id AS inspectorId
        FROM inspections
        WHERE id = ?
        LIMIT 1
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
    inspection.inspectorId !== currentUserId
  ) {
    throw new AppError(
      403,
      'Vous ne pouvez pas consulter les preuves de cette inspection.',
      'INSPECTION_ACCESS_DENIED',
    )
  }
}

export async function listInspectionEvidence(
  inspectionId: number,
  currentUserId: number,
) {
  await assertInspectionReadAccess(
    inspectionId,
    currentUserId,
  )

  const [evidenceRows] =
    await databasePool.execute<
      EvidenceListRow[]
    >(
      `
        SELECT
          evidence.id,
          evidence.original_name AS originalName,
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
        WHERE evidence.inspection_id = ?
        ORDER BY
          evidence.created_at DESC,
          evidence.id DESC
      `,
      [inspectionId],
    )

  return evidenceRows.map((evidence) => ({
    id: evidence.id,
    originalName: evidence.originalName,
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
  }))
}

export async function getInspectionEvidenceDownload(
  inspectionId: number,
  evidenceId: number,
  currentUserId: number,
) {
  await assertInspectionReadAccess(
    inspectionId,
    currentUserId,
  )

  const [evidenceRows] =
    await databasePool.execute<
      EvidenceDownloadRow[]
    >(
      `
        SELECT
          id,
          original_name AS originalName,
          file_path AS filePath,
          mime_type AS mimeType,
          file_size_bytes AS fileSizeBytes
        FROM evidence_files
        WHERE id = ?
          AND inspection_id = ?
        LIMIT 1
      `,
      [
        evidenceId,
        inspectionId,
      ],
    )

  const evidence = evidenceRows[0]

  if (!evidence) {
    throw new AppError(
      404,
      'Preuve introuvable pour cette inspection.',
      'EVIDENCE_NOT_FOUND',
    )
  }

  const evidenceDirectory = resolve(
    process.cwd(),
    'uploads',
    'evidence',
  )

  const absoluteFilePath = resolve(
    process.cwd(),
    evidence.filePath,
  )

  if (
    !absoluteFilePath.startsWith(
      `${evidenceDirectory}${sep}`,
    )
  ) {
    throw new AppError(
      500,
      'Le chemin du fichier de preuve est invalide.',
      'INVALID_EVIDENCE_FILE_PATH',
    )
  }

  let fileInformation

  try {
    fileInformation = await stat(
      absoluteFilePath,
    )
  } catch {
    throw new AppError(
      404,
      'Le fichier de preuve est introuvable sur le serveur.',
      'EVIDENCE_FILE_NOT_FOUND',
    )
  }

  if (!fileInformation.isFile()) {
    throw new AppError(
      404,
      'Le fichier de preuve est introuvable sur le serveur.',
      'EVIDENCE_FILE_NOT_FOUND',
    )
  }

  return {
    id: evidence.id,
    originalName: evidence.originalName,
    absoluteFilePath,
    mimeType: evidence.mimeType,
    fileSizeBytes: Number(
      evidence.fileSizeBytes,
    ),
  }
}