import { z } from 'zod'

function formatDate(
  date: Date,
): string {
  const year =
    date.getFullYear()

  const month = String(
    date.getMonth() + 1,
  ).padStart(2, '0')

  const day = String(
    date.getDate(),
  ).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getDefaultFromDate(): string {
  const date = new Date()

  date.setDate(1)

  date.setMonth(
    date.getMonth() - 11,
  )

  return formatDate(date)
}

function getDefaultToDate(): string {
  return formatDate(new Date())
}

function isValidDate(
  value: string,
): boolean {
  const parts = value.split('-')

  if (parts.length !== 3) {
    return false
  }

  const year = Number(parts[0])
  const month = Number(parts[1])
  const day = Number(parts[2])

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    return false
  }

  const date = new Date(
    Date.UTC(
      year,
      month - 1,
      day,
    ),
  )

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() ===
      month - 1 &&
    date.getUTCDate() === day
  )
}

const dateSchema = z
  .string()
  .trim()
  .regex(
    /^\d{4}-\d{2}-\d{2}$/,
    'La date doit respecter le format AAAA-MM-JJ.',
  )
  .refine(
    isValidDate,
    'La date est invalide.',
  )

export const reportOverviewQuerySchema =
  z
    .object({
      from: dateSchema.default(
        getDefaultFromDate(),
      ),

      to: dateSchema.default(
        getDefaultToDate(),
      ),
    })
    .strict()
    .refine(
      (query) =>
        query.from <= query.to,
      {
        path: ['to'],
        message:
          'La date de fin doit être postérieure ou égale à la date de début.',
      },
    )
    .refine(
      (query) => {
        const start = new Date(
          `${query.from}T00:00:00Z`,
        )

        const end = new Date(
          `${query.to}T00:00:00Z`,
        )

        const difference =
          end.getTime() -
          start.getTime()

        const maximumDuration =
          366 *
          2 *
          24 *
          60 *
          60 *
          1000

        return (
          difference <=
          maximumDuration
        )
      },
      {
        path: ['to'],
        message:
          'La période maximale autorisée est de deux ans.',
      },
    )

export type ReportOverviewQuery =
  z.infer<
    typeof reportOverviewQuerySchema
  >