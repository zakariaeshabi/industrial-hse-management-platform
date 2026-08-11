import { isAxiosError } from 'axios'
import {
  Archive,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  FileCheck2,
  ListChecks,
  LoaderCircle,
  MinusCircle,
  Send,
  ShieldAlert,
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

import { useAuth } from '../hooks/useAuth'
import {
  archiveChecklist,
  fetchChecklistDetail,
  publishChecklist,
} from '../services/checklist.service'
import type {
  ChecklistDetail,
  ChecklistResponseType,
  ChecklistStatus,
} from '../types/checklist'

import './ChecklistDetailPage.css'

interface ApiErrorData {
  message?: string
}

const statusConfig: Record<
  ChecklistStatus,
  {
    label: string
    className: string
  }
> = {
  DRAFT: {
    label: 'Brouillon',
    className: 'checklist-detail-status--draft',
  },
  PUBLISHED: {
    label: 'Publiée',
    className: 'checklist-detail-status--published',
  },
  ARCHIVED: {
    label: 'Archivée',
    className: 'checklist-detail-status--archived',
  },
}

const responseTypeLabels: Record<
  ChecklistResponseType,
  string
> = {
  YES_NO: 'Oui / Non',
  TEXT: 'Texte libre',
  NUMBER: 'Valeur numérique',
  SINGLE_CHOICE: 'Choix unique',
  MULTIPLE_CHOICE: 'Choix multiple',
}

const dateFormatter = new Intl.DateTimeFormat(
  'fr-FR',
  {
    dateStyle: 'medium',
    timeStyle: 'short',
  },
)

function formatDate(
  value: string | null,
): string {
  if (!value) return 'Non renseignée'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Date invalide'
  }

  return dateFormatter.format(date)
}

