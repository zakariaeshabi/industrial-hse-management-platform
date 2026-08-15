import {
  Activity,
  AlertOctagon,
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileBarChart2,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  TriangleAlert,
} from 'lucide-react'
import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { fetchReportOverview } from '../services/report.service'
import type {
  ReportFilters,
  ReportOverview,
  ReportRiskLevel,
} from '../types/report'
import './ReportsPage.css'

const riskLabels: Record<
  ReportRiskLevel,
  string
> = {
  LOW: 'Faible',
  MODERATE: 'Modéré',
  HIGH: 'Élevé',
  CRITICAL: 'Critique',
}

const dateTimeFormatter =
  new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

const monthFormatter =
  new Intl.DateTimeFormat('fr-FR', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  })

function formatInputDate(
  date: Date,
): string {
  const year = date.getFullYear()
  const month = String(
    date.getMonth() + 1,
  ).padStart(2, '0')
  const day = String(
    date.getDate(),
  ).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function createDefaultFilters():
  ReportFilters {
  const to = new Date()
  const from = new Date(
    to.getFullYear(),
    to.getMonth() - 11,
    1,
  )

  return {
    from: formatInputDate(from),
    to: formatInputDate(to),
  }
}

function formatMonth(
  value: string,
): string {
  const parts = value.split('-')
  const year = Number(parts[0])
  const month = Number(parts[1])

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  ) {
    return value
  }

  return monthFormatter
    .format(
      new Date(
        Date.UTC(year, month - 1, 1),
      ),
    )
    .replace('.', '')
}

function formatGeneratedAt(
  value: string,
): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Date inconnue'
  }

  return dateTimeFormatter.format(date)
}

type CsvValue =
  | string
  | number
  | null
  | undefined

function escapeCsvValue(
  value: CsvValue,
): string {
  const text = String(value ?? '')

  return `"${text.replaceAll('"', '""')}"`
}

function downloadReportCsv(
  report: ReportOverview,
): void {
  const rows: CsvValue[][] = [
    ['Rapport HSE JFC2'],
    [
      'Période',
      report.period.from,
      report.period.to,
    ],
    [
      'Généré le',
      formatGeneratedAt(
        report.generatedAt,
      ),
    ],
    [],
    [
      'Module',
      'Total',
      'Terminé / clôturé',
      'À surveiller',
      'Indicateur',
    ],
    [
      'Inspections',
      report.summary.inspections.total,
      report.summary.inspections.completed,
      '',
      report.summary.inspections
        .averageComplianceScore === null
        ? ''
        : `${report.summary.inspections.averageComplianceScore}%`,
    ],
    [
      'Incidents',
      report.summary.incidents.total,
      report.summary.incidents.closed,
      report.summary.incidents.critical,
      'Incidents critiques',
    ],
    [
      'Non-conformités',
      report.summary.nonConformities.total,
      report.summary.nonConformities.closed,
      report.summary.nonConformities.overdue,
      `${report.summary.nonConformities.active} actives`,
    ],
    [
      'Actions correctives',
      report.summary.correctiveActions.total,
      report.summary.correctiveActions.completed,
      report.summary.correctiveActions.overdue,
      `${report.summary.correctiveActions.pendingVerification} en vérification`,
    ],
    [],
    [
      'Activité mensuelle',
    ],
    [
      'Mois',
      'Inspections',
      'Incidents',
      'Non-conformités',
      'Actions correctives',
    ],
    ...report.monthlyActivity.map(
      (item): CsvValue[] => [
        item.month,
        item.inspections,
        item.incidents,
        item.nonConformities,
        item.correctiveActions,
      ],
    ),
    [],
    [
      'Répartition des risques',
    ],
    [
      'Niveau',
      'Incidents',
      'Non-conformités',
    ],
    ...report.riskDistribution.map(
      (item): CsvValue[] => [
        riskLabels[item.riskLevel],
        item.incidents,
        item.nonConformities,
      ],
    ),
  ]

  const csvContent =
    '\uFEFF' +
    rows
      .map((row) =>
        row
          .map(escapeCsvValue)
          .join(';'),
      )
      .join('\r\n')

  const blob = new Blob(
    [csvContent],
    {
      type: 'text/csv;charset=utf-8',
    },
  )

  const url =
    URL.createObjectURL(blob)

  const link =
    document.createElement('a')

  link.href = url
  link.download =
    `rapport-hse-${report.period.from}-${report.period.to}.csv`

  document.body.appendChild(link)
  link.click()
  link.remove()

  URL.revokeObjectURL(url)
}

export function ReportsPage() {
  const initialFilters = useMemo(
  () => createDefaultFilters(),
  [],
)

  const [
    draftFilters,
    setDraftFilters,
  ] = useState<ReportFilters>(
    initialFilters,
  )

  const [filters, setFilters] =
    useState<ReportFilters>(
      initialFilters,
    )

  const [report, setReport] =
    useState<ReportOverview | null>(
      null,
    )

  const [isLoading, setIsLoading] =
    useState(true)

  const [
    errorMessage,
    setErrorMessage,
  ] = useState<string | null>(null)

  const [refreshKey, setRefreshKey] =
    useState(0)

  useEffect(() => {
    let cancelled = false

    fetchReportOverview(filters)
      .then((data) => {
        if (cancelled) return

        setReport(data)
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        console.error(
          'Chargement du rapport impossible :',
          error,
        )

        if (!cancelled) {
          setErrorMessage(
            'Impossible de charger les données du rapport.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [filters, refreshKey])

  const monthlyData = useMemo(
    () =>
      report?.monthlyActivity.map(
        (item) => ({
          ...item,
          label: formatMonth(
            item.month,
          ),
        }),
      ) ?? [],
    [report],
  )

  const riskData = useMemo(
    () =>
      report?.riskDistribution.map(
        (item) => ({
          ...item,
          label:
            riskLabels[
              item.riskLevel
            ],
        }),
      ) ?? [],
    [report],
  )

  const handleSubmit = (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    if (
      !draftFilters.from ||
      !draftFilters.to
    ) {
      setErrorMessage(
        'Les deux dates sont obligatoires.',
      )
      return
    }

    if (
      draftFilters.from >
      draftFilters.to
    ) {
      setErrorMessage(
        'La date de début doit précéder la date de fin.',
      )
      return
    }

    setErrorMessage(null)
    setIsLoading(true)
    setFilters({
      ...draftFilters,
    })
  }

  const handleReset = () => {
    const defaults =
      createDefaultFilters()

    setDraftFilters(defaults)
    setFilters(defaults)
    setErrorMessage(null)
    setIsLoading(true)
  }

  const handleRefresh = () => {
    setIsLoading(true)
    setErrorMessage(null)

    setRefreshKey(
      (current) => current + 1,
    )
  }

  return (
    <main className="reports-page">
      <header className="reports-header">
        <div>
          <p className="reports-header__eyebrow">
            Analyse et pilotage HSE
          </p>

          <h1>Rapports et indicateurs</h1>

          <span>
            Analysez l’activité, les risques
            et l’avancement des traitements
            sur une période donnée.
          </span>
        </div>

        <div className="reports-header__icon">
          <FileBarChart2
            size={34}
            aria-hidden="true"
          />
        </div>
      </header>

      <section className="reports-filter-card">
        <div className="reports-filter-card__title">
          <CalendarRange
            size={22}
            aria-hidden="true"
          />

          <div>
            <h2>Période du rapport</h2>
            <p>
              Sélectionnez les dates à
              analyser.
            </p>
          </div>
        </div>

        <form
          className="reports-filters"
          onSubmit={handleSubmit}
        >
          <label className="reports-field">
            <span>Date de début</span>

            <input
              type="date"
              value={draftFilters.from}
              max={draftFilters.to}
              onChange={(event) =>
                setDraftFilters(
                  (current) => ({
                    ...current,
                    from:
                      event.target
                        .value,
                  }),
                )
              }
            />
          </label>

          <label className="reports-field">
            <span>Date de fin</span>

            <input
              type="date"
              value={draftFilters.to}
              min={draftFilters.from}
              onChange={(event) =>
                setDraftFilters(
                  (current) => ({
                    ...current,
                    to: event.target
                      .value,
                  }),
                )
              }
            />
          </label>

          <button
            className="reports-primary-button"
            type="submit"
            disabled={isLoading}
          >
            <Search
              size={18}
              aria-hidden="true"
            />
            Générer le rapport
          </button>

          <button
            className="reports-secondary-button"
            type="button"
            disabled={isLoading}
            onClick={handleReset}
          >
            <RotateCcw
              size={18}
              aria-hidden="true"
            />
            Réinitialiser
          </button>

          <button
            className="reports-secondary-button"
            type="button"
            disabled={isLoading}
            onClick={handleRefresh}
          >
            <RefreshCw
              className={
                isLoading
                  ? 'reports-spin'
                  : undefined
              }
              size={18}
              aria-hidden="true"
            />
            Actualiser
          </button>

          <button
            className="reports-export-button"
            type="button"
            disabled={
              isLoading || !report
            }
            onClick={() => {
              if (report) {
                downloadReportCsv(
                  report,
                )
              }
            }}
          >
            <Download
              size={18}
              aria-hidden="true"
            />
            Exporter CSV
          </button>
        </form>
      </section>

      {errorMessage && (
        <div
          className="reports-error"
          role="alert"
        >
          <AlertOctagon
            size={20}
            aria-hidden="true"
          />
          {errorMessage}
        </div>
      )}

      {isLoading && !report ? (
        <section className="reports-state">
          <LoaderCircle
            className="reports-spin"
            size={38}
            aria-hidden="true"
          />

          <h2>Génération du rapport</h2>

          <p>
            Calcul des indicateurs en
            cours...
          </p>
        </section>
      ) : report ? (
        <>
          <section
            className="reports-kpi-grid"
            aria-label="Indicateurs du rapport"
          >
            <article className="reports-kpi reports-kpi--teal">
              <div className="reports-kpi__icon">
                <ClipboardCheck
                  size={23}
                  aria-hidden="true"
                />
              </div>

              <div>
                <span>Inspections</span>

                <strong>
                  {
                    report.summary
                      .inspections.total
                  }
                </strong>

                <small>
                  {
                    report.summary
                      .inspections
                      .completed
                  }{' '}
                  terminée(s)
                  {' · '}
                  Conformité :{' '}
                  {report.summary
                    .inspections
                    .averageComplianceScore ===
                  null
                    ? '—'
                    : `${Math.round(
                        report.summary
                          .inspections
                          .averageComplianceScore,
                      )}%`}
                </small>
              </div>
            </article>

            <article className="reports-kpi reports-kpi--red">
              <div className="reports-kpi__icon">
                <TriangleAlert
                  size={23}
                  aria-hidden="true"
                />
              </div>

              <div>
                <span>Incidents</span>

                <strong>
                  {
                    report.summary
                      .incidents.total
                  }
                </strong>

                <small>
                  {
                    report.summary
                      .incidents.critical
                  }{' '}
                  critique(s)
                  {' · '}
                  {
                    report.summary
                      .incidents.closed
                  }{' '}
                  clôturé(s)
                </small>
              </div>
            </article>

            <article className="reports-kpi reports-kpi--amber">
              <div className="reports-kpi__icon">
                <ShieldAlert
                  size={23}
                  aria-hidden="true"
                />
              </div>

              <div>
                <span>
                  Non-conformités
                </span>

                <strong>
                  {
                    report.summary
                      .nonConformities
                      .total
                  }
                </strong>

                <small>
                  {
                    report.summary
                      .nonConformities
                      .active
                  }{' '}
                  active(s)
                  {' · '}
                  {
                    report.summary
                      .nonConformities
                      .overdue
                  }{' '}
                  en retard
                </small>
              </div>
            </article>

            <article className="reports-kpi reports-kpi--green">
              <div className="reports-kpi__icon">
                <CheckCircle2
                  size={23}
                  aria-hidden="true"
                />
              </div>

              <div>
                <span>
                  Actions correctives
                </span>

                <strong>
                  {
                    report.summary
                      .correctiveActions
                      .completed
                  }
                  /
                  {
                    report.summary
                      .correctiveActions
                      .total
                  }
                </strong>

                <small>
                  {
                    report.summary
                      .correctiveActions
                      .pendingVerification
                  }{' '}
                  en vérification
                  {' · '}
                  {
                    report.summary
                      .correctiveActions
                      .overdue
                  }{' '}
                  en retard
                </small>
              </div>
            </article>
          </section>

          <section className="reports-chart-grid">
            <article className="reports-chart-card reports-chart-card--wide">
              <header>
                <div>
                  <Activity
                    size={22}
                    aria-hidden="true"
                  />

                  <div>
                    <h2>
                      Activité mensuelle
                    </h2>

                    <p>
                      Évolution des
                      opérations HSE sur
                      la période.
                    </p>
                  </div>
                </div>
              </header>

              <div className="reports-chart">
                <ResponsiveContainer
                  width="100%"
                  height={350}
                >
                  <BarChart
                    data={monthlyData}
                    margin={{
                      top: 20,
                      right: 12,
                      left: -12,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="4 4"
                      vertical={false}
                      stroke="#dce7e4"
                    />

                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                    />

                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                    />

                    <Tooltip
                      contentStyle={{
                        borderRadius:
                          14,
                        border:
                          '1px solid #d3e2df',
                      }}
                    />

                    <Legend
                      iconType="circle"
                    />

                    <Bar
                      dataKey="inspections"
                      name="Inspections"
                      fill="#0f8b7f"
                      radius={[
                        6, 6, 0, 0,
                      ]}
                    />

                    <Bar
                      dataKey="incidents"
                      name="Incidents"
                      fill="#d85d55"
                      radius={[
                        6, 6, 0, 0,
                      ]}
                    />

                    <Bar
                      dataKey="nonConformities"
                      name="Non-conformités"
                      fill="#e1a43b"
                      radius={[
                        6, 6, 0, 0,
                      ]}
                    />

                    <Bar
                      dataKey="correctiveActions"
                      name="Actions correctives"
                      fill="#326e8f"
                      radius={[
                        6, 6, 0, 0,
                      ]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="reports-chart-card">
              <header>
                <div>
                  <AlertOctagon
                    size={22}
                    aria-hidden="true"
                  />

                  <div>
                    <h2>
                      Répartition des
                      risques
                    </h2>

                    <p>
                      Incidents et
                      non-conformités par
                      criticité.
                    </p>
                  </div>
                </div>
              </header>

              <div className="reports-chart">
                <ResponsiveContainer
                  width="100%"
                  height={350}
                >
                  <BarChart
                    data={riskData}
                    margin={{
                      top: 20,
                      right: 12,
                      left: -12,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="4 4"
                      vertical={false}
                      stroke="#dce7e4"
                    />

                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                    />

                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                    />

                    <Tooltip
                      contentStyle={{
                        borderRadius:
                          14,
                        border:
                          '1px solid #d3e2df',
                      }}
                    />

                    <Legend
                      iconType="circle"
                    />

                    <Bar
                      dataKey="incidents"
                      name="Incidents"
                      fill="#d85d55"
                      radius={[
                        7, 7, 0, 0,
                      ]}
                    />

                    <Bar
                      dataKey="nonConformities"
                      name="Non-conformités"
                      fill="#e1a43b"
                      radius={[
                        7, 7, 0, 0,
                      ]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
          </section>

          <section className="reports-table-card">
            <header>
              <div>
                <FileBarChart2
                  size={22}
                  aria-hidden="true"
                />

                <div>
                  <h2>
                    Synthèse opérationnelle
                  </h2>

                  <p>
                    Du{' '}
                    {report.period.from}
                    {' au '}
                    {report.period.to}
                  </p>
                </div>
              </div>

              <span>
                Généré le{' '}
                {formatGeneratedAt(
                  report.generatedAt,
                )}
              </span>
            </header>

            <div className="reports-table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Module</th>
                    <th>Total</th>
                    <th>
                      Terminé / clôturé
                    </th>
                    <th>À surveiller</th>
                    <th>Indicateur</th>
                  </tr>
                </thead>

                <tbody>
                  <tr>
                    <th>Inspections</th>
                    <td>
                      {
                        report.summary
                          .inspections
                          .total
                      }
                    </td>
                    <td>
                      {
                        report.summary
                          .inspections
                          .completed
                      }
                    </td>
                    <td>—</td>
                    <td>
                      {report.summary
                        .inspections
                        .averageComplianceScore ===
                      null
                        ? 'Conformité non calculée'
                        : `${report.summary.inspections.averageComplianceScore}% de conformité`}
                    </td>
                  </tr>

                  <tr>
                    <th>Incidents</th>
                    <td>
                      {
                        report.summary
                          .incidents
                          .total
                      }
                    </td>
                    <td>
                      {
                        report.summary
                          .incidents
                          .closed
                      }
                    </td>
                    <td>
                      {
                        report.summary
                          .incidents
                          .critical
                      }{' '}
                      critique(s)
                    </td>
                    <td>
                      Suivi des événements
                    </td>
                  </tr>

                  <tr>
                    <th>
                      Non-conformités
                    </th>
                    <td>
                      {
                        report.summary
                          .nonConformities
                          .total
                      }
                    </td>
                    <td>
                      {
                        report.summary
                          .nonConformities
                          .closed
                      }
                    </td>
                    <td>
                      {
                        report.summary
                          .nonConformities
                          .overdue
                      }{' '}
                      en retard
                    </td>
                    <td>
                      {
                        report.summary
                          .nonConformities
                          .active
                      }{' '}
                      active(s)
                    </td>
                  </tr>

                  <tr>
                    <th>
                      Actions correctives
                    </th>
                    <td>
                      {
                        report.summary
                          .correctiveActions
                          .total
                      }
                    </td>
                    <td>
                      {
                        report.summary
                          .correctiveActions
                          .completed
                      }
                    </td>
                    <td>
                      {
                        report.summary
                          .correctiveActions
                          .overdue
                      }{' '}
                      en retard
                    </td>
                    <td>
                      {
                        report.summary
                          .correctiveActions
                          .pendingVerification
                      }{' '}
                      en vérification
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <section className="reports-state">
          <AlertOctagon
            size={38}
            aria-hidden="true"
          />

          <h2>Rapport indisponible</h2>

          <p>
            Veuillez réessayer après avoir
            vérifié la connexion à l’API.
          </p>
        </section>
      )}
    </main>
  )
}