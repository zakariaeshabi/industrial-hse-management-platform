import type {
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type { CreateChecklistBody } from '../validators/checklist.validator'

interface CategoryRow extends RowDataPacket {
  id: number
  code: string
  name: string
}

interface ExistingChecklistRow extends RowDataPacket {
  id: number
}

function isDuplicateEntryError(
  error: unknown,
): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'ER_DUP_ENTRY'
  )
}

export async function createChecklist(
  input: CreateChecklistBody,
  creatorId: number,
) {
  const connection =
    await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [categoryRows] =
      await connection.execute<CategoryRow[]>(
        `
          SELECT id, code, name
          FROM checklist_categories
          WHERE code = ?
            AND is_active = 1
          LIMIT 1
        `,
        [input.categoryCode],
      )

    const category = categoryRows[0]

    if (!category) {
      throw new AppError(
        422,
        'La catégorie sélectionnée est introuvable.',
        'CHECKLIST_CATEGORY_NOT_FOUND',
      )
    }

    const [existingRows] =
      await connection.execute<
        ExistingChecklistRow[]
      >(
        `
          SELECT id
          FROM checklists
          WHERE reference = ?
          LIMIT 1
        `,
        [input.reference],
      )

    if (existingRows[0]) {
      throw new AppError(
        409,
        'Cette référence de checklist existe déjà.',
        'CHECKLIST_REFERENCE_ALREADY_USED',
      )
    }

    const [checklistResult] =
      await connection.execute<ResultSetHeader>(
        `
          INSERT INTO checklists (
            reference,
            title,
            description,
            category_id,
            version_number,
            status,
            estimated_duration_minutes,
            created_by
          )
          VALUES (?, ?, ?, ?, 1, 'DRAFT', ?, ?)
        `,
        [
          input.reference,
          input.title,
          input.description || null,
          category.id,
          input.estimatedDurationMinutes ?? null,
          creatorId,
        ],
      )

    const checklistId =
      checklistResult.insertId

    for (
      const [
        questionIndex,
        question,
      ] of input.questions.entries()
    ) {
      const [questionResult] =
        await connection.execute<ResultSetHeader>(
          `
            INSERT INTO checklist_questions (
              checklist_id,
              section_name,
              question_text,
              help_text,
              response_type,
              is_required,
              is_critical,
              expected_value,
              weight,
              sort_order
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
          [
            checklistId,
            question.sectionName || null,
            question.questionText,
            question.helpText || null,
            question.responseType,
            question.isRequired ? 1 : 0,
            question.isCritical ? 1 : 0,
            question.expectedValue || null,
            question.weight,
            questionIndex + 1,
          ],
        )

      const questionId =
        questionResult.insertId

      for (
        const [
          optionIndex,
          option,
        ] of question.options.entries()
      ) {
        await connection.execute(
          `
            INSERT INTO question_options (
              question_id,
              label,
              option_value,
              is_compliant,
              sort_order
            )
            VALUES (?, ?, ?, ?, ?)
          `,
          [
            questionId,
            option.label,
            option.optionValue,
            option.isCompliant == null
              ? null
              : option.isCompliant
                ? 1
                : 0,
            optionIndex + 1,
          ],
        )
      }
    }

    await connection.commit()

    return {
      id: checklistId,
      reference: input.reference,
      title: input.title,
      description: input.description || null,
      versionNumber: 1,
      status: 'DRAFT' as const,
      estimatedDurationMinutes:
        input.estimatedDurationMinutes ?? null,
      questionCount: input.questions.length,
      category: {
        code: category.code,
        name: category.name,
      },
      createdById: creatorId,
    }
  } catch (error) {
    await connection.rollback()

    if (isDuplicateEntryError(error)) {
      throw new AppError(
        409,
        'Cette référence de checklist existe déjà.',
        'CHECKLIST_REFERENCE_ALREADY_USED',
      )
    }

    throw error
  } finally {
    connection.release()
  }
}