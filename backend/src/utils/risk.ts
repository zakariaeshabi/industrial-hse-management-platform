export type RiskLevel =
  | 'LOW'
  | 'MODERATE'
  | 'HIGH'
  | 'CRITICAL'

export interface RiskAssessment {
  riskScore: number
  riskLevel: RiskLevel
}

export function calculateRisk(
  severity: number,
  probability: number,
): RiskAssessment {
  const riskScore = severity * probability

  let riskLevel: RiskLevel

  if (riskScore <= 4) {
    riskLevel = 'LOW'
  } else if (riskScore <= 9) {
    riskLevel = 'MODERATE'
  } else if (riskScore <= 16) {
    riskLevel = 'HIGH'
  } else {
    riskLevel = 'CRITICAL'
  }

  return {
    riskScore,
    riskLevel,
  }
}