function getApiErrorMessage(error: unknown): string {
  if (isAxiosError<ApiErrorData>(error)) {
    return (
      error.response?.data.message ??
      'Une erreur est survenue.'
    )
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Une erreur est survenue.'
}

export function ChecklistDetailPage() {
  const navigate = useNavigate()
  const { checklistId } = useParams<{
    checklistId: string
  }>()

  const { user } = useAuth()

  const numericChecklistId =
    Number(checklistId)

  const isValidChecklistId =
    Number.isInteger(numericChecklistId) &&
    numericChecklistId > 0

  const [checklist, setChecklist] =
    useState<ChecklistDetail | null>(null)

  const [isLoading, setIsLoading] =
    useState(true)

  const [currentAction, setCurrentAction] =
    useState<'publish' | 'archive' | null>(
      null,
    )

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null)

  const [successMessage, setSuccessMessage] =
    useState<string | null>(null)

  const [refreshKey, setRefreshKey] =
    useState(0)

  useEffect(() => {
    if (!isValidChecklistId) return

    let isCancelled = false

    fetchChecklistDetail(numericChecklistId)
      .then((checklistDetail) => {
        if (isCancelled) return

        setChecklist(checklistDetail)
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        console.error(
          'Erreur de chargement de la checklist :',
          error,
        )

        if (!isCancelled) {
          setErrorMessage(
            getApiErrorMessage(error),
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
    isValidChecklistId,
    numericChecklistId,
    refreshKey,
  ])

  const canPublish =
    user?.permissions.includes(
      'checklists.publish',
    ) ?? false

  const canArchive =
    user?.permissions.includes(
      'checklists.archive',
    ) ?? false

  const handleRefresh = () => {
    setIsLoading(true)
    setErrorMessage(null)
    setRefreshKey((current) => current + 1)
  }

  const handlePublish = async () => {
    if (!checklist) return

    const confirmed = window.confirm(
      `Publier la checklist ${checklist.reference} ? Elle pourra ensuite être utilisée pour planifier des inspections.`,
    )

    if (!confirmed) return

    setCurrentAction('publish')
    setErrorMessage(null)
    setSuccessMessage(null)

    try {
      await publishChecklist(checklist.id)

      const updatedChecklist =
        await fetchChecklistDetail(
          checklist.id,
        )

      setChecklist(updatedChecklist)
      setSuccessMessage(
        'Checklist publiée avec succès.',
      )
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error),
      )
    } finally {
      setCurrentAction(null)
    }
  }

  const handleArchive = async () => {
    if (!checklist) return

    const confirmed = window.confirm(
      `Archiver la checklist ${checklist.reference} ?`,
    )

    if (!confirmed) return

    setCurrentAction('archive')
    setErrorMessage(null)
    setSuccessMessage(null)

    try {
      await archiveChecklist(checklist.id)

      const updatedChecklist =
        await fetchChecklistDetail(
          checklist.id,
        )

      setChecklist(updatedChecklist)
      setSuccessMessage(
        'Checklist archivée avec succès.',
      )
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error),
      )
    } finally {
      setCurrentAction(null)
    }
  }

  if (!isValidChecklistId) {
    return (
      <main className="checklist-detail-page">
        <div className="checklist-detail-message checklist-detail-message--error">
          <CircleAlert size={34} />
          <h1>Identifiant invalide</h1>

          <button
            type="button"
            onClick={() =>
              navigate('/checklists')
            }
          >
            Retour aux checklists
          </button>
        </div>
      </main>
    )
  }

  if (isLoading && !checklist) {
    return (
      <main className="checklist-detail-page">
        <div className="checklist-detail-message">
          <LoaderCircle
            className="checklist-detail-spin"
            size={34}
          />
          <strong>
            Chargement de la checklist...
          </strong>
        </div>
      </main>
    )
  }

  if (!checklist) {
    return (
      <main className="checklist-detail-page">
        <div className="checklist-detail-message checklist-detail-message--error">
          <CircleAlert size={34} />
          <h1>Checklist indisponible</h1>

          <p>
            {errorMessage ??
              'La checklist demandée est introuvable.'}
          </p>

          <div>
            <button
              type="button"
              onClick={handleRefresh}
            >
              Réessayer
            </button>

            <button
              type="button"
              onClick={() =>
                navigate('/checklists')
              }
            >
              Retour
            </button>
          </div>
        </div>
      </main>
    )
  }

  const status =
    statusConfig[checklist.status]

  return (
    <main className="checklist-detail-page">
      <button
        className="checklist-detail-page__back"
        type="button"
        onClick={() =>
          navigate('/checklists')
        }
      >
        <ArrowLeft size={18} />
        Retour aux checklists
      </button>

      <header className="checklist-detail-header">
        <div>
          <div className="checklist-detail-header__badges">
            <span className="checklist-detail-reference">
              {checklist.reference}
            </span>

            <span
              className={`checklist-detail-status ${status.className}`}
            >
              {status.label}
            </span>
          </div>

          <h1>{checklist.title}</h1>

          <p>
            {checklist.description ??
              'Aucune description renseignée.'}
          </p>
        </div>

        <div className="checklist-detail-header__actions">
          {checklist.status === 'DRAFT' &&
            canPublish && (
              <button
                className="checklist-detail-publish"
                type="button"
                disabled={currentAction !== null}
                onClick={handlePublish}
              >
                {currentAction === 'publish' ? (
                  <LoaderCircle
                    className="checklist-detail-spin"
                    size={18}
                  />
                ) : (
                  <Send size={18} />
                )}

                {currentAction === 'publish'
                  ? 'Publication...'
                  : 'Publier'}
              </button>
            )}

          {checklist.status ===
            'PUBLISHED' &&
            canArchive && (
              <button
                className="checklist-detail-archive"
                type="button"
                disabled={currentAction !== null}
                onClick={handleArchive}
              >
                {currentAction === 'archive' ? (
                  <LoaderCircle
                    className="checklist-detail-spin"
                    size={18}
                  />
                ) : (
                  <Archive size={18} />
                )}

                {currentAction === 'archive'
                  ? 'Archivage...'
                  : 'Archiver'}
              </button>
            )}
        </div>
      </header>

      {errorMessage && (
        <div className="checklist-detail-alert checklist-detail-alert--error">
          <CircleAlert size={19} />
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="checklist-detail-alert checklist-detail-alert--success">
          <CheckCircle2 size={19} />
          {successMessage}
        </div>
      )}

      <div className="checklist-detail-layout">
        <section className="checklist-detail-questions">
          <div className="checklist-detail-section-heading">
            <div>
              <ListChecks size={22} />
            </div>

            <div>
              <h2>Questions de contrôle</h2>
              <p>
                {checklist.questions.length}{' '}
                question(s), classées dans l’ordre
                d’exécution.
              </p>
            </div>
          </div>

          {checklist.questions.map(
            (question, index) => (
              <article
                className="checklist-detail-question"
                key={question.id}
              >
                <header>
                  <span>
                    {String(index + 1).padStart(
                      2,
                      '0',
                    )}
                  </span>

                  <div>
                    {question.sectionName && (
                      <small>
                        {question.sectionName}
                      </small>
                    )}

                    <h3>
                      {question.questionText}
                    </h3>
                  </div>
                </header>

                {question.helpText && (
                  <p className="checklist-detail-question__help">
                    {question.helpText}
                  </p>
                )}

                <div className="checklist-detail-question__metadata">
                  <span>
                    {
                      responseTypeLabels[
                        question.responseType
                      ]
                    }
                  </span>

                  <span>
                    Poids : {question.weight}
                  </span>

                  {question.isRequired && (
                    <span className="checklist-detail-question__required">
                      Obligatoire
                    </span>
                  )}

                  {question.isCritical && (
                    <span className="checklist-detail-question__critical">
                      <ShieldAlert size={14} />
                      Critique
                    </span>
                  )}
                </div>

                {question.expectedValue && (
                  <div className="checklist-detail-expected">
                    <strong>
                      Valeur attendue
                    </strong>
                    <span>
                      {question.expectedValue}
                    </span>
                  </div>
                )}

                {question.options.length > 0 && (
                  <div className="checklist-detail-options">
                    {question.options.map(
                      (option) => (
                        <div key={option.id}>
                          {option.isCompliant ===
                          true ? (
                            <CheckCircle2 size={17} />
                          ) : option.isCompliant ===
                            false ? (
                            <XCircle size={17} />
                          ) : (
                            <MinusCircle size={17} />
                          )}

                          <span>{option.label}</span>

                          <small>
                            {option.optionValue}
                          </small>
                        </div>
                      ),
                    )}
                  </div>
                )}
              </article>
            ),
          )}
        </section>

        <aside className="checklist-detail-sidebar">
          <section>
            <div className="checklist-detail-sidebar__title">
              <FileCheck2 size={20} />
              <h2>Informations</h2>
            </div>

            <dl>
              <div>
                <dt>Catégorie</dt>
                <dd>
                  {checklist.category.name}
                </dd>
              </div>

              <div>
                <dt>Version</dt>
                <dd>
                  v{checklist.versionNumber}
                </dd>
              </div>

              <div>
                <dt>Durée estimée</dt>
                <dd>
                  <Clock3 size={15} />

                  {checklist
                    .estimatedDurationMinutes
                    ? `${checklist.estimatedDurationMinutes} min`
                    : 'Non définie'}
                </dd>
              </div>

              <div>
                <dt>Créée par</dt>
                <dd>
                  <UserRound size={15} />
                  {checklist.createdBy.firstName}{' '}
                  {checklist.createdBy.lastName}
                </dd>
              </div>

              <div>
                <dt>Création</dt>
                <dd>
                  <CalendarDays size={15} />
                  {formatDate(
                    checklist.createdAt,
                  )}
                </dd>
              </div>

              <div>
                <dt>Dernière modification</dt>
                <dd>
                  <CalendarDays size={15} />
                  {formatDate(
                    checklist.updatedAt,
                  )}
                </dd>
              </div>

              <div>
                <dt>Publication</dt>
                <dd>
                  {formatDate(
                    checklist.publishedAt,
                  )}
                </dd>
              </div>

              <div>
                <dt>Approuvée par</dt>
                <dd>
                  {checklist.approvedBy
                    ? `${checklist.approvedBy.firstName} ${checklist.approvedBy.lastName}`
                    : 'Non approuvée'}
                </dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </main>
  )
}