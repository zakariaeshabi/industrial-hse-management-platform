import {
  CheckCircle2,
  LoaderCircle,
  Save,
} from 'lucide-react'
import {
  useState,
  type FormEvent,
} from 'react'

import { getApiErrorMessage } from '../../services/auth.service'
import {
  saveInspectionAnswer,
  type SaveInspectionAnswerInput,
} from '../../services/inspection.service'
import type {
  InspectionQuestion,
} from '../../types/inspection'

import './InspectionQuestionForm.css'

interface InspectionQuestionFormProps {
  inspectionId: number
  question: InspectionQuestion
  onSaved: () => void
}

export function InspectionQuestionForm({
  inspectionId,
  question,
  onSaved,
}: InspectionQuestionFormProps) {
  const answer = question.answer

  const [booleanValue, setBooleanValue] =
    useState(
      answer?.responseBoolean === true
        ? 'true'
        : answer?.responseBoolean === false
          ? 'false'
          : '',
    )

  const [textValue, setTextValue] =
    useState(answer?.responseText ?? '')

  const [numberValue, setNumberValue] =
    useState(
      answer?.responseNumber === null ||
        answer?.responseNumber === undefined
        ? ''
        : String(answer.responseNumber),
    )

  const [
    selectedOptionId,
    setSelectedOptionId,
  ] = useState(
    answer?.selectedOptionId === null ||
      answer?.selectedOptionId === undefined
      ? ''
      : String(answer.selectedOptionId),
  )

  const [
    selectedOptionIds,
    setSelectedOptionIds,
  ] = useState<number[]>(
    answer?.selectedOptionIds ?? [],
  )

  const [comment, setComment] =
    useState(answer?.comment ?? '')

  const [isSaving, setIsSaving] =
    useState(false)

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null)

  const [successMessage, setSuccessMessage] =
    useState<string | null>(null)

  const buildPayload =
    (): SaveInspectionAnswerInput | null => {
      let response:
        SaveInspectionAnswerInput

      switch (question.responseType) {
        case 'YES_NO':
          if (!booleanValue) {
            setErrorMessage(
              'Sélectionnez Oui ou Non.',
            )
            return null
          }

          response = {
            responseBoolean:
              booleanValue === 'true',
          }
          break

        case 'TEXT':
          if (!textValue.trim()) {
            setErrorMessage(
              'Saisissez une réponse.',
            )
            return null
          }

          response = {
            responseText: textValue.trim(),
          }
          break

        case 'NUMBER': {
          const parsedValue =
            Number(numberValue)

          if (
            !numberValue.trim() ||
            !Number.isFinite(parsedValue)
          ) {
            setErrorMessage(
              'Saisissez une valeur numérique valide.',
            )
            return null
          }

          response = {
            responseNumber: parsedValue,
          }
          break
        }

        case 'SINGLE_CHOICE':
          if (!selectedOptionId) {
            setErrorMessage(
              'Sélectionnez une option.',
            )
            return null
          }

          response = {
            selectedOptionId:
              Number(selectedOptionId),
          }
          break

        case 'MULTIPLE_CHOICE':
          if (
            selectedOptionIds.length === 0
          ) {
            setErrorMessage(
              'Sélectionnez au moins une option.',
            )
            return null
          }

          response = {
            selectedOptionIds,
          }
          break
      }

      if (comment.trim()) {
        response.comment = comment.trim()
      }

      return response
    }

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    setErrorMessage(null)
    setSuccessMessage(null)

    const payload = buildPayload()

    if (!payload) return

    setIsSaving(true)

    try {
      await saveInspectionAnswer(
        inspectionId,
        question.id,
        payload,
      )

      setSuccessMessage(
        'Réponse enregistrée avec succès.',
      )

      onSaved()
    } catch (error: unknown) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Impossible d’enregistrer cette réponse.',
        ),
      )
    } finally {
      setIsSaving(false)
    }
  }

  const toggleMultipleOption = (
    optionId: number,
  ) => {
    setSelectedOptionIds((current) =>
      current.includes(optionId)
        ? current.filter(
            (id) => id !== optionId,
          )
        : [...current, optionId],
    )
  }

  return (
    <form
      className="inspection-answer-form"
      onSubmit={handleSubmit}
    >
      {question.responseType ===
        'YES_NO' && (
        <div className="inspection-answer-choices">
          <label>
            <input
              type="radio"
              name={`question-${question.id}`}
              value="true"
              checked={
                booleanValue === 'true'
              }
              onChange={(event) =>
                setBooleanValue(
                  event.target.value,
                )
              }
            />
            <span>Oui</span>
          </label>

          <label>
            <input
              type="radio"
              name={`question-${question.id}`}
              value="false"
              checked={
                booleanValue === 'false'
              }
              onChange={(event) =>
                setBooleanValue(
                  event.target.value,
                )
              }
            />
            <span>Non</span>
          </label>
        </div>
      )}

      {question.responseType ===
        'TEXT' && (
        <textarea
          rows={4}
          value={textValue}
          placeholder="Saisissez votre réponse..."
          onChange={(event) =>
            setTextValue(event.target.value)
          }
        />
      )}

      {question.responseType ===
        'NUMBER' && (
        <input
          type="number"
          step="any"
          value={numberValue}
          placeholder="Valeur mesurée"
          onChange={(event) =>
            setNumberValue(
              event.target.value,
            )
          }
        />
      )}

      {question.responseType ===
        'SINGLE_CHOICE' && (
        <div className="inspection-answer-options">
          {question.options.map((option) => (
            <label key={option.id}>
              <input
                type="radio"
                name={`question-${question.id}`}
                value={option.id}
                checked={
                  selectedOptionId ===
                  String(option.id)
                }
                onChange={(event) =>
                  setSelectedOptionId(
                    event.target.value,
                  )
                }
              />

              <span>{option.label}</span>
            </label>
          ))}
        </div>
      )}

      {question.responseType ===
        'MULTIPLE_CHOICE' && (
        <div className="inspection-answer-options">
          {question.options.map((option) => (
            <label key={option.id}>
              <input
                type="checkbox"
                checked={selectedOptionIds.includes(
                  option.id,
                )}
                onChange={() =>
                  toggleMultipleOption(
                    option.id,
                  )
                }
              />

              <span>{option.label}</span>
            </label>
          ))}
        </div>
      )}

      <label className="inspection-answer-comment">
        <span>Commentaire facultatif</span>

        <textarea
          rows={2}
          value={comment}
          placeholder="Observation, précision ou anomalie constatée..."
          onChange={(event) =>
            setComment(event.target.value)
          }
        />
      </label>

      {errorMessage && (
        <p className="inspection-answer-message inspection-answer-message--error">
          {errorMessage}
        </p>
      )}

      {successMessage && (
        <p className="inspection-answer-message inspection-answer-message--success">
          <CheckCircle2 size={17} />
          {successMessage}
        </p>
      )}

      <div className="inspection-answer-form__footer">
        {question.answer && (
          <span>
            Une réponse est déjà enregistrée.
            Vous pouvez la modifier.
          </span>
        )}

        <button
          type="submit"
          disabled={isSaving}
        >
          {isSaving ? (
            <>
              <LoaderCircle
                className="inspection-detail-spin"
                size={18}
              />
              Enregistrement...
            </>
          ) : (
            <>
              <Save size={18} />
              Enregistrer la réponse
            </>
          )}
        </button>
      </div>
    </form>
  )
}