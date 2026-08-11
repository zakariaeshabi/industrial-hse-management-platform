import { api } from './api'
import type {
  ApiResponse,
} from '../types/auth'
import type {
  DashboardSummary,
} from '../types/dashboard'

interface DashboardSummaryResponseData {
  summary: DashboardSummary
}

export async function fetchDashboardSummary():
  Promise<DashboardSummary> {
  const response = await api.get<
    ApiResponse<DashboardSummaryResponseData>
  >('/dashboard/summary')

  return response.data.data.summary
}