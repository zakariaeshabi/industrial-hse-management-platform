import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Gauge,
  LoaderCircle,
  MapPin,
  Play,
  RefreshCw,
  UserRound,
  XCircle,
} from 'lucide-react'
import {
  useEffect,
  useState,
} from 'react'
import {
  useNavigate,
  useParams,
} from 'react-router'
import { InspectionCompletionForm } from '../components/inspections/InspectionCompletionForm'
import { InspectionQuestionForm } from '../components/inspections/InspectionQuestionForm'
import { useAuth } from '../hooks/useAuth'
import { getApiErrorMessage } from '../services/auth.service'
import {
  fetchInspectionDetail,
  startInspection,
} from '../services/inspection.service'
import type {
  InspectionDetail,
  InspectionQuestion,
  InspectionStatus,
} from '../types/inspection'

import './InspectionDetailPage.css'

const statusConfig: Record<
  InspectionStatus,
  {
    label: string
    className: string
  }
> = {
  PLANNED: {
    label: 'Planifiée',
    className:
      'inspection-detail-status--planned',
  },
  IN_PROGRESS: {
    label: 'En cours',
    className:
      'inspection-detail-status--progress',
  },
  COMPLETED: {
    label: 'Terminée',
    className:
      'inspection-detail-status--completed',
  },
  CANCELLED: {
    label: 'Annulée',
    className:
      'inspection-detail-status--cancelled',
  },
}

const dateFormatter =
  new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
    timeStyle: 'short',
  })

function formatDate(
  value: string | null,
): string {
  if (!value) {
    return 'Non renseignée'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Date invalide'
  }

  return dateFormatter.format(date)
}

function getAnswerLabel(
  question: InspectionQuestion,
): string {
  const answer = question.answer

  if (!answer) {
    return 'Non répondue'
  }

  if (
    question.responseType === 'YES_NO'
  ) {
    if (
      answer.responseBoolean === null
    ) {
      return 'Réponse enregistrée'
    }

    return answer.responseBoolean
      ? 'Oui'
      : 'Non'
  }

  if (
    question.responseType === 'TEXT'
  ) {
    return (
      answer.responseText ||
      'Réponse enregistrée'
    )
  }

  if (
    question.responseType === 'NUMBER'
  ) {
    return answer.responseNumber === null
      ? 'Réponse enregistrée'
      : String(answer.responseNumber)
  }

  const selectedIds =
    question.responseType ===
    'MULTIPLE_CHOICE'
      ? answer.selectedOptionIds
      : answer.selectedOptionId === null
        ? []
        : [answer.selectedOptionId]

  const selectedLabels =
    question.options
      .filter((option) =>
        selectedIds.includes(option.id),
      )
      .map((option) => option.label)

  return (
    selectedLabels.join(', ') ||
    'Réponse enregistrée'
  )
}

