import {
  ArrowLeft,
  CalendarClock,
  ClipboardCheck,
  Link2,
  LoaderCircle,
  MapPin,
  Save,
  UserRound,
} from 'lucide-react'
import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import {
  Link,
  useNavigate,
  useSearchParams,
} from 'react-router'

import {
  createCorrectiveAction,
  fetchCorrectiveActionAssignees,
} from '../services/corrective-action.service'
import { fetchNonConformityDetail } from '../services/non-conformity.service'
import type {
  CorrectiveActionAssignee,
  CorrectiveActionPriority,
} from '../types/corrective-action'
import type {
  NonConformityDetail,
} from '../types/non-conformity'

import './CreateCorrectiveActionPage.css'

const priorityOptions: Array<{
  value: CorrectiveActionPriority
  label: string
}> = [
  {
    value: 'LOW',
    label: 'Faible',
  },
  {
    value: 'MEDIUM',
    label: 'Moyenne',
  },
  {
    value: 'HIGH',
    label: 'Élevée',
  },
  {
    value: 'CRITICAL',
    label: 'Critique',
  },
]

function padNumber(value: number): string {
  return String(value).padStart(2, '0')
}

function generateReference(): string {
  const date = new Date()

  return [
    'ACT-JFC2',
    date.getFullYear(),
    padNumber(date.getMonth() + 1),
    padNumber(date.getDate()),
    padNumber(date.getHours()),
    padNumber(date.getMinutes()),
    padNumber(date.getSeconds()),
  ].join('-')
}

function getToday(): string {
  const date = new Date()

  return [
    date.getFullYear(),
    padNumber(date.getMonth() + 1),
    padNumber(date.getDate()),
  ].join('-')
}

function getFullName(
  user: CorrectiveActionAssignee,
): string {
  return `${user.firstName} ${user.lastName}`.trim()
}

export function CreateCorrectiveActionPage() {
  const navigate = useNavigate()

  const [searchParams] =
    useSearchParams()

  const nonConformityId = Number(
    searchParams.get(
      'nonConformityId',
    ),
  )

  const hasValidNonConformityId =
    Number.isInteger(nonConformityId) &&
    nonConformityId > 0

  const reference = useMemo(
    () => generateReference(),
    [],
  )

  const [
    nonConformity,
    setNonConformity,
  ] = useState<NonConformityDetail | null>(
    null,
  )

  const [assignees, setAssignees] =
    useState<
      CorrectiveActionAssignee[]
    >([])

  const [title, setTitle] =
    useState('')

  const [description, setDescription] =
    useState('')

  const [priority, setPriority] =
    useState<CorrectiveActionPriority>(
      'MEDIUM',
    )

  const [
    responsibleId,
    setResponsibleId,
  ] = useState('')

  const [dueDate, setDueDate] =
    useState('')

  const [isLoading, setIsLoading] =
    useState(
      hasValidNonConformityId,
    )

  const [isSubmitting, setIsSubmitting] =
    useState(false)

  const [
    errorMessage,
    setErrorMessage,
  ] = useState<string | null>(
    hasValidNonConformityId
      ? null
      : 'La non-conformité sélectionnée est invalide.',
  )

  useEffect(() => {
    if (!hasValidNonConformityId) {
      return
    }

    let cancelled = false

    Promise.all([
      fetchNonConformityDetail(
        nonConformityId,
      ),
      fetchCorrectiveActionAssignees(),
    ])
      .then(
        ([
          nonConformityResult,
          assigneeResult,
        ]) => {
          if (cancelled) {
            return
          }

          setNonConformity(
            nonConformityResult,
          )

          setAssignees(
            assigneeResult,
          )

          if (assigneeResult[0]) {
            setResponsibleId(
              String(
                assigneeResult[0].id,
              ),
            )
          }

          setErrorMessage(null)
        },
      )
      .catch((error: unknown) => {
        console.error(
          'Initialisation du formulaire impossible :',
          error,
        )

        if (!cancelled) {
          setErrorMessage(
            'Impossible de préparer le formulaire de création.',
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
  }, [
    hasValidNonConformityId,
    nonConformityId,
  ])

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    const numericResponsibleId =
      Number(responsibleId)

    if (
      !nonConformity ||
      !Number.isInteger(
        numericResponsibleId,
      ) ||
      numericResponsibleId <= 0
    ) {
      setErrorMessage(
        'Veuillez sélectionner un responsable.',
      )

      return
    }

    if (title.trim().length < 3) {
      setErrorMessage(
        'Le titre doit contenir au moins 3 caractères.',
      )

      return
    }

    if (
      description.trim().length < 5
    ) {
      setErrorMessage(
        'La description doit contenir au moins 5 caractères.',
      )

      return
    }

    if (!dueDate) {
      setErrorMessage(
        'La date d’échéance est obligatoire.',
      )

      return
    }

    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      const createdAction =
        await createCorrectiveAction({
          reference,
          nonConformityId:
            nonConformity.id,
          title: title.trim(),
          description:
            description.trim(),
          priority,
          responsibleId:
            numericResponsibleId,
          dueDate,
        })

      navigate(
        `/corrective-actions/${createdAction.id}`,
        {
          replace: true,
        },
      )
    } catch (error: unknown) {
      console.error(
        'Création de l’action corrective impossible :',
        error,
      )

      setErrorMessage(
        'Impossible de créer l’action corrective. Vérifiez les informations saisies.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <main className="create-corrective-action-page">
        <div className="create-corrective-action-state">
          <LoaderCircle
            className="create-corrective-action-spin"
            size={39}
            aria-hidden="true"
          />

          <p>
            Préparation du formulaire...
          </p>
        </div>
      </main>
    )
  }

  if (!nonConformity) {
    return (
      <main className="create-corrective-action-page">
        <Link
          className="create-corrective-action-back"
          to="/non-conformities"
        >
          <ArrowLeft
            size={19}
            aria-hidden="true"
          />

          Retour aux non-conformités
        </Link>

        <div className="create-corrective-action-error-state">
          <ClipboardCheck
            size={43}
            aria-hidden="true"
          />

          <h1>
            Création impossible
          </h1>

          <p>
            {errorMessage ??
              'La non-conformité est introuvable.'}
          </p>
        </div>
      </main>
    )
  }

  return (
    <main className="create-corrective-action-page">
      <Link
        className="create-corrective-action-back"
        to={`/non-conformities/${nonConformity.id}`}
      >
        <ArrowLeft
          size={19}
          aria-hidden="true"
        />

        Retour à la non-conformité
      </Link>

      <header className="create-corrective-action-header">
        <div>
          <p>
            Plan de traitement
          </p>

          <h1>
            Créer une action corrective
          </h1>

          <span>
            Définissez la mesure, le
            responsable, la priorité et
            l’échéance de réalisation.
          </span>
        </div>

        <div className="create-corrective-action-header__icon">
          <ClipboardCheck
            size={34}
            aria-hidden="true"
          />
        </div>
      </header>

      {errorMessage && (
        <div className="create-corrective-action-error">
          {errorMessage}
        </div>
      )}

      <form
        className="create-corrective-action-form"
        onSubmit={handleSubmit}
      >
        <section className="create-corrective-action-card">
          <div className="create-corrective-action-card__title">
            <Link2
              size={25}
              aria-hidden="true"
            />

            <div>
              <h2>
                Non-conformité associée
              </h2>

              <p>
                L’action sera directement
                rattachée à cet écart.
              </p>
            </div>
          </div>

          <div className="create-corrective-action-linked">
            <div>
              <small>Référence</small>

              <strong>
                {
                  nonConformity.reference
                }
              </strong>
            </div>

            <div>
              <small>Titre</small>

              <strong>
                {nonConformity.title}
              </strong>
            </div>

            <div>
              <small>Site / zone</small>

              <strong>
                {nonConformity.site.code}
                {nonConformity.area
                  ? ` · ${nonConformity.area}`
                  : ''}
              </strong>
            </div>
          </div>
        </section>

        <section className="create-corrective-action-card">
          <div className="create-corrective-action-card__title">
            <ClipboardCheck
              size={25}
              aria-hidden="true"
            />

            <div>
              <h2>
                Description de l’action
              </h2>

              <p>
                Précisez la mesure corrective
                à mettre en œuvre.
              </p>
            </div>
          </div>

          <div className="create-corrective-action-fields">
            <label>
              <span>Référence</span>

              <input
                value={reference}
                readOnly
              />
            </label>

            <label>
              <span>Titre *</span>

              <input
                value={title}
                maxLength={200}
                placeholder="Exemple : Libérer l’accès à l’extincteur"
                required
                onChange={(event) =>
                  setTitle(
                    event.target.value,
                  )
                }
              />
            </label>

            <label className="create-corrective-action-field--full">
              <span>Description *</span>

              <textarea
                value={description}
                maxLength={10000}
                placeholder="Décrivez précisément la mesure corrective à réaliser..."
                required
                onChange={(event) =>
                  setDescription(
                    event.target.value,
                  )
                }
              />
            </label>
          </div>
        </section>

        <section className="create-corrective-action-card">
          <div className="create-corrective-action-card__title">
            <CalendarClock
              size={25}
              aria-hidden="true"
            />

            <div>
              <h2>
                Planification et responsabilité
              </h2>

              <p>
                Affectez l’action et fixez son
                niveau de priorité.
              </p>
            </div>
          </div>

          <div className="create-corrective-action-fields">
            <label>
              <span>Priorité *</span>

              <select
                value={priority}
                onChange={(event) =>
                  setPriority(
                    event.target
                      .value as CorrectiveActionPriority,
                  )
                }
              >
                {priorityOptions.map(
                  (option) => (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  ),
                )}
              </select>
            </label>

            <label>
              <span>
                Responsable affecté *
              </span>

              <span className="create-corrective-action-control">
                <UserRound
                  size={19}
                  aria-hidden="true"
                />

                <select
                  value={responsibleId}
                  required
                  onChange={(event) =>
                    setResponsibleId(
                      event.target.value,
                    )
                  }
                >
                  <option value="">
                    Sélectionner un responsable
                  </option>

                  {assignees.map(
                    (assignee) => (
                      <option
                        key={assignee.id}
                        value={assignee.id}
                      >
                        {getFullName(
                          assignee,
                        )}
                        {' · '}
                        {
                          assignee.role
                            .name
                        }
                      </option>
                    ),
                  )}
                </select>
              </span>
            </label>

            <label>
              <span>Date d’échéance *</span>

              <span className="create-corrective-action-control">
                <CalendarClock
                  size={19}
                  aria-hidden="true"
                />

                <input
                  type="date"
                  value={dueDate}
                  min={getToday()}
                  required
                  onChange={(event) =>
                    setDueDate(
                      event.target.value,
                    )
                  }
                />
              </span>
            </label>

            <div className="create-corrective-action-site">
              <MapPin
                size={20}
                aria-hidden="true"
              />

              <span>
                <small>Site concerné</small>

                <strong>
                  {
                    nonConformity.site
                      .name
                  }
                </strong>
              </span>
            </div>
          </div>
        </section>

        <footer className="create-corrective-action-footer">
          <button
            className="create-corrective-action-cancel"
            type="button"
            disabled={isSubmitting}
            onClick={() =>
              navigate(
                `/non-conformities/${nonConformity.id}`,
              )
            }
          >
            Annuler
          </button>

          <button
            className="create-corrective-action-submit"
            type="submit"
            disabled={
              isSubmitting ||
              assignees.length === 0
            }
          >
            {isSubmitting ? (
              <LoaderCircle
                className="create-corrective-action-spin"
                size={20}
                aria-hidden="true"
              />
            ) : (
              <Save
                size={20}
                aria-hidden="true"
              />
            )}

            {isSubmitting
              ? 'Création...'
              : 'Créer l’action corrective'}
          </button>
        </footer>
      </form>
    </main>
  )
}