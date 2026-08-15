import type { ApiResponse } from '../types/auth'
import type {
  ReportFilters,
  ReportOverview,
} from '../types/report'
import { api } from './api'

interface ReportOverviewResponseData {
  report: ReportOverview
}

export async function fetchReportOverview(
  filters: ReportFilters,
): Promise<ReportOverview> {
  const response = await api.get<
    ApiResponse<ReportOverviewResponseData>
  >('/reports/overview', {
    params: filters,
  })

  return response.data.data.report
}