export function InspectionDetailPage() {
  const navigate = useNavigate()

  const { inspectionId } =
    useParams<{
      inspectionId: string
    }>()

  const { user } = useAuth()

  const numericInspectionId =
    Number(inspectionId)

  const hasValidId =
    Number.isInteger(
      numericInspectionId,
    ) && numericInspectionId > 0

  const [inspection, setInspection] =
    useState<InspectionDetail | null>(
      null,
    )

  const [isLoading, setIsLoading] =
    useState(true)

  const [isStarting, setIsStarting] =
    useState(false)

  const [
    errorMessage,
    setErrorMessage,
  ] = useState<string | null>(null)

  const [
    actionError,
    setActionError,
  ] = useState<string | null>(null)

  const [refreshKey, setRefreshKey] =
    useState(0)

  useEffect(() => {
    if (!hasValidId) {
      return
    }

    let isCancelled = false

    fetchInspectionDetail(
      numericInspectionId,
    )
      .then((inspectionResult) => {
        if (isCancelled) {
          return
        }

        setInspection(
          inspectionResult,
        )

        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        console.error(
          'Erreur de chargement de l’inspection :',
          error,
        )

        if (!isCancelled) {
          setErrorMessage(
            getApiErrorMessage(
              error,
              'Impossible de charger cette inspection.',
            ),
          )
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      isCancelled = true
    }
  }, [
    hasValidId,
    numericInspectionId,
    refreshKey,
  ])

  const canExecute =
    user?.permissions.includes(
      'inspections.execute',
    ) ?? false

  const isAssignedInspector =
    inspection !== null &&
    user?.id ===
      inspection.inspector.id

  const canStart =
    canExecute &&
    isAssignedInspector &&
    inspection?.status === 'PLANNED'

  const canAnswer =
    canExecute &&
    isAssignedInspector &&
    inspection?.status ===
      'IN_PROGRESS'

  const handleRefresh = () => {
    setIsLoading(true)
    setActionError(null)

    setRefreshKey(
      (current) => current + 1,
    )
  }

  const handleStart = async () => {
    if (!inspection) {
      return
    }

    setIsStarting(true)
    setActionError(null)

    try {
      await startInspection(
        inspection.id,
      )

      const refreshedInspection =
        await fetchInspectionDetail(
          inspection.id,
        )

      setInspection(
        refreshedInspection,
      )
    } catch (error: unknown) {
      console.error(
        'Erreur de démarrage :',
        error,
      )

      setActionError(
        getApiErrorMessage(
          error,
          'Impossible de démarrer cette inspection.',
        ),
      )
    } finally {
      setIsStarting(false)
    }
  }

  if (!hasValidId) {
    return (
      <main className="inspection-detail-page">
        <div className="inspection-detail-message">
          <XCircle size={38} />

          <h1>Identifiant invalide</h1>

          <button
            type="button"
            onClick={() =>
              navigate('/inspections')
            }
          >
            Retour aux inspections
          </button>
        </div>
      </main>
    )
  }

  if (
    isLoading &&
    !inspection
  ) {
    return (
      <main className="inspection-detail-page">
        <div className="inspection-detail-message">
          <LoaderCircle
            className="inspection-detail-spin"
            size={38}
          />

          <p>
            Chargement de
            l’inspection...
          </p>
        </div>
      </main>
    )
  }

  if (
    errorMessage ||
    !inspection
  ) {
    return (
      <main className="inspection-detail-page">
        <div className="inspection-detail-message inspection-detail-message--error">
          <XCircle size={38} />

          <h1>
            Inspection indisponible
          </h1>

          <p>
            {errorMessage ??
              'Inspection introuvable.'}
          </p>

          <button
            type="button"
            onClick={handleRefresh}
          >
            Réessayer
          </button>
        </div>
      </main>
    )
  }

  const status =
    statusConfig[
      inspection.status
    ]

  const progressPercent =
    inspection.progress
      .totalQuestions === 0
      ? 0
      : Math.round(
          (
            inspection.progress
              .answeredQuestions /
            inspection.progress
              .totalQuestions
          ) * 100,
        )

  return (
    <main className="inspection-detail-page">
      <header className="inspection-detail-header">
        <button
          className="inspection-detail-back"
          type="button"
          onClick={() =>
            navigate('/inspections')
          }
        >
          <ArrowLeft size={18} />
          Retour aux inspections
        </button>

        <div className="inspection-detail-header__main">
          <div>
            <p className="inspection-detail-reference">
              {inspection.reference}
            </p>

            <h1>
              {inspection.title}
            </h1>

            <p className="inspection-detail-description">
              {inspection.description ??
                'Aucune description renseignée.'}
            </p>
          </div>

          <span
            className={`inspection-detail-status ${status.className}`}
          >
            {status.label}
          </span>
        </div>

        <div className="inspection-detail-actions">
          <button
            className="inspection-detail-refresh"
            type="button"
            disabled={isLoading}
            onClick={handleRefresh}
          >
            <RefreshCw size={17} />
            Actualiser
          </button>

          {canStart && (
            <button
              className="inspection-detail-start"
              type="button"
              disabled={isStarting}
              onClick={() => {
                void handleStart()
              }}
            >
              {isStarting ? (
                <>
                  <LoaderCircle
                    className="inspection-detail-spin"
                    size={18}
                  />
                  Démarrage...
                </>
              ) : (
                <>
                  <Play size={18} />
                  Démarrer
                  l’inspection
                </>
              )}
            </button>
          )}
        </div>
      </header>

      {actionError && (
        <div className="inspection-detail-alert inspection-detail-alert--error">
          {actionError}
        </div>
      )}

      {inspection.status ===
        'PLANNED' &&
        canExecute &&
        !isAssignedInspector && (
          <div className="inspection-detail-alert inspection-detail-alert--info">
            Cette inspection est
            affectée à{' '}
            <strong>
              {
                inspection.inspector
                  .firstName
              }{' '}
              {
                inspection.inspector
                  .lastName
              }
            </strong>
            . Seul cet inspecteur peut
            la démarrer.
          </div>
        )}

      {inspection.status ===
        'IN_PROGRESS' &&
        canExecute &&
        !isAssignedInspector && (
          <div className="inspection-detail-alert inspection-detail-alert--info">
            L’inspection est actuellement
            réalisée par{' '}
            <strong>
              {
                inspection.inspector
                  .firstName
              }{' '}
              {
                inspection.inspector
                  .lastName
              }
            </strong>
            . Seul cet inspecteur peut
            enregistrer les réponses.
          </div>
        )}

      <section className="inspection-detail-summary">
        <article className="inspection-detail-card">
          <CalendarClock size={22} />

          <p>Planification</p>

          <strong>
            {formatDate(
              inspection.scheduledAt,
            )}
          </strong>

          <span>
            Démarrage :{' '}
            {formatDate(
              inspection.startedAt,
            )}
          </span>
        </article>

        <article className="inspection-detail-card">
          <MapPin size={22} />

          <p>Site et zone</p>

          <strong>
            {inspection.site.code}
          </strong>

          <span>
            {inspection.area ??
              inspection.site.name}
          </span>
        </article>

        <article className="inspection-detail-card">
          <UserRound size={22} />

          <p>Inspecteur</p>

          <strong>
            {
              inspection.inspector
                .firstName
            }{' '}
            {
              inspection.inspector
                .lastName
            }
          </strong>

          <span>
            {
              inspection.inspector
                .employeeNumber
            }
          </span>
        </article>

        <article className="inspection-detail-card">
          <Gauge size={22} />

          <p>Conformité</p>

          <strong>
            {inspection.complianceScore ===
            null
              ? 'Non calculée'
              : `${Math.round(
                  inspection
                    .complianceScore,
                )}%`}
          </strong>

          <span>
            Progression :{' '}
            {progressPercent} %
          </span>
        </article>
      </section>

      <section className="inspection-detail-content">
        <article className="inspection-detail-panel">
          <div className="inspection-detail-panel__heading">
            <ClipboardCheck
              size={21}
            />

            <div>
              <h2>
                Checklist appliquée
              </h2>

              <p>
                {
                  inspection.checklist
                    .reference
                }{' '}
                —{' '}
                {
                  inspection.checklist
                    .title
                }
              </p>
            </div>
          </div>

          <dl className="inspection-detail-list">
            <div>
              <dt>Catégorie</dt>

              <dd>
                {
                  inspection.checklist
                    .category.name
                }
              </dd>
            </div>

            <div>
              <dt>Version</dt>

              <dd>
                Version{' '}
                {
                  inspection.checklist
                    .versionNumber
                }
              </dd>
            </div>

            <div>
              <dt>Planifiée par</dt>

              <dd>
                {
                  inspection.plannedBy
                    .firstName
                }{' '}
                {
                  inspection.plannedBy
                    .lastName
                }
              </dd>
            </div>

            <div>
              <dt>
                Questions obligatoires
              </dt>

              <dd>
                {
                  inspection.progress
                    .answeredRequiredQuestions
                }{' '}
                /{' '}
                {
                  inspection.progress
                    .requiredQuestions
                }
              </dd>
            </div>
          </dl>
        </article>

        <article className="inspection-detail-panel inspection-detail-progress-panel">
          <div className="inspection-detail-panel__heading">
            <CheckCircle2
              size={21}
            />

            <div>
              <h2>Avancement</h2>

              <p>
                Questions répondues
                pendant l’inspection.
              </p>
            </div>
          </div>

          <div className="inspection-detail-progress">
            <div>
              <strong>
                {progressPercent}%
              </strong>

              <span>
                {
                  inspection.progress
                    .answeredQuestions
                }{' '}
                sur{' '}
                {
                  inspection.progress
                    .totalQuestions
                }{' '}
                question(s)
              </span>
            </div>

            <div className="inspection-detail-progress__track">
              <span
                style={{
                  width: `${progressPercent}%`,
                }}
              />
            </div>
          </div>
        </article>
      </section>

      <section className="inspection-questions">
        <header className="inspection-questions__header">
          <div>
            <p>Exécution terrain</p>

            <h2>
              Questions de
              l’inspection
            </h2>
          </div>

          <span>
            {
              inspection.progress
                .answeredQuestions
            }{' '}
            /{' '}
            {
              inspection.progress
                .totalQuestions
            }{' '}
            réponses
          </span>
        </header>

        <div className="inspection-questions__list">
          {inspection.questions.map(
            (question, index) => (
              <article
                className="inspection-question"
                key={question.id}
              >
                <div className="inspection-question__number">
                  {index + 1}
                </div>

                <div className="inspection-question__content">
                  <div className="inspection-question__heading">
                    <div>
                      {question.sectionName && (
                        <p>
                          {
                            question.sectionName
                          }
                        </p>
                      )}

                      <h3>
                        {
                          question.questionText
                        }
                      </h3>
                    </div>

                    <div className="inspection-question__badges">
                      {question.isRequired && (
                        <span>
                          Obligatoire
                        </span>
                      )}

                      {question.isCritical && (
                        <span className="inspection-question__critical">
                          Critique
                        </span>
                      )}
                    </div>
                  </div>

                  {question.helpText && (
                    <p className="inspection-question__help">
                      {
                        question.helpText
                      }
                    </p>
                  )}

                  {canAnswer ? (
                    <InspectionQuestionForm
                      key={`${question.id}-${question.answer?.answeredAt ?? 'new'}`}
                      inspectionId={
                        inspection.id
                      }
                      question={
                        question
                      }
                      onSaved={
                        handleRefresh
                      }
                    />
                  ) : (
                    <div
                      className={`inspection-question__answer ${
                        question.answer
                          ? 'inspection-question__answer--saved'
                          : ''
                      }`}
                    >
                      <strong>
                        Réponse
                      </strong>

                      <span>
                        {getAnswerLabel(
                          question,
                        )}
                      </span>

                      {question.answer
                        ?.comment && (
                        <small>
                          Commentaire :{' '}
                          {
                            question
                              .answer
                              .comment
                          }
                        </small>
                      )}

                      {question.answer
                        ?.isCompliant !==
                        null &&
                        question.answer && (
                          <small>
                            Conformité :{' '}
                            {question
                              .answer
                              .isCompliant
                              ? 'Conforme'
                              : 'Non conforme'}
                          </small>
                          
                        )}
                    </div>
                  )}
                </div>
              </article>
            ),
          )}
        </div>
      </section>
{canAnswer && (
  <InspectionCompletionForm
    inspectionId={inspection.id}
    defaultSignatureName={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim()}
    isReady={
      inspection.progress
        .answeredRequiredQuestions ===
      inspection.progress
        .requiredQuestions
    }
    onCompleted={handleRefresh}
  />
)}
      {inspection.status ===
        'CANCELLED' &&
        inspection.cancellationReason && (
          <div className="inspection-detail-alert inspection-detail-alert--cancelled">
            <strong>
              Motif d’annulation :
            </strong>{' '}
            {
              inspection.cancellationReason
            }
          </div>
        )}

      {inspection.status ===
        'COMPLETED' && (
        <section className="inspection-detail-completion">
          <h2>Finalisation</h2>

          <p>
            <strong>
              Signataire :
            </strong>{' '}
            {inspection.signatureName ??
              'Non renseigné'}
          </p>

          <p>
            <strong>
              Observation générale :
            </strong>{' '}
            {inspection.generalObservation ??
              'Aucune observation.'}
          </p>

          <p>
            <strong>Date :</strong>{' '}
            {formatDate(
              inspection.completedAt,
            )}
          </p>
        </section>
      )}
    </main>
  )
}