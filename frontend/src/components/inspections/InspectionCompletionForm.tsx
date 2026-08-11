import {
  CheckCircle2,
  LoaderCircle,
} from 'lucide-react'
import {
  useState,
  type FormEvent,
} from 'react'

import { getApiErrorMessage } from '../../services/auth.service'
import { completeInspection } from '../../services/inspection.service'

import './InspectionCompletionForm.css'

interface InspectionCompletionFormProps {
  inspectionId: number
  defaultSignatureName: string
  isReady: boolean
  onCompleted: () => void
}

export function InspectionCompletionForm({
  inspectionId,
  defaultSignatureName,
  isReady,
  onCompleted,
}: InspectionCompletionFormProps) {
  const [
    generalObservation,
    setGeneralObservation,
  ] = useState('')

  const [
    signatureName,
    setSignatureName,
  ] = useState(defaultSignatureName)

  const [isConfirmed, setIsConfirmed] =
    useState(false)

  const [isSubmitting, setIsSubmitting] =
    useState(false)

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null)

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()
    setErrorMessage(null)

    if (!isReady) {
      setErrorMessage(
        'Toutes les questions obligatoires doivent être renseignées.',
      )
      return
    }

    if (
      signatureName.trim().length < 2
    ) {
      setErrorMessage(
        'Le nom du signataire est obligatoire.',
      )
      return
    }

    if (!isConfirmed) {
      setErrorMessage(
        'Confirmez l’exactitude des informations avant la finalisation.',
      )
      return
    }

    setIsSubmitting(true)

    try {
      await completeInspection(
        inspectionId,
        {
          signatureName:
            signatureName.trim(),

          generalObservation:
            generalObservation.trim() ||
            undefined,
        },
      )

      onCompleted()
    } catch (error: unknown) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Impossible de finaliser cette inspection.',
        ),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="inspection-completion-form">
      <header>
        <div className="inspection-completion-form__icon">
          <CheckCircle2 size={25} />
        </div>

        <div>
          <p>Clôture du contrôle</p>
          <h2>Finaliser l’inspection</h2>

          <span>
            Vérifiez les réponses avant de
            clôturer définitivement
            l’inspection.
          </span>
        </div>
      </header>

      {!isReady && (
        <div className="inspection-completion-form__warning">
          Certaines questions obligatoires
          ne sont pas encore renseignées.
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <label>
          <span>Observation générale</span>

          <textarea
            rows={5}
            value={generalObservation}
            placeholder="Résumé du contrôle, constats importants et recommandations..."
            onChange={(event) =>
              setGeneralObservation(
                event.target.value,
              )
            }
          />
        </label>

        <label>
          <span>Nom du signataire *</span>

          <input
            type="text"
            value={signatureName}
            placeholder="Nom complet de l’inspecteur"
            onChange={(event) =>
              setSignatureName(
                event.target.value,
              )
            }
          />
        </label>

        <label className="inspection-completion-form__confirmation">
          <input
            type="checkbox"
            checked={isConfirmed}
            onChange={(event) =>
              setIsConfirmed(
                event.target.checked,
              )
            }
          />

          <span>
            Je confirme que les réponses et
            les observations enregistrées
            sont exactes.
          </span>
        </label>

        {errorMessage && (
          <div className="inspection-completion-form__error">
            {errorMessage}
          </div>
        )}

        <div className="inspection-completion-form__footer">
          <p>
            Cette opération calculera le
            taux de conformité et clôturera
            l’inspection.
          </p>

          <button
            type="submit"
            disabled={
              !isReady ||
              isSubmitting
            }
          >
            {isSubmitting ? (
              <>
                <LoaderCircle
                  className="inspection-detail-spin"
                  size={18}
                />
                Finalisation...
              </>
            ) : (
              <>
                <CheckCircle2 size={18} />
                Finaliser l’inspection
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  )
}