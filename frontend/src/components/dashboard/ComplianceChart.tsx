import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { complianceData } from '../../data/dashboardData'

export function ComplianceChart() {
  return (
    <section
      className="dashboard-card compliance-chart"
      aria-labelledby="compliance-chart-title"
    >
      <div className="dashboard-card__header">
        <div>
          <p className="dashboard-card__eyebrow">
            Performance mensuelle
          </p>

          <h2 id="compliance-chart-title">
            Évolution de la conformité
          </h2>
        </div>

        <div className="compliance-chart__target">
          Objectif ≥ 90 %
        </div>
      </div>

      <div className="compliance-chart__container">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={complianceData}
            margin={{
              top: 16,
              right: 18,
              bottom: 4,
              left: -14,
            }}
            accessibilityLayer
          >
            <defs>
              <linearGradient
                id="complianceArea"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="5%"
                  stopColor="#167568"
                  stopOpacity={0.25}
                />

                <stop
                  offset="95%"
                  stopColor="#167568"
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="#dce5df"
              strokeDasharray="4 4"
              vertical={false}
            />

            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{
                fill: '#667085',
                fontSize: 12,
              }}
            />

            <YAxis
              domain={[0, 100]}
              axisLine={false}
              tickLine={false}
              tick={{
                fill: '#667085',
                fontSize: 12,
              }}
              tickFormatter={(value) => `${value}%`}
            />

            <Tooltip
              cursor={{
                stroke: '#167568',
                strokeDasharray: '4 4',
              }}
              contentStyle={{
                border: '1px solid #d9d7cf',
                borderRadius: '10px',
                boxShadow: '0 10px 30px rgba(14, 27, 43, 0.1)',
              }}
              formatter={(value) => [
                `${Number(value)} %`,
                'Conformité',
              ]}
            />

            <Area
              type="monotone"
              dataKey="rate"
              stroke="#167568"
              strokeWidth={3}
              fill="url(#complianceArea)"
              activeDot={{
                r: 6,
                fill: '#ffffff',
                stroke: '#0b3b32',
                strokeWidth: 3,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}