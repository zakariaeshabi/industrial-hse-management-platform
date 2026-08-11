import {
  Activity,
  ArrowRight,
  Eye,
  EyeOff,
  Factory,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import {
  useState,
  type FormEvent,
} from 'react'
import {
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router'

import heroImage from '../assets/hero.png'
import { useAuth } from '../hooks/useAuth'
import {
  getApiErrorMessage,
} from '../services/auth.service'

import './LoginPage.css'

interface LoginLocationState {
  from?: {
    pathname?: string
  }
}

export function LoginPage() {
  const {
    login,
    isAuthenticated,
    isInitializing,
  } = useAuth()

  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] =
    useState('')
  const [showPassword, setShowPassword] =
    useState(false)
  const [isSubmitting, setIsSubmitting] =
    useState(false)
  const [errorMessage, setErrorMessage] =
    useState<string | null>(null)

  const locationState =
    location.state as
      | LoginLocationState
      | null

  const requestedPath =
    locationState?.from?.pathname

  const destination =
    requestedPath &&
    requestedPath !== '/login'
      ? requestedPath
      : '/'

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault()
    setErrorMessage(null)

    if (!email.trim() || !password) {
      setErrorMessage(
        'Veuillez renseigner votre adresse e-mail et votre mot de passe.',
      )

      return
    }

    try {
      setIsSubmitting(true)

      await login(email, password)

      navigate(destination, {
        replace: true,
      })
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Connexion impossible. Vérifiez vos identifiants.',
        ),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isInitializing) {
    return (
      <main
        className="auth-loading"
        aria-live="polite"
      >
        <LoaderCircle
          className="auth-loading__spinner"
          size={38}
          aria-hidden="true"
        />

        <p>Vérification de votre session…</p>
      </main>
    )
  }

  if (isAuthenticated) {
    return (
      <Navigate
        replace
        to={destination}
      />
    )
  }

  return (
    <main className="login-page">
      <section
        className="login-page__visual"
        aria-label="Site industriel JFC2"
      >
        <img
          className="login-page__image"
          src={heroImage}
          alt=""
        />

        <div className="login-page__overlay" />

        <div className="login-page__visual-content">
          <div className="login-brand login-brand--light">
            <span className="login-brand__icon">
              <Activity
                size={25}
                aria-hidden="true"
              />
            </span>

            <span>
              <strong>HSE JFC2</strong>
              <small>Command Center</small>
            </span>
          </div>

          <div className="login-page__hero-copy">
            <span className="login-page__site">
              <Factory
                size={17}
                aria-hidden="true"
              />
              Jorf Fertilizers Company 2
            </span>

            <h1>
              Pilotez la sécurité avec une vision claire.
            </h1>

            <p>
              Centralisez les inspections, les incidents,
              les non-conformités et les actions correctives
              depuis une plateforme HSE sécurisée.
            </p>
          </div>

          <div className="login-page__security">
            <ShieldCheck
              size={20}
              aria-hidden="true"
            />

            <span>
              Accès protégé par authentification et contrôle
              des permissions
            </span>
          </div>
        </div>
      </section>

      <section className="login-page__panel">
        <div className="login-card">
          <div className="login-brand login-brand--mobile">
            <span className="login-brand__icon">
              <Activity
                size={24}
                aria-hidden="true"
              />
            </span>

            <span>
              <strong>HSE JFC2</strong>
              <small>Command Center</small>
            </span>
          </div>

          <div className="login-card__heading">
            <span className="login-card__eyebrow">
              Accès sécurisé
            </span>

            <h2>Bienvenue</h2>

            <p>
              Connectez-vous avec votre compte professionnel
              pour accéder à votre espace HSE.
            </p>
          </div>

          <form
            className="login-form"
            onSubmit={handleSubmit}
            noValidate
          >
            <label htmlFor="login-email">
              Adresse e-mail
            </label>

            <div className="login-field">
              <Mail
                className="login-field__icon"
                size={19}
                aria-hidden="true"
              />

              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                placeholder="prenom.nom@hse-jfc2.local"
                autoComplete="email"
                maxLength={190}
                disabled={isSubmitting}
              />
            </div>

            <label htmlFor="login-password">
              Mot de passe
            </label>

            <div className="login-field">
              <LockKeyhole
                className="login-field__icon"
                size={19}
                aria-hidden="true"
              />

              <input
                id="login-password"
                type={
                  showPassword
                    ? 'text'
                    : 'password'
                }
                value={password}
                onChange={(event) =>
                  setPassword(
                    event.target.value,
                  )
                }
                placeholder="Votre mot de passe"
                autoComplete="current-password"
                               maxLength={128}
                disabled={isSubmitting}
              />

              <button
                className="login-field__toggle"
                type="button"
                onClick={() =>
                  setShowPassword(
                    (current) => !current,
                  )
                }
                aria-label={
                  showPassword
                    ? 'Masquer le mot de passe'
                    : 'Afficher le mot de passe'
                }
                aria-pressed={showPassword}
              >
                {showPassword ? (
                  <EyeOff
                    size={19}
                    aria-hidden="true"
                  />
                ) : (
                  <Eye
                    size={19}
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>

            {errorMessage && (
              <div
                className="login-form__error"
                role="alert"
              >
                {errorMessage}
              </div>
            )}

            <button
              className="login-form__submit"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle
                    className="login-form__spinner"
                    size={19}
                    aria-hidden="true"
                  />
                  Connexion…
                </>
              ) : (
                <>
                  Se connecter
                  <ArrowRight
                    size={19}
                    aria-hidden="true"
                  />
                </>
              )}
            </button>
          </form>

          <p className="login-card__footer">
            Plateforme interne réservée au personnel autorisé
            de JFC2.
          </p>
        </div>
      </section>
    </main>
  )
}