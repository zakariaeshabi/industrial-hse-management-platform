import type {
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type { SaveInspectionAnswerBody } from '../validators/inspection.validator'

type InspectionStatus =
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'

type ResponseType =
  | 'YES_NO'
  | 'TEXT'
  | 'NUMBER'
  | 'SINGLE_CHOICE'
  | 'MULTIPLE_CHOICE'

interface InspectionContextRow extends RowDataPacket {
  id: number
  status: InspectionStatus
  inspectorId: number
  checklistId: number
}

interface QuestionRow extends RowDataPacket {
  id: number
  responseType: ResponseType
  expectedValue: string | null
}

interface OptionRow extends RowDataPacket {
  id: number
  isCompliant: number | null
}

interface SavedAnswerRow extends RowDataPacket {
  id: number
  inspectionId: number
  questionId: number
  responseBoolean: number | null
  responseText: string | null
  responseNumber: string | null
  selectedOptionId: number | null
  isCompliant: number | null
  comment: string | null
  answeredBy: number | null
  answeredAt: Date | null
}

function parseExpectedBoolean(
  value: string | null,
): boolean | null {
  if (value === null) {
    return null
  }

  const normalized = value
    .trim()
    .toLowerCase()

  if (
    ['true', '1', 'yes', 'oui'].includes(normalized)
  ) {
    return true
  }

  if (
    ['false', '0', 'no', 'non'].includes(normalized)
  ) {
    return false
  }

  return null
}

function answerTypeError(
  message: string,
): AppError {
  return new AppError(
    422,
    message,
    'ANSWER_TYPE_MISMATCH',
  )
}

export async function saveInspectionAnswer(
  inspectionId: number,
  questionId: number,
  input: SaveInspectionAnswerBody,
  currentUserId: number,
) {
  const connection = await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [inspectionRows] =
      await connection.execute<InspectionContextRow[]>(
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
        'Seul l’inspecteur affecté peut répondre.',
        'NOT_ASSIGNED_INSPECTOR',
      )
    }

    if (inspection.status !== 'IN_PROGRESS') {
      throw new AppError(
        409,
        'Les réponses nécessitent une inspection en cours.',
        'INSPECTION_NOT_IN_PROGRESS',
      )
    }

    const [questionRows] =
      await connection.execute<QuestionRow[]>(
        `
          SELECT
            id,
            response_type AS responseType,
            expected_value AS expectedValue
          FROM checklist_questions
          WHERE id = ?
            AND checklist_id = ?
          LIMIT 1
        `,
        [
          questionId,
          inspection.checklistId,
        ],
      )

    const question = questionRows[0]

    if (!question) {
      throw new AppError(
        404,
        'Cette question n’appartient pas à la checklist.',
        'QUESTION_NOT_IN_CHECKLIST',
      )
    }

    let responseBoolean: number | null = null
    let responseText: string | null = null
    let responseNumber: number | null = null
    let selectedOptionId: number | null = null
    let selectedOptionIds: number[] = []
    let isCompliant: number | null = null

    switch (question.responseType) {
      case 'YES_NO': {
        if (
          typeof input.responseBoolean !== 'boolean'
        ) {
          throw answerTypeError(
            'Une réponse oui/non est obligatoire.',
          )
        }

        responseBoolean =
          input.responseBoolean ? 1 : 0

        const expectedBoolean =
          parseExpectedBoolean(
            question.expectedValue,
          )

        if (expectedBoolean !== null) {
          isCompliant =
            input.responseBoolean === expectedBoolean
              ? 1
              : 0
        }

        break
      }

      case 'TEXT': {
        if (!input.responseText?.trim()) {
          throw answerTypeError(
            'Une réponse textuelle est obligatoire.',
          )
        }

        responseText = input.responseText.trim()
        break
      }

      case 'NUMBER': {
        if (
          typeof input.responseNumber !== 'number'
        ) {
          throw answerTypeError(
            'Une réponse numérique est obligatoire.',
          )
        }

        responseNumber = input.responseNumber

        if (question.expectedValue !== null) {
          const expectedNumber = Number(
            question.expectedValue,
          )

          if (Number.isFinite(expectedNumber)) {
            isCompliant =
              responseNumber === expectedNumber
                ? 1
                : 0
          }
        }

        break
      }

      case 'SINGLE_CHOICE': {
        if (!input.selectedOptionId) {
          throw answerTypeError(
            'Une option doit être sélectionnée.',
          )
        }

        const [optionRows] =
          await connection.execute<OptionRow[]>(
            `
              SELECT
                id,
                is_compliant AS isCompliant
              FROM question_options
              WHERE id = ?
                AND question_id = ?
              LIMIT 1
            `,
            [
              input.selectedOptionId,
              questionId,
            ],
          )

        const option = optionRows[0]

        if (!option) {
          throw new AppError(
            422,
            'L’option sélectionnée est invalide.',
            'OPTION_NOT_IN_QUESTION',
          )
        }

        selectedOptionId = option.id
        isCompliant = option.isCompliant
        break
      }

      case 'MULTIPLE_CHOICE': {
        selectedOptionIds =
          input.selectedOptionIds ?? []

        if (selectedOptionIds.length === 0) {
          throw answerTypeError(
            'Au moins une option doit être sélectionnée.',
          )
        }

        const placeholders =
          selectedOptionIds
            .map(() => '?')
            .join(', ')

        const [optionRows] =
          await connection.execute<OptionRow[]>(
            `
              SELECT
                id,
                is_compliant AS isCompliant
              FROM question_options
              WHERE question_id = ?
                AND id IN (${placeholders})
            `,
            [
              questionId,
              ...selectedOptionIds,
            ],
          )

        if (
          optionRows.length !==
          selectedOptionIds.length
        ) {
          throw new AppError(
            422,
            'Une ou plusieurs options sont invalides.',
            'OPTION_NOT_IN_QUESTION',
          )
        }

        if (
          optionRows.some(
            (option) =>
              option.isCompliant === 0,
          )
        ) {
          isCompliant = 0
        } else if (
          optionRows.every(
            (option) =>
              option.isCompliant === 1,
          )
        ) {
          isCompliant = 1
        }

        break
      }
    }

    const [insertResult] =
      await connection.execute<ResultSetHeader>(
        `
          INSERT INTO inspection_answers (
            inspection_id,
            question_id,
            response_boolean,
            response_text,
            response_number,
            selected_option_id,
            is_compliant,
            comment,
            answered_by,
            answered_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
          ON DUPLICATE KEY UPDATE
            id = LAST_INSERT_ID(id),
            response_boolean =
              VALUES(response_boolean),
            response_text =
              VALUES(response_text),
            response_number =
              VALUES(response_number),
            selected_option_id =
              VALUES(selected_option_id),
            is_compliant =
              VALUES(is_compliant),
            comment = VALUES(comment),
            answered_by = VALUES(answered_by),
            answered_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        `,
        [
          inspectionId,
          questionId,
          responseBoolean,
          responseText,
          responseNumber,
          selectedOptionId,
          isCompliant,
          input.comment?.trim() || null,
          currentUserId,
        ],
      )

    const answerId = insertResult.insertId

    await connection.execute(
      `
        DELETE FROM inspection_answer_options
        WHERE answer_id = ?
      `,
      [answerId],
    )

    if (selectedOptionIds.length > 0) {
      const valuePlaceholders =
        selectedOptionIds
          .map(() => '(?, ?)')
          .join(', ')

      const optionParameters =
        selectedOptionIds.flatMap(
          (optionId) => [
            answerId,
            optionId,
          ],
        )

      await connection.execute(
        `
          INSERT INTO inspection_answer_options (
            answer_id,
            option_id
          )
          VALUES ${valuePlaceholders}
        `,
        optionParameters,
      )
    }

    const [savedRows] =
      await connection.execute<SavedAnswerRow[]>(
        `
          SELECT
            id,
            inspection_id AS inspectionId,
            question_id AS questionId,
            response_boolean AS responseBoolean,
            response_text AS responseText,
            response_number AS responseNumber,
            selected_option_id AS selectedOptionId,
            is_compliant AS isCompliant,
            comment,
            answered_by AS answeredBy,
            answered_at AS answeredAt
          FROM inspection_answers
          WHERE id = ?
          LIMIT 1
        `,
        [answerId],
      )

    const savedAnswer = savedRows[0]

    if (!savedAnswer) {
      throw new Error(
        'Impossible de récupérer la réponse enregistrée.',
      )
    }

    await connection.commit()

    return {
      id: savedAnswer.id,
      inspectionId: savedAnswer.inspectionId,
      questionId: savedAnswer.questionId,
      responseBoolean:
        savedAnswer.responseBoolean === null
          ? null
          : Boolean(savedAnswer.responseBoolean),
      responseText: savedAnswer.responseText,
      responseNumber:
        savedAnswer.responseNumber === null
          ? null
          : Number(savedAnswer.responseNumber),
      selectedOptionId:
        savedAnswer.selectedOptionId,
      selectedOptionIds,
      isCompliant:
        savedAnswer.isCompliant === null
          ? null
          : Boolean(savedAnswer.isCompliant),
      comment: savedAnswer.comment,
      answeredBy: savedAnswer.answeredBy,
      answeredAt: savedAnswer.answeredAt,
    }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}