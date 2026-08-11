import { isAxiosError } from 'axios'
import {
  ArrowLeft,
  CircleAlert,
  ClipboardPlus,
  Plus,
  Save,
  Trash2,
} from 'lucide-react'
import {
  useEffect,
  useState,
  type FormEvent,
} from 'react'
import { useNavigate } from 'react-router'

import {
  createChecklist,
  fetchChecklistCategories,
} from '../services/checklist.service'
import type {
  ChecklistCategory,
  ChecklistQuestionOptionInput,
  ChecklistResponseType,
  CreateChecklistInput,
} from '../types/checklist'

import './CreateChecklistPage.css'

interface OptionDraft
  extends ChecklistQuestionOptionInput {
  id: string
}

interface QuestionDraft {
  id: string
  sectionName: string
  questionText: string
  helpText: string
  responseType: ChecklistResponseType
  isRequired: boolean
  isCritical: boolean
  expectedValue: string
  weight: number
  options: OptionDraft[]
}

interface ApiErrorData {
  message?: string
  errors?: Record<string, string[]>
}

let draftSequence = 0

function createDraftId(prefix: string): string {
  draftSequence += 1

  return `${prefix}-${Date.now()}-${draftSequence}`
}

function createEmptyOption(
  number: number,
): OptionDraft {
  return {
    id: createDraftId('option'),
    label: '',
    optionValue: `OPTION_${number}`,
    isCompliant: null,
  }
}

function createEmptyQuestion(): QuestionDraft {
  return {
    id: createDraftId('question'),
    sectionName: '',
    questionText: '',
    helpText: '',
    responseType: 'YES_NO',
    isRequired: true,
    isCritical: false,
    expectedValue: '',
    weight: 1,
    options: [],
  }
}

function isChoiceResponse(
  responseType: ChecklistResponseType,
): boolean {
  return (
    responseType === 'SINGLE_CHOICE' ||
    responseType === 'MULTIPLE_CHOICE'
  )
}

