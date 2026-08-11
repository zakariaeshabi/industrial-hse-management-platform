import type {
  ChecklistResponseType,
  ChecklistStatus,
} from './checklist'

export type InspectionStatus =
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'

export interface InspectionFilters {
  page: number
  limit: number
  search?: string
  status: InspectionStatus | 'all'
  siteId?: number
  inspectorId?: number
}

export interface InspectionListItem {
  id: number
  reference: string
  title: string
  description: string | null
  area: string | null
  scheduledAt: string
  startedAt: string | null
  completedAt: string | null
  status: InspectionStatus
  complianceScore: number | null
  isOverdue: boolean

  checklist: {
    id: number
    reference: string
    title: string
  }

  site: {
    id: number
    code: string
    name: string
  }

  inspector: {
    id: number
    firstName: string
    lastName: string
  }

  createdAt: string
  updatedAt: string
}

export interface InspectionPagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasPreviousPage: boolean
  hasNextPage: boolean
}

export interface InspectionListResult {
  inspections: InspectionListItem[]
  pagination: InspectionPagination
}

export interface InspectionQuestionOption {
  id: number
  label: string
  value: string
  isCompliant: boolean | null
  sortOrder: number
}

export interface InspectionAnswer {
  id: number
  responseBoolean: boolean | null
  responseText: string | null
  responseNumber: number | null
  selectedOptionId: number | null
  selectedOptionIds: number[]
  isCompliant: boolean | null
  comment: string | null

  answeredBy: {
    id: number
    firstName: string
    lastName: string
  } | null

  answeredAt: string | null
}

export interface InspectionQuestion {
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
  options: InspectionQuestionOption[]
  answer: InspectionAnswer | null
}

export interface InspectionDetail {
  id: number
  reference: string
  title: string
  description: string | null
  area: string | null
  scheduledAt: string
  startedAt: string | null
  completedAt: string | null
  status: InspectionStatus
  complianceScore: number | null
  generalObservation: string | null
  signatureName: string | null
  signaturePath: string | null
  signedAt: string | null
  cancellationReason: string | null
  isOverdue: boolean

  checklist: {
    id: number
    reference: string
    title: string
    versionNumber: number
    status: ChecklistStatus

    category: {
      id: number
      code: string
      name: string
    }
  }

  site: {
    id: number
    code: string
    name: string
    location: string | null
  }

  inspector: {
    id: number
    employeeNumber: string
    firstName: string
    lastName: string
    email: string
  }

  plannedBy: {
    id: number
    firstName: string
    lastName: string
  }

  progress: {
    totalQuestions: number
    answeredQuestions: number
    requiredQuestions: number
    answeredRequiredQuestions: number
  }

  questions: InspectionQuestion[]
  createdAt: string
  updatedAt: string
}

export interface InspectionDetailResult {
  inspection: InspectionDetail
}

export interface InspectionUserOption {
  id: number
  employeeNumber: string
  firstName: string
  lastName: string
  email: string
  jobTitle: string | null
  department: string | null
  isActive: boolean

  role: {
    code: string
    name: string
  }

  site: {
    code: string
    name: string
  }
}

export interface InspectionUsersResult {
  users: InspectionUserOption[]
  pagination: InspectionPagination
}

export interface CreateInspectionInput {
  reference: string
  title: string
  description?: string
  checklistId: number
  siteId: number
  area?: string
  scheduledAt: string
  inspectorId: number
}