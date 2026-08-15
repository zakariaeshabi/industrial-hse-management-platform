import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { getReportOverview } from '../services/report.service'
import type {
  ReportOverviewQuery,
} from '../validators/report.validator'

export async function getReportOverviewController(
  _request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query =
      response.locals
        .validatedQuery as ReportOverviewQuery

    const report =
      await getReportOverview(query)

    response.status(200).json({
      success: true,
      data: {
        report,
      },
    })
  } catch (error) {
    next(error)
  }
}