function getApiErrorMessage(error: unknown): string {
  if (isAxiosError<ApiErrorData>(error)) {
    const responseMessage =
      error.response?.data.message

    const fieldErrors =
      error.response?.data.errors

    const firstFieldError = fieldErrors
      ? Object.values(fieldErrors).flat()[0]
      : undefined

    return (
      firstFieldError ??
      responseMessage ??
      'Impossible de créer la checklist.'
    )
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Impossible de créer la checklist.'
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

export function CreateChecklistPage() {
  const navigate = useNavigate()

  const [categories, setCategories] =
    useState<ChecklistCategory[]>([])

  const [reference, setReference] =
    useState('')

  const [title, setTitle] =
    useState('')

  const [description, setDescription] =
    useState('')

  const [categoryCode, setCategoryCode] =
    useState('')

  const [
    estimatedDurationMinutes,
    setEstimatedDurationMinutes,
  ] = useState('')

  const [questions, setQuestions] =
    useState<QuestionDraft[]>(() => [
      createEmptyQuestion(),
    ])

  const [isLoadingCategories, setIsLoadingCategories] =
    useState(true)

  const [isSubmitting, setIsSubmitting] =
    useState(false)

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null)

  useEffect(() => {
    let isCancelled = false

    fetchChecklistCategories()
      .then((categoryList) => {
        if (isCancelled) return

        setCategories(categoryList)

        if (categoryList[0]) {
          setCategoryCode(categoryList[0].code)
        }
      })
      .catch((error: unknown) => {
        console.error(
          'Erreur de chargement des catégories :',
          error,
        )

        if (!isCancelled) {
          setErrorMessage(
            'Impossible de charger les catégories.',
          )
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoadingCategories(false)
        }
      })

    return () => {
      isCancelled = true
    }
  }, [])

  const updateQuestion = <
    Key extends keyof QuestionDraft,
  >(
    questionId: string,
    key: Key,
    value: QuestionDraft[Key],
  ) => {
    setQuestions((currentQuestions) =>
      currentQuestions.map((question) =>
        question.id === questionId
          ? {
              ...question,
              [key]: value,
            }
          : question,
      ),
    )
  }

  const changeResponseType = (
    questionId: string,
    responseType: ChecklistResponseType,
  ) => {
    setQuestions((currentQuestions) =>
      currentQuestions.map((question) => {
        if (question.id !== questionId) {
          return question
        }

        if (isChoiceResponse(responseType)) {
          const options =
            question.options.length >= 2
              ? question.options
              : [
                  createEmptyOption(1),
                  createEmptyOption(2),
                ]

          return {
            ...question,
            responseType,
            options,
          }
        }

        return {
          ...question,
          responseType,
          options: [],
        }
      }),
    )
  }

  const addQuestion = () => {
    setQuestions((currentQuestions) => [
      ...currentQuestions,
      createEmptyQuestion(),
    ])
  }

  const removeQuestion = (
    questionId: string,
  ) => {
    setQuestions((currentQuestions) => {
      if (currentQuestions.length === 1) {
        return currentQuestions
      }

      return currentQuestions.filter(
        (question) =>
          question.id !== questionId,
      )
    })
  }

  const addOption = (questionId: string) => {
    setQuestions((currentQuestions) =>
      currentQuestions.map((question) =>
        question.id === questionId
          ? {
              ...question,
              options: [
                ...question.options,
                createEmptyOption(
                  question.options.length + 1,
                ),
              ],
            }
          : question,
      ),
    )
  }

  const updateOption = (
    questionId: string,
    optionId: string,
    changes: Partial<OptionDraft>,
  ) => {
    setQuestions((currentQuestions) =>
      currentQuestions.map((question) =>
        question.id === questionId
          ? {
              ...question,
              options: question.options.map(
                (option) =>
                  option.id === optionId
                    ? {
                        ...option,
                        ...changes,
                      }
                    : option,
              ),
            }
          : question,
      ),
    )
  }

  const removeOption = (
    questionId: string,
    optionId: string,
  ) => {
    setQuestions((currentQuestions) =>
      currentQuestions.map((question) => {
        if (
          question.id !== questionId ||
          question.options.length <= 2
        ) {
          return question
        }

        return {
          ...question,
          options: question.options.filter(
            (option) =>
              option.id !== optionId,
          ),
        }
      }),
    )
  }

  const validateForm = (): string | null => {
    const normalizedReference =
      reference.trim().toUpperCase()

    if (
      !/^[A-Z0-9_-]{3,50}$/.test(
        normalizedReference,
      )
    ) {
      return 'La référence doit contenir entre 3 et 50 lettres majuscules, chiffres, tirets ou underscores.'
    }

    if (title.trim().length < 3) {
      return 'Le titre doit contenir au moins 3 caractères.'
    }

    if (!categoryCode) {
      return 'La catégorie est obligatoire.'
    }

    if (estimatedDurationMinutes) {
      const duration = Number(
        estimatedDurationMinutes,
      )

      if (
        !Number.isInteger(duration) ||
        duration < 1 ||
        duration > 1440
      ) {
        return 'La durée doit être comprise entre 1 et 1440 minutes.'
      }
    }

    if (questions.length === 0) {
      return 'Ajoutez au moins une question.'
    }

    for (
      let index = 0;
      index < questions.length;
      index += 1
    ) {
      const question = questions[index]

      if (!question) continue

      if (question.questionText.trim().length < 3) {
        return `La question ${index + 1} doit contenir au moins 3 caractères.`
      }

      if (
        !Number.isFinite(question.weight) ||
        question.weight <= 0 ||
        question.weight > 100
      ) {
        return `Le poids de la question ${index + 1} doit être compris entre 0 et 100.`
      }

      if (isChoiceResponse(question.responseType)) {
        if (question.options.length < 2) {
          return `La question ${index + 1} doit contenir au moins deux options.`
        }

        const optionValues =
          question.options.map((option) =>
            option.optionValue
              .trim()
              .toLowerCase(),
          )

        if (
          new Set(optionValues).size !==
          optionValues.length
        ) {
          return `Les valeurs des options de la question ${index + 1} doivent être uniques.`
        }

        const hasInvalidOption =
          question.options.some(
            (option) =>
              !option.label.trim() ||
              !option.optionValue.trim(),
          )

        if (hasInvalidOption) {
          return `Complétez toutes les options de la question ${index + 1}.`
        }
      }
    }

    return null
  }

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    const validationError = validateForm()

    if (validationError) {
      setErrorMessage(validationError)
      return
    }

    const input: CreateChecklistInput = {
      reference: reference.trim().toUpperCase(),
      title: title.trim(),
      description:
        description.trim() || undefined,
      categoryCode,
      estimatedDurationMinutes:
        estimatedDurationMinutes
          ? Number(estimatedDurationMinutes)
          : undefined,

      questions: questions.map((question) => ({
        sectionName:
          question.sectionName.trim() ||
          undefined,
        questionText:
          question.questionText.trim(),
        helpText:
          question.helpText.trim() ||
          undefined,
        responseType: question.responseType,
        isRequired: question.isRequired,
        isCritical: question.isCritical,
        expectedValue:
          question.expectedValue.trim() ||
          undefined,
        weight: Number(question.weight),

        options: question.options.map(
          (option) => ({
            label: option.label.trim(),
            optionValue:
              option.optionValue
                .trim()
                .toUpperCase(),
            isCompliant:
              option.isCompliant ?? null,
          }),
        ),
      })),
    }

    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      await createChecklist(input)
      navigate('/checklists', {
        replace: true,
      })
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="create-checklist-page">
      <button
        className="create-checklist-page__back"
        type="button"
        onClick={() => navigate('/checklists')}
      >
        <ArrowLeft size={18} />
        Retour aux checklists
      </button>

      <header className="create-checklist-page__header">
        <div>
          <p className="create-checklist-page__eyebrow">
            Nouveau référentiel
          </p>

          <h1>Créer une checklist</h1>

          <p>
            Définissez les informations générales et les
            questions utilisées pendant l’inspection.
          </p>
        </div>

        <div className="create-checklist-page__icon">
          <ClipboardPlus size={30} />
        </div>
      </header>

      <form
        className="create-checklist-form"
        onSubmit={handleSubmit}
      >
        {errorMessage && (
          <div
            className="create-checklist-error"
            role="alert"
          >
            <CircleAlert size={20} />
            <span>{errorMessage}</span>
          </div>
        )}

        <section className="create-checklist-card">
          <div className="create-checklist-card__heading">
            <span>01</span>

            <div>
              <h2>Informations générales</h2>
              <p>
                Identification et classification du
                référentiel.
              </p>
            </div>
          </div>

          <div className="create-checklist-grid">
            <label>
              <span>Référence *</span>

              <input
                required
                maxLength={50}
                value={reference}
                placeholder="CHK-ELEC-001"
                onChange={(event) =>
                  setReference(
                    event.target.value.toUpperCase(),
                  )
                }
              />
            </label>

            <label>
              <span>Catégorie *</span>

              <select
                required
                value={categoryCode}
                disabled={isLoadingCategories}
                onChange={(event) =>
                  setCategoryCode(
                    event.target.value,
                  )
                }
              >
                {isLoadingCategories && (
                  <option value="">
                    Chargement...
                  </option>
                )}

                {categories.map((category) => (
                  <option
                    key={category.id}
                    value={category.code}
                  >
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="create-checklist-grid__wide">
              <span>Titre *</span>

              <input
                required
                minLength={3}
                maxLength={200}
                value={title}
                placeholder="Inspection des installations électriques"
                onChange={(event) =>
                  setTitle(event.target.value)
                }
              />
            </label>

            <label>
              <span>Durée estimée</span>

              <div className="create-checklist-duration">
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={estimatedDurationMinutes}
                  placeholder="30"
                  onChange={(event) =>
                    setEstimatedDurationMinutes(
                      event.target.value,
                    )
                  }
                />

                <small>minutes</small>
              </div>
            </label>

            <label className="create-checklist-grid__wide">
              <span>Description</span>

              <textarea
                rows={4}
                maxLength={5000}
                value={description}
                placeholder="Objectifs et périmètre de cette checklist..."
                onChange={(event) =>
                  setDescription(
                    event.target.value,
                  )
                }
              />
            </label>
          </div>
        </section>

        <section className="create-checklist-card">
          <div className="create-checklist-card__heading create-checklist-card__heading--questions">
            <div className="create-checklist-card__title">
              <span>02</span>

              <div>
                <h2>Questions de contrôle</h2>
                <p>
                  {questions.length} question(s)
                  configurée(s).
                </p>
              </div>
            </div>

            <button
              className="create-checklist-add-button"
              type="button"
              onClick={addQuestion}
            >
              <Plus size={18} />
              Ajouter une question
            </button>
          </div>

          <div className="checklist-question-list">
            {questions.map(
              (question, questionIndex) => (
                <article
                  className="checklist-question-editor"
                  key={question.id}
                >
                  <header>
                    <strong>
                      Question {questionIndex + 1}
                    </strong>

                    <button
                      type="button"
                      title="Supprimer la question"
                      disabled={questions.length === 1}
                      onClick={() =>
                        removeQuestion(question.id)
                      }
                    >
                      <Trash2 size={17} />
                    </button>
                  </header>

                  <div className="checklist-question-grid">
                    <label>
                      <span>Section</span>

                      <input
                        maxLength={150}
                        value={question.sectionName}
                        placeholder="Équipements de protection"
                        onChange={(event) =>
                          updateQuestion(
                            question.id,
                            'sectionName',
                            event.target.value,
                          )
                        }
                      />
                    </label>

                    <label>
                      <span>Type de réponse *</span>

                      <select
                        value={question.responseType}
                        onChange={(event) =>
                          changeResponseType(
                            question.id,
                            event.target
                              .value as ChecklistResponseType,
                          )
                        }
                      >
                        {Object.entries(
                          responseTypeLabels,
                        ).map(
                          ([value, label]) => (
                            <option
                              key={value}
                              value={value}
                            >
                              {label}
                            </option>
                          ),
                        )}
                      </select>
                    </label>

                    <label className="checklist-question-grid__wide">
                      <span>Question *</span>

                      <textarea
                        required
                        rows={3}
                        maxLength={2000}
                        value={question.questionText}
                        placeholder="Les équipements sont-ils en bon état ?"
                        onChange={(event) =>
                          updateQuestion(
                            question.id,
                            'questionText',
                            event.target.value,
                          )
                        }
                      />
                    </label>

                    <label className="checklist-question-grid__wide">
                      <span>Aide à l’inspecteur</span>

                      <input
                        maxLength={2000}
                        value={question.helpText}
                        placeholder="Indications facultatives..."
                        onChange={(event) =>
                          updateQuestion(
                            question.id,
                            'helpText',
                            event.target.value,
                          )
                        }
                      />
                    </label>

                    <label>
                      <span>Valeur attendue</span>

                      <input
                        maxLength={255}
                        value={question.expectedValue}
                        placeholder="Exemple : true"
                        onChange={(event) =>
                          updateQuestion(
                            question.id,
                            'expectedValue',
                            event.target.value,
                          )
                        }
                      />
                    </label>

                    <label>
                      <span>Poids *</span>

                      <input
                        type="number"
                        min={0.01}
                        max={100}
                        step={0.01}
                        value={question.weight}
                        onChange={(event) =>
                          updateQuestion(
                            question.id,
                            'weight',
                            Number(
                              event.target.value,
                            ),
                          )
                        }
                      />
                    </label>
                  </div>

                  <div className="checklist-question-switches">
                    <label>
                      <input
                        type="checkbox"
                        checked={question.isRequired}
                        onChange={(event) =>
                          updateQuestion(
                            question.id,
                            'isRequired',
                            event.target.checked,
                          )
                        }
                      />
                      Réponse obligatoire
                    </label>

                    <label>
                      <input
                        type="checkbox"
                        checked={question.isCritical}
                        onChange={(event) =>
                          updateQuestion(
                            question.id,
                            'isCritical',
                            event.target.checked,
                          )
                        }
                      />
                      Question critique
                    </label>
                  </div>

                  {isChoiceResponse(
                    question.responseType,
                  ) && (
                    <div className="checklist-options-editor">
                      <div className="checklist-options-editor__heading">
                        <strong>Options de réponse</strong>

                        <button
                          type="button"
                          onClick={() =>
                            addOption(question.id)
                          }
                        >
                          <Plus size={16} />
                          Ajouter une option
                        </button>
                      </div>

                      {question.options.map(
                        (option, optionIndex) => (
                          <div
                            className="checklist-option-row"
                            key={option.id}
                          >
                            <span>
                              {optionIndex + 1}
                            </span>

                            <input
                              value={option.label}
                              placeholder="Libellé"
                              onChange={(event) =>
                                updateOption(
                                  question.id,
                                  option.id,
                                  {
                                    label:
                                      event.target.value,
                                  },
                                )
                              }
                            />

                            <input
                              value={option.optionValue}
                              placeholder="VALEUR"
                              onChange={(event) =>
                                updateOption(
                                  question.id,
                                  option.id,
                                  {
                                    optionValue:
                                      event.target.value
                                        .toUpperCase(),
                                  },
                                )
                              }
                            />

                            <select
                              value={
                                option.isCompliant === null
                                  ? 'neutral'
                                  : option.isCompliant
                                    ? 'true'
                                    : 'false'
                              }
                              onChange={(event) => {
                                const value =
                                  event.target.value

                                updateOption(
                                  question.id,
                                  option.id,
                                  {
                                    isCompliant:
                                      value === 'neutral'
                                        ? null
                                        : value === 'true',
                                  },
                                )
                              }}
                            >
                              <option value="neutral">
                                Neutre
                              </option>
                              <option value="true">
                                Conforme
                              </option>
                              <option value="false">
                                Non conforme
                              </option>
                            </select>

                            <button
                              type="button"
                              disabled={
                                question.options
                                  .length <= 2
                              }
                              onClick={() =>
                                removeOption(
                                  question.id,
                                  option.id,
                                )
                              }
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ),
                      )}
                    </div>
                  )}
                </article>
              ),
            )}
          </div>
        </section>

        <footer className="create-checklist-actions">
          <button
            className="create-checklist-cancel"
            type="button"
            disabled={isSubmitting}
            onClick={() =>
              navigate('/checklists')
            }
          >
            Annuler
          </button>

          <button
            className="primary-button"
            type="submit"
            disabled={
              isSubmitting ||
              isLoadingCategories
            }
          >
            <Save size={18} />

            {isSubmitting
              ? 'Enregistrement...'
              : 'Enregistrer le brouillon'}
          </button>
        </footer>
      </form>
    </main>
  )
}