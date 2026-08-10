import { unlink } from 'node:fs/promises'

import type {
  NextFunction,
  Request,
  Response,
} from 'express'
import { z } from 'zod'
import {
  getInspectionEvidenceDownload,
  listInspectionEvidence,
} from '../services/evidence-query.service'
import { AppError } from '../middlewares/errorHandler'
import { createInspectionEvidence } from '../services/inspection-evidence.service'
import { uploadInspectionEvidenceSchema } from '../validators/evidence.validator'
import type { InspectionEvidenceParams } from '../validators/evidence.validator'
import type { InspectionIdParams } from '../validators/inspection.validator'
async function removeUploadedFile(
  filePath: string,
): Promise<void> {
  try {
    await unlink(filePath)
  } catch (error) {
    const errorCode =
      error instanceof Error &&
      'code' in error
        ? error.code
        : undefined

    if (errorCode !== 'ENOENT') {
      console.error(
        '[EVIDENCE CLEANUP ERROR]',
        error,
      )
    }
  }
}

export async function uploadInspectionEvidenceController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  let evidenceSaved = false

  try {
    const currentUserId = request.auth?.userId

    if (!currentUserId) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const file = request.file

    if (!file) {
      throw new AppError(
        422,
        'Un fichier de preuve est obligatoire.',
        'EVIDENCE_FILE_REQUIRED',
      )
    }

    const bodyResult =
      uploadInspectionEvidenceSchema.safeParse(
        request.body,
      )

    if (!bodyResult.success) {
      await removeUploadedFile(file.path)

      response.status(422).json({
        success: false,
        message:
          'Les données envoyées sont invalides.',
        errors: z.flattenError(
          bodyResult.error,
        ).fieldErrors,
      })

      return
    }

    const params =
      response.locals.validatedParams as InspectionIdParams

    const evidence =
      await createInspectionEvidence(
        params.inspectionId,
        currentUserId,
        {
          originalName: file.originalname,
          storedName: file.filename,
          filePath:
            `uploads/evidence/${file.filename}`,
          mimeType: file.mimetype,
          fileSizeBytes: file.size,
          description:
            bodyResult.data.description,
        },
      )

    evidenceSaved = true

    response.status(201).json({
      success: true,
      message:
        'Preuve ajoutée avec succès.',
      data: {
        evidence,
      },
    })
  } catch (error) {
    if (!evidenceSaved && request.file) {
      await removeUploadedFile(
        request.file.path,
      )
    }

    next(error)
  }
}
export async function listInspectionEvidenceController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUserId = request.auth?.userId

    if (!currentUserId) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const params =
      response.locals.validatedParams as InspectionIdParams

    const evidence = await listInspectionEvidence(
      params.inspectionId,
      currentUserId,
    )

    response.status(200).json({
      success: true,
      data: {
        evidence: evidence.map((item) => ({
          ...item,
          downloadUrl:
            `/api/v1/inspections/${params.inspectionId}/evidence/${item.id}/download`,
        })),
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function downloadInspectionEvidenceController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUserId = request.auth?.userId

    if (!currentUserId) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const params =
      response.locals.validatedParams as InspectionEvidenceParams

    const evidence =
      await getInspectionEvidenceDownload(
        params.inspectionId,
        params.evidenceId,
        currentUserId,
      )

    response.setHeader(
      'Content-Type',
      evidence.mimeType,
    )

    response.setHeader(
      'Content-Length',
      evidence.fileSizeBytes.toString(),
    )

    response.setHeader(
      'Cache-Control',
      'private, no-store',
    )

    response.download(
      evidence.absoluteFilePath,
      evidence.originalName,
      (error): void => {
        if (error && !response.headersSent) {
          next(error)
        }
      },
    )
  } catch (error) {
    next(error)
  }
}