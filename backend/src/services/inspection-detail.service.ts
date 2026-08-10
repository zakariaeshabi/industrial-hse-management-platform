import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'

type InspectionStatus =
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'

type ChecklistStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'ARCHIVED'

type ResponseType =
  | 'YES_NO'
  | 'TEXT'
  | 'NUMBER'
  | 'SINGLE_CHOICE'
  | 'MULTIPLE_CHOICE'

interface UserAccessRow extends RowDataPacket {
  roleCode: string
}

interface InspectionDetailRow extends RowDataPacket {
  id: number
  reference: string
  title: string
  description: string | null
  area: string | null
  scheduledAt: Date
  startedAt: Date | null
  completedAt: Date | null
  status: InspectionStatus
  complianceScore: string | null
  generalObservation: string | null
  signatureName: string | null
  signaturePath: string | null
  signedAt: Date | null
  cancellationReason: string | null
  isOverdue: number

  checklistId: number
  checklistReference: string
  checklistTitle: string
  checklistVersionNumber: number
  checklistStatus: ChecklistStatus

  categoryId: number
  categoryCode: string
  categoryName: string

  siteId: number
  siteCode: string
  siteName: string
  siteLocation: string | null

  inspectorId: number
  inspectorEmployeeNumber: string
  inspectorFirstName: string
  inspectorLastName: string
  inspectorEmail: string

  plannedById: number
  plannedByFirstName: string
  plannedByLastName: string

  createdAt: Date
  updatedAt: Date
}

interface QuestionAnswerRow extends RowDataPacket {
  questionId: number
  sectionName: string | null
  questionText: string
  helpText: string | null
  responseType: ResponseType
  isRequired: number
  isCritical: number
  expectedValue: string | null
  weight: string
  sortOrder: number

  answerId: number | null
  responseBoolean: number | null
  responseText: string | null
  responseNumber: string | null
  selectedOptionId: number | null
  answerIsCompliant: number | null
  comment: string | null
  answeredById: number | null
  answeredByFirstName: string | null
  answeredByLastName: string | null
  answeredAt: Date | null
}

interface QuestionOptionRow extends RowDataPacket {
  id: number
  questionId: number
  label: string
  optionValue: string
  isCompliant: number | null
  sortOrder: number
}

interface SelectedMultipleOptionRow extends RowDataPacket {
  questionId: number
  optionId: number
}

export async function getInspectionDetail(
  inspectionId: number,
  currentUserId: number,
) {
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
    await databasePool.execute<InspectionDetailRow[]>(
      `
        SELECT
          inspection.id,
          inspection.reference,
          inspection.title,
          inspection.description,
          inspection.area,
          inspection.scheduled_at AS scheduledAt,
          inspection.started_at AS startedAt,
          inspection.completed_at AS completedAt,
          inspection.status,
          inspection.compliance_score AS complianceScore,
          inspection.general_observation AS generalObservation,
          inspection.signature_name AS signatureName,
          inspection.signature_path AS signaturePath,
          inspection.signed_at AS signedAt,
          inspection.cancellation_reason AS cancellationReason,

          CASE
            WHEN inspection.status IN (
              'PLANNED',
              'IN_PROGRESS'
            )
            AND inspection.scheduled_at < CURRENT_TIMESTAMP
            THEN 1
            ELSE 0
          END AS isOverdue,

          checklist.id AS checklistId,
          checklist.reference AS checklistReference,
          checklist.title AS checklistTitle,
          checklist.version_number AS checklistVersionNumber,
          checklist.status AS checklistStatus,

          category.id AS categoryId,
          category.code AS categoryCode,
          category.name AS categoryName,

          site.id AS siteId,
          site.code AS siteCode,
          site.name AS siteName,
          site.location AS siteLocation,

          inspector.id AS inspectorId,
          inspector.employee_number AS inspectorEmployeeNumber,
          inspector.first_name AS inspectorFirstName,
          inspector.last_name AS inspectorLastName,
          inspector.email AS inspectorEmail,

          planner.id AS plannedById,
          planner.first_name AS plannedByFirstName,
          planner.last_name AS plannedByLastName,

          inspection.created_at AS createdAt,
          inspection.updated_at AS updatedAt
        FROM inspections AS inspection
        INNER JOIN checklists AS checklist
          ON checklist.id = inspection.checklist_id
        INNER JOIN checklist_categories AS category
          ON category.id = checklist.category_id
        INNER JOIN sites AS site
          ON site.id = inspection.site_id
        INNER JOIN users AS inspector
          ON inspector.id = inspection.inspector_id
        INNER JOIN users AS planner
          ON planner.id = inspection.planned_by
        WHERE inspection.id = ?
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
      'Vous ne pouvez pas consulter cette inspection.',
      'INSPECTION_ACCESS_DENIED',
    )
  }

  const [questionRows] =
    await databasePool.execute<QuestionAnswerRow[]>(
      `
        SELECT
          question.id AS questionId,
          question.section_name AS sectionName,
          question.question_text AS questionText,
          question.help_text AS helpText,
          question.response_type AS responseType,
          question.is_required AS isRequired,
          question.is_critical AS isCritical,
          question.expected_value AS expectedValue,
          question.weight,
          question.sort_order AS sortOrder,

          answer.id AS answerId,
          answer.response_boolean AS responseBoolean,
          answer.response_text AS responseText,
          answer.response_number AS responseNumber,
          answer.selected_option_id AS selectedOptionId,
          answer.is_compliant AS answerIsCompliant,
          answer.comment,
          answer.answered_by AS answeredById,
          answerer.first_name AS answeredByFirstName,
          answerer.last_name AS answeredByLastName,
          answer.answered_at AS answeredAt
        FROM checklist_questions AS question
        LEFT JOIN inspection_answers AS answer
          ON answer.question_id = question.id
          AND answer.inspection_id = ?
        LEFT JOIN users AS answerer
          ON answerer.id = answer.answered_by
        WHERE question.checklist_id = ?
        ORDER BY
          question.sort_order ASC,
          question.id ASC
      `,
      [
        inspectionId,
        inspection.checklistId,
      ],
    )

  const [optionRows] =
    await databasePool.execute<QuestionOptionRow[]>(
      `
        SELECT
          option_item.id,
          option_item.question_id AS questionId,
          option_item.label,
          option_item.option_value AS optionValue,
          option_item.is_compliant AS isCompliant,
          option_item.sort_order AS sortOrder
        FROM question_options AS option_item
        INNER JOIN checklist_questions AS question
          ON question.id = option_item.question_id
        WHERE question.checklist_id = ?
        ORDER BY
          option_item.question_id ASC,
          option_item.sort_order ASC,
          option_item.id ASC
      `,
      [inspection.checklistId],
    )

  const [selectedMultipleOptionRows] =
    await databasePool.execute<
      SelectedMultipleOptionRow[]
    >(
      `
        SELECT
          answer.question_id AS questionId,
          selected_option.option_id AS optionId
        FROM inspection_answers AS answer
        INNER JOIN inspection_answer_options AS selected_option
          ON selected_option.answer_id = answer.id
        WHERE answer.inspection_id = ?
        ORDER BY selected_option.option_id ASC
      `,
      [inspectionId],
    )

  const optionsByQuestion = new Map<
    number,
    Array<{
      id: number
      label: string
      value: string
      isCompliant: boolean | null
      sortOrder: number
    }>
  >()

  for (const option of optionRows) {
    const questionOptions =
      optionsByQuestion.get(option.questionId) ?? []

    questionOptions.push({
      id: option.id,
      label: option.label,
      value: option.optionValue,
      isCompliant:
        option.isCompliant === null
          ? null
          : Boolean(option.isCompliant),
      sortOrder: option.sortOrder,
    })

    optionsByQuestion.set(
      option.questionId,
      questionOptions,
    )
  }

  const selectedOptionsByQuestion =
    new Map<number, number[]>()

  for (const selectedOption of selectedMultipleOptionRows) {
    const selectedOptionIds =
      selectedOptionsByQuestion.get(
        selectedOption.questionId,
      ) ?? []

    selectedOptionIds.push(selectedOption.optionId)

    selectedOptionsByQuestion.set(
      selectedOption.questionId,
      selectedOptionIds,
    )
  }

  const questions = questionRows.map((question) => ({
    id: question.questionId,
    sectionName: question.sectionName,
    questionText: question.questionText,
    helpText: question.helpText,
    responseType: question.responseType,
    isRequired: Boolean(question.isRequired),
    isCritical: Boolean(question.isCritical),
    expectedValue: question.expectedValue,
    weight: Number(question.weight),
    sortOrder: question.sortOrder,
    options:
      optionsByQuestion.get(question.questionId) ?? [],
    answer:
      question.answerId === null
        ? null
        : {
            id: question.answerId,
            responseBoolean:
              question.responseBoolean === null
                ? null
                : Boolean(question.responseBoolean),
            responseText: question.responseText,
            responseNumber:
              question.responseNumber === null
                ? null
                : Number(question.responseNumber),
            selectedOptionId:
              question.selectedOptionId,
            selectedOptionIds:
              selectedOptionsByQuestion.get(
                question.questionId,
              ) ?? [],
            isCompliant:
              question.answerIsCompliant === null
                ? null
                : Boolean(
                    question.answerIsCompliant,
                  ),
            comment: question.comment,
            answeredBy:
              question.answeredById === null
                ? null
                : {
                    id: question.answeredById,
                    firstName:
                      question.answeredByFirstName,
                    lastName:
                      question.answeredByLastName,
                  },
            answeredAt: question.answeredAt,
          },
  }))

  const requiredQuestions = questions.filter(
    (question) => question.isRequired,
  )

  const answeredQuestions = questions.filter(
    (question) => question.answer !== null,
  )

  const answeredRequiredQuestions =
    requiredQuestions.filter(
      (question) => question.answer !== null,
    )

  return {
    id: inspection.id,
    reference: inspection.reference,
    title: inspection.title,
    description: inspection.description,
    area: inspection.area,
    scheduledAt: inspection.scheduledAt,
    startedAt: inspection.startedAt,
    completedAt: inspection.completedAt,
    status: inspection.status,
    complianceScore:
      inspection.complianceScore === null
        ? null
        : Number(inspection.complianceScore),
    generalObservation:
      inspection.generalObservation,
    signatureName: inspection.signatureName,
    signaturePath: inspection.signaturePath,
    signedAt: inspection.signedAt,
    cancellationReason:
      inspection.cancellationReason,
    isOverdue: Boolean(inspection.isOverdue),

    checklist: {
      id: inspection.checklistId,
      reference: inspection.checklistReference,
      title: inspection.checklistTitle,
      versionNumber:
        inspection.checklistVersionNumber,
      status: inspection.checklistStatus,
      category: {
        id: inspection.categoryId,
        code: inspection.categoryCode,
        name: inspection.categoryName,
      },
    },

    site: {
      id: inspection.siteId,
      code: inspection.siteCode,
      name: inspection.siteName,
      location: inspection.siteLocation,
    },

    inspector: {
      id: inspection.inspectorId,
      employeeNumber:
        inspection.inspectorEmployeeNumber,
      firstName: inspection.inspectorFirstName,
      lastName: inspection.inspectorLastName,
      email: inspection.inspectorEmail,
    },

    plannedBy: {
      id: inspection.plannedById,
      firstName: inspection.plannedByFirstName,
      lastName: inspection.plannedByLastName,
    },

    progress: {
      totalQuestions: questions.length,
      answeredQuestions: answeredQuestions.length,
      requiredQuestions: requiredQuestions.length,
      answeredRequiredQuestions:
        answeredRequiredQuestions.length,
    },

    questions,
    createdAt: inspection.createdAt,
    updatedAt: inspection.updatedAt,
  }
}