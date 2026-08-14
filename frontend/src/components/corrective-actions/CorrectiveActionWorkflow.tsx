import {
  CheckCircle2,
  LoaderCircle,
  Save,
  ShieldCheck,
} from 'lucide-react'
import {
  useState,
  type FormEvent,
} from 'react'

import {
  fetchCorrectiveActionDetail,
  updateCorrectiveActionProgress,
  verifyCorrectiveAction,
} from '../../services/corrective-action.service'
import type {
  CorrectiveActionDetail,
} from '../../types/corrective-action'

import './CorrectiveActionWorkflow.css'

interface CorrectiveActionWorkflowProps {
  action: CorrectiveActionDetail

  onUpdated: (
    action: CorrectiveActionDetail,
  ) => void
}

export function CorrectiveActionWorkflow({
  action,
  onUpdated,
}: CorrectiveActionWorkflowProps) {
  const [progressPercent, setProgressPercent] =
    useState(action.progressPercent)

  const [completionNotes, setCompletionNotes] =
    useState(
      action.completionNotes ?? '',
    )

  const [isSaving, setIsSaving] =
    useState(false)

  const [isVerifying, setIsVerifying] =
    useState(false)

  const [
    errorMessage,
    setErrorMessage,
  ] = useState<string | null>(null)

  const [
    successMessage,
    setSuccessMessage,
  ] = useState<string | null>(null)

  const canUpdateProgress = [
    'PLANNED',
    'IN_PROGRESS',
  ].includes(action.status)

  const canVerify =
    action.status ===
      'PENDING_VERIFICATION' &&
    action.progressPercent === 100

  const reloadAction = async () => {
    const updatedAction =
      await fetchCorrectiveActionDetail(
        action.id,
      )

    onUpdated(updatedAction)
  }

  const handleProgressSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    if (
      progressPercent <
      action.progressPercent
    ) {
      setErrorMessage(
        'La progression ne peut pas être diminuée.',
      )

      return
    }

    if (
      progressPercent === 100 &&
      completionNotes.trim().length < 5
    ) {
      setErrorMessage(
        'Les notes de réalisation sont obligatoires à 100 %.',
      )

      return
    }

    setIsSaving(true)
    setErrorMessage(null)
    setSuccessMessage(null)

    try {
      await updateCorrectiveActionProgress(
        action.id,
        {
          progressPercent,
          completionNotes:
            completionNotes.trim() ||
            undefined,
        },
      )

      await reloadAction()

      setSuccessMessage(
        progressPercent === 100
          ? 'Action terminée et envoyée à la vérification.'
          : 'Progression mise à jour avec succès.',
      )
    } catch (error: unknown) {
      console.error(
        'Mise à jour de la progression impossible :',
        error,
      )

      setErrorMessage(
        'Impossible de mettre à jour la progression.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  const handleVerification = async () => {
    const confirmed = window.confirm(
      'Confirmer la vérification et la validation définitive de cette action ?',
    )

    if (!confirmed) {
      return
    }

    setIsVerifying(true)
    setErrorMessage(null)
    setSuccessMessage(null)

    try {
      await verifyCorrectiveAction(
        action.id,
      )

      await reloadAction()

      setSuccessMessage(
        'Action corrective vérifiée et validée.',
      )
    } catch (error: unknown) {
      console.error(
        'Vérification impossible :',
        error,
      )

      setErrorMessage(
        'Impossible de vérifier cette action corrective.',
      )
    } finally {
      setIsVerifying(false)
    }
  }

  if (
    !canUpdateProgress &&
    !canVerify
  ) {
    return (
      <section className="corrective-action-workflow corrective-action-workflow--completed">
        <CheckCircle2
          size={29}
          aria-hidden="true"
        />

        <div>
          <h2>
            Traitement terminé
          </h2>

          <p>
            Cette action corrective est
            clôturée et ne peut plus être
            modifiée.
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="corrective-action-workflow">
      <header className="corrective-action-workflow__header">
        <div>
          <h2>
            Pilotage du traitement
          </h2>

          <p>
            Mettez à jour l’avancement,
            documentez la réalisation puis
            validez l’action.
          </p>
        </div>

        <div className="corrective-action-workflow__current">
          <span>Progression actuelle</span>

          <strong>
            {action.progressPercent} %
          </strong>
        </div>
      </header>

      {errorMessage && (
        <div className="corrective-action-workflow__message corrective-action-workflow__message--error">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="corrective-action-workflow__message corrective-action-workflow__message--success">
          {successMessage}
        </div>
      )}

      {canUpdateProgress && (
        <form
          className="corrective-action-workflow__form"
          onSubmit={handleProgressSubmit}
        >
          <label>
            <span>
              Nouvelle progression :
              {' '}
              <strong>
                {progressPercent} %
              </strong>
            </span>

            <input
              type="range"
              min={Math.max(
                1,
                action.progressPercent,
              )}
              max={100}
              step={1}
              value={progressPercent}
              onChange={(event) =>
                setProgressPercent(
                  Number(
                    event.target.value,
                  ),
                )
              }
            />
          </label>

          <label>
            <span>
              Notes de réalisation
              {progressPercent === 100
                ? ' *'
                : ''}
            </span>

            <textarea
              value={completionNotes}
              maxLength={10000}
              placeholder={
                progressPercent === 100
                  ? 'Décrivez les travaux réalisés et les contrôles effectués...'
                  : 'Ajoutez une note sur l’avancement...'
              }
              required={
                progressPercent === 100
              }
              onChange={(event) =>
                setCompletionNotes(
                  event.target.value,
                )
              }
            />
          </label>

          <button
            type="submit"
            disabled={
              isSaving ||
              progressPercent <
                action.progressPercent
            }
          >
            {isSaving ? (
              <LoaderCircle
                className="corrective-action-workflow-spin"
                size={20}
                aria-hidden="true"
              />
            ) : (
              <Save
                size={20}
                aria-hidden="true"
              />
            )}

            {progressPercent === 100
              ? 'Terminer et envoyer à la vérification'
              : 'Enregistrer la progression'}
          </button>
        </form>
      )}

      {canVerify && (
        <div className="corrective-action-workflow__verification">
          <ShieldCheck
            size={36}
            aria-hidden="true"
          />

          <div>
            <h3>
              Action prête à être vérifiée
            </h3>

            <p>
              Contrôlez la réalisation avant
              de valider définitivement
              l’action corrective.
            </p>
          </div>

          <button
            type="button"
            disabled={isVerifying}
            onClick={handleVerification}
          >
            {isVerifying ? (
              <LoaderCircle
                className="corrective-action-workflow-spin"
                size={20}
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2
                size={20}
                aria-hidden="true"
              />
            )}

            Vérifier et valider
          </button>
        </div>
      )}
    </section>
  )
}