import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'

interface ChecklistDetailRow extends RowDataPacket {
  id: number
  reference: string
  title: string
  description: string | null
  version_number: number
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  estimated_duration_minutes: number | null
  published_at: Date | string | null
  created_at: Date | string
  updated_at: Date | string
  category_code: string
  category_name: string
  creator_id: number
  creator_first_name: string
  creator_last_name: string
  approver_id: number | null
  approver_first_name: string | null
  approver_last_name: string | null
}

interface QuestionRow extends RowDataPacket {
  id: number
  section_name: string | null
  question_text: string
  help_text: string | null
  response_type:
    | 'YES_NO'
    | 'TEXT'
    | 'NUMBER'
    | 'SINGLE_CHOICE'
    | 'MULTIPLE_CHOICE'
  is_required: number
  is_critical: number
  expected_value: string | null
  weight: number | string
  sort_order: number
}

interface OptionRow extends RowDataPacket {
  id: number
  question_id: number
  label: string
  option_value: string
  is_compliant: number | null
  sort_order: number
}

interface ChecklistOption {
  id: number
  label: string
  optionValue: string
  isCompliant: boolean | null
  sortOrder: number
}

export async function getChecklistDetail(
  checklistId: number,
) {
  const [checklistRows] =
    await databasePool.execute<
      ChecklistDetailRow[]
    >(
      `
        SELECT
          checklist.id,
          checklist.reference,
          checklist.title,
          checklist.description,
          checklist.version_number,
          checklist.status,
          checklist.estimated_duration_minutes,
          checklist.published_at,
          checklist.created_at,
          checklist.updated_at,
          category.code AS category_code,
          category.name AS category_name,
          creator.id AS creator_id,
          creator.first_name AS creator_first_name,
          creator.last_name AS creator_last_name,
          approver.id AS approver_id,
          approver.first_name AS approver_first_name,
          approver.last_name AS approver_last_name
        FROM checklists AS checklist
        INNER JOIN checklist_categories AS category
          ON category.id = checklist.category_id
        INNER JOIN users AS creator
          ON creator.id = checklist.created_by
        LEFT JOIN users AS approver
          ON approver.id = checklist.approved_by
        WHERE checklist.id = ?
        LIMIT 1
      `,
      [checklistId],
    )

  const checklist = checklistRows[0]

  if (!checklist) {
    throw new AppError(
      404,
      'Checklist introuvable.',
      'CHECKLIST_NOT_FOUND',
    )
  }

  const [questionRows] =
    await databasePool.execute<QuestionRow[]>(
      `
        SELECT
          id,
          section_name,
          question_text,
          help_text,
          response_type,
          is_required,
          is_critical,
          expected_value,
          weight,
          sort_order
        FROM checklist_questions
        WHERE checklist_id = ?
        ORDER BY sort_order ASC, id ASC
      `,
      [checklistId],
    )

  const [optionRows] =
    await databasePool.execute<OptionRow[]>(
      `
        SELECT
          option_item.id,
          option_item.question_id,
          option_item.label,
          option_item.option_value,
          option_item.is_compliant,
          option_item.sort_order
        FROM question_options AS option_item
        INNER JOIN checklist_questions AS question
          ON question.id = option_item.question_id
        WHERE question.checklist_id = ?
        ORDER BY
          question.sort_order ASC,
          option_item.sort_order ASC,
          option_item.id ASC
      `,
      [checklistId],
    )

  const optionsByQuestionId =
    new Map<number, ChecklistOption[]>()

  for (const option of optionRows) {
    const questionOptions =
      optionsByQuestionId.get(
        option.question_id,
      ) ?? []

    questionOptions.push({
      id: option.id,
      label: option.label,
      optionValue: option.option_value,
      isCompliant:
        option.is_compliant === null
          ? null
          : Boolean(option.is_compliant),
      sortOrder: option.sort_order,
    })

    optionsByQuestionId.set(
      option.question_id,
      questionOptions,
    )
  }

  return {
    id: checklist.id,
    reference: checklist.reference,
    title: checklist.title,
    description: checklist.description,
    versionNumber: checklist.version_number,
    status: checklist.status,
    estimatedDurationMinutes:
      checklist.estimated_duration_minutes,
    publishedAt: checklist.published_at,
    createdAt: checklist.created_at,
    updatedAt: checklist.updated_at,
    category: {
      code: checklist.category_code,
      name: checklist.category_name,
    },
    createdBy: {
      id: checklist.creator_id,
      firstName: checklist.creator_first_name,
      lastName: checklist.creator_last_name,
    },
    approvedBy:
      checklist.approver_id === null
        ? null
        : {
            id: checklist.approver_id,
            firstName:
              checklist.approver_first_name,
            lastName:
              checklist.approver_last_name,
          },
    questions: questionRows.map(
      (question) => ({
        id: question.id,
        sectionName: question.section_name,
        questionText: question.question_text,
        helpText: question.help_text,
        responseType: question.response_type,
        isRequired: Boolean(
          question.is_required,
        ),
        isCritical: Boolean(
          question.is_critical,
        ),
        expectedValue:
          question.expected_value,
        weight: Number(question.weight),
        sortOrder: question.sort_order,
        options:
          optionsByQuestionId.get(
            question.id,
          ) ?? [],
      }),
    ),
  }
}