export type ChecklistStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'ARCHIVED'

export type ChecklistResponseType =
  | 'YES_NO'
  | 'TEXT'
  | 'NUMBER'
  | 'SINGLE_CHOICE'
  | 'MULTIPLE_CHOICE'

export interface ChecklistCategory {
  id: number
  code: string
  name: string
  description: string | null
}

export interface ChecklistUserSummary {
  id: number
  firstName: string
  lastName: string
}

export interface ChecklistListItem {
  id: number
  reference: string
  title: string
  description: string | null
  versionNumber: number
  status: ChecklistStatus
  estimatedDurationMinutes: number | null
  questionCount: number
  publishedAt: string | null
  createdAt: string
  updatedAt: string

  category: {
    code: string
    name: string
  }

  createdBy: ChecklistUserSummary
  approvedBy: ChecklistUserSummary | null
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasPreviousPage: boolean
  hasNextPage: boolean
}

export interface ChecklistFilters {
  page: number
  limit: number
  search?: string
  status: ChecklistStatus | 'all'
  category?: string
}

export interface ChecklistListResult {
  checklists: ChecklistListItem[]
  pagination: Pagination
}

export interface ChecklistCategoriesResult {
  categories: ChecklistCategory[]
}

export interface ChecklistQuestionOptionInput {
  label: string
  optionValue: string
  isCompliant?: boolean | null
}

export interface CreateChecklistQuestionInput {
  sectionName?: string
  questionText: string
  helpText?: string
  responseType: ChecklistResponseType
  isRequired: boolean
  isCritical: boolean
  expectedValue?: string
  weight: number
  options: ChecklistQuestionOptionInput[]
}

export interface CreateChecklistInput {
  reference: string
  title: string
  description?: string
  categoryCode: string
  estimatedDurationMinutes?: number
  questions: CreateChecklistQuestionInput[]
}

export interface ChecklistOptionDetail {
  id: number
  label: string
  optionValue: string
  isCompliant: boolean | null
  sortOrder: number
}

export interface ChecklistQuestionDetail {
  id: number
  sectionName: string | null
  questionText: string
  helpText: string | null
  responseType: ChecklistResponseType
  isRequired: boolean
  isCritical: boolean
  expectedValue: string | null
  weight: number
  sortOrder: number
  options: ChecklistOptionDetail[]
}

export interface ChecklistDetail {
  id: number
  reference: string
  title: string
  description: string | null
  versionNumber: number
  status: ChecklistStatus
  estimatedDurationMinutes: number | null
  publishedAt: string | null
  createdAt: string
  updatedAt: string

  category: {
    code: string
    name: string
  }

  createdBy: ChecklistUserSummary
  approvedBy: ChecklistUserSummary | null
  questions: ChecklistQuestionDetail[]
}

export interface ChecklistDetailResult {
  checklist: ChecklistDetail
}