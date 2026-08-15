import {
  CheckCircle2,
  LockKeyhole,
} from 'lucide-react'
import {
  useState,
  type FormEvent,
} from 'react'

import { getApiErrorMessage } from '../../services/auth.service'
import { closeNonConformity } from '../../services/non-conformity.service'
import type { NonConformityStatus } from '../../types/non-conformity'

import './NonConformityClosurePanel.css'

interface NonConformityClosurePanelProps {
  nonConformityId: number
  status: NonConformityStatus
  onClosed: () => void
}

export function NonConformityClosurePanel({
  nonConformityId,
  status,
  onClosed,
}: NonConformityClosurePanelProps) {
  const [rootCause, setRootCause] =
    useState('')

  const [
    closureComment,
    setClosureComment,
  ] = useState('')

  const [isSubmitting, setIsSubmitting] =
    useState(false)

  const [
    errorMessage,
    setErrorMessage,
  ] = useState<string | null>(null)

  if (status === 'CLOSED') {
    return (
      <section className="nc-closure-panel nc-closure-panel--closed">
        <CheckCircle2
          size={34}
          aria-hidden="true"
        />

        <div>
          <h2>Non-conformité clôturée</h2>

          <p>
            Le traitement de cet écart est terminé
            et validé.
          </p>
        </div>
      </section>
    )
  }

  if (status !== 'PENDING_VERIFICATION') {
    return (
      <section className="nc-closure-panel nc-closure-panel--waiting">
        <LockKeyhole
          size={32}
          aria-hidden="true"
        />

        <div>
          <h2>Clôture non disponible</h2>

          <p>
            Toutes les actions correctives doivent
            atteindre 100 % et être vérifiées avant
            la clôture de cette non-conformité.
          </p>
        </div>
      </section>
    )
  }

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    const normalizedRootCause =
      rootCause.trim()

    const normalizedComment =
      closureComment.trim()

    if (
      normalizedRootCause.length < 5 ||
      normalizedComment.length < 5
    ) {
      setErrorMessage(
        'La cause racine et le commentaire doivent contenir au moins 5 caractères.',
      )

      return
    }

    const confirmed = window.confirm(
      'Confirmer la clôture définitive de cette non-conformité ?',
    )

    if (!confirmed) {
      return
    }

    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      await closeNonConformity(
        nonConformityId,
        {
          rootCause:
            normalizedRootCause,
          closureComment:
            normalizedComment,
        },
      )

      onClosed()
    } catch (error: unknown) {
      console.error(
        'Clôture de la non-conformité impossible :',
        error,
      )

      setErrorMessage(
        getApiErrorMessage(
          error,
          'Impossible de clôturer cette non-conformité.',
        ),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="nc-closure-panel">
      <header className="nc-closure-panel__header">
        <div>
          <p>Validation finale</p>

          <h2>
            Clôturer la non-conformité
          </h2>

          <span>
            Toutes les actions correctives sont
            terminées et validées.
          </span>
        </div>

        <CheckCircle2
          size={34}
          aria-hidden="true"
        />
      </header>

      <form
        className="nc-closure-form"
        onSubmit={handleSubmit}
      >
        <label>
          <span>Cause racine *</span>

          <textarea
            value={rootCause}
            required
            minLength={5}
            maxLength={10000}
            placeholder="Décrivez la cause principale ayant provoqué cet écart..."
            onChange={(event) =>
              setRootCause(
                event.target.value,
              )
            }
          />
        </label>

        <label>
          <span>
            Commentaire de clôture *
          </span>

          <textarea
            value={closureComment}
            required
            minLength={5}
            maxLength={10000}
            placeholder="Précisez les mesures réalisées et les résultats de la vérification..."
            onChange={(event) =>
              setClosureComment(
                event.target.value,
              )
            }
          />
        </label>

        {errorMessage && (
          <div
            className="nc-closure-form__error"
            role="alert"
          >
            {errorMessage}
          </div>
        )}

        <div className="nc-closure-form__actions">
          <button
            type="submit"
            disabled={isSubmitting}
          >
            <CheckCircle2
              size={20}
              aria-hidden="true"
            />

            {isSubmitting
              ? 'Clôture en cours...'
              : 'Clôturer définitivement'}
          </button>
        </div>
      </form>
    </section>
  )
}