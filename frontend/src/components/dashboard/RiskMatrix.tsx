import { riskCells } from '../../data/dashboardData'

const probabilityLabels = [
  { value: 5, label: 'Très élevée' },
  { value: 4, label: 'Élevée' },
  { value: 3, label: 'Modérée' },
  { value: 2, label: 'Faible' },
  { value: 1, label: 'Très faible' },
]

const severityLabels = [
  { value: 1, label: 'Très faible' },
  { value: 2, label: 'Faible' },
  { value: 3, label: 'Modérée' },
  { value: 4, label: 'Élevée' },
  { value: 5, label: 'Très élevée' },
]

export function RiskMatrix() {
  return (
    <section
      className="dashboard-card risk-matrix"
      aria-labelledby="risk-matrix-title"
    >
      <div className="dashboard-card__header">
        <div>
          <p className="dashboard-card__eyebrow">
            Analyse HSE
          </p>

          <h2 id="risk-matrix-title">
            Matrice des risques
          </h2>
        </div>
      </div>

      <div className="risk-matrix__body">
        <p className="risk-matrix__axis risk-matrix__axis--vertical">
          Probabilité
        </p>

        <div className="risk-matrix__content">
          <div
            className="risk-matrix__rows"
            role="grid"
            aria-label="Matrice de probabilité et de gravité"
          >
            {probabilityLabels.map((probability) => (
              <div
                className="risk-matrix__row"
                key={probability.value}
                role="row"
              >
                <span className="risk-matrix__row-label">
                  {probability.label}
                </span>

                <div className="risk-matrix__cells">
                  {severityLabels.map((severity) => {
                    const cell = riskCells.find(
                      (item) =>
                        item.probability === probability.value &&
                        item.severity === severity.value,
                    )

                    if (!cell) return null

                    return (
                      <div
                        className={`risk-matrix__cell risk-matrix__cell--${cell.level}`}
                        key={`${probability.value}-${severity.value}`}
                        role="gridcell"
                        tabIndex={0}
                        title={`Probabilité : ${probability.label}, gravité : ${severity.label}, ${cell.count} risque(s)`}
                        aria-label={`${cell.count} risque(s), probabilité ${probability.label}, gravité ${severity.label}`}
                      >
                        {cell.count}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="risk-matrix__severity-labels">
            <span />

            {severityLabels.map((severity) => (
              <span key={severity.value}>
                {severity.label}
              </span>
            ))}
          </div>

          <p className="risk-matrix__axis risk-matrix__axis--horizontal">
            Gravité
          </p>
        </div>
      </div>

      <div className="risk-matrix__legend">
        <span>
          <i className="risk-legend risk-legend--low" />
          Faible
        </span>

        <span>
          <i className="risk-legend risk-legend--moderate" />
          Modéré
        </span>

        <span>
          <i className="risk-legend risk-legend--high" />
          Élevé
        </span>

        <span>
          <i className="risk-legend risk-legend--critical" />
          Critique
        </span>
      </div>
    </section>
  )
}