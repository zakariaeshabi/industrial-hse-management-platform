import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import type { RequestHandler } from 'express'

import multer from 'multer'

import { AppError } from './errorHandler'

const MAXIMUM_FILE_SIZE = 10 * 1024 * 1024

const evidenceDirectory = resolve(
  process.cwd(),
  'uploads',
  'evidence',
)

mkdirSync(evidenceDirectory, {
  recursive: true,
})

const allowedMimeTypes = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['application/pdf', '.pdf'],
])

const storage = multer.diskStorage({
  destination: (
    _request,
    _file,
    callback,
  ): void => {
    callback(null, evidenceDirectory)
  },

  filename: (
    _request,
    file,
    callback,
  ): void => {
    const extension =
      allowedMimeTypes.get(file.mimetype)

    if (!extension) {
      callback(
        new AppError(
          415,
          'Le type du fichier n’est pas autorisé.',
          'UNSUPPORTED_EVIDENCE_FILE_TYPE',
        ),
        '',
      )

      return
    }

    callback(
      null,
      `${randomUUID()}${extension}`,
    )
  },
})

export const evidenceUpload = multer({
  storage,

  limits: {
    fileSize: MAXIMUM_FILE_SIZE,
    files: 1,
    fields: 5,
  },

  fileFilter: (
    _request,
    file,
    callback,
  ): void => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(
        new AppError(
          415,
          'Seuls les fichiers JPG, PNG, WebP et PDF sont autorisés.',
          'UNSUPPORTED_EVIDENCE_FILE_TYPE',
        ),
      )

      return
    }

    callback(null, true)
  },
})

const singleEvidenceUpload =
  evidenceUpload.single('file')

export const uploadSingleEvidence: RequestHandler = (
  request,
  response,
  next,
): void => {
  singleEvidenceUpload(
    request,
    response,
    (error): void => {
      if (!error) {
        next()
        return
      }

      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          next(
            new AppError(
              413,
              'Le fichier dépasse la taille maximale de 10 Mo.',
              'EVIDENCE_FILE_TOO_LARGE',
            ),
          )

          return
        }

        next(
          new AppError(
            422,
            'Le fichier envoyé est invalide.',
            'INVALID_EVIDENCE_FILE',
          ),
        )

        return
      }

      next(error)
    },
  )
}