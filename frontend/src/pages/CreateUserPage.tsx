import {
  ArrowLeft,
  Building2,
  CircleAlert,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Save,
  ShieldCheck,
  UserPlus,
} from 'lucide-react'
import {
  useState,
  type FormEvent,
} from 'react'
import { useNavigate } from 'react-router'

import { useAuth } from '../hooks/useAuth'
import { getApiErrorMessage } from '../services/auth.service'
import { createUser } from '../services/user.service'
import type {
  CreateUserPayload,
  UserRoleCode,
} from '../types/user'
import './CreateUserPage.css'

interface UserFormState {
  employeeNumber: string
  firstName: string
  lastName: string
  email: string
  password: string
  passwordConfirmation: string
  jobTitle: string
  department: string
  roleCode: UserRoleCode
}

const initialForm: UserFormState = {
  employeeNumber: '',
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  passwordConfirmation: '',
  jobTitle: '',
  department: '',
  roleCode: 'INSPECTOR',
}

const roleOptions: Array<{
  value: UserRoleCode
  label: string
}> = [
  {
    value: 'ADMIN',
    label: 'Administrateur',
  },
  {
    value: 'HSE_MANAGER',
    label: 'Responsable HSE',
  },
  {
    value: 'INSPECTOR',
    label: 'Inspecteur',
  },
  {
    value: 'AUDITOR',
    label: 'Auditeur',
  },
]

function validateForm(
  form: UserFormState,
): string | null {
  if (
    !/^[A-Za-z0-9_-]{3,50}$/.test(
      form.employeeNumber.trim(),
    )
  ) {
    return 'Le matricule doit contenir entre 3 et 50 caractères : lettres, chiffres, tirets ou underscores.'
  }

  if (form.firstName.trim().length < 2) {
    return 'Le prénom doit contenir au moins 2 caractères.'
  }

  if (form.lastName.trim().length < 2) {
    return 'Le nom doit contenir au moins 2 caractères.'
  }

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      form.email.trim(),
    )
  ) {
    return 'L’adresse e-mail est invalide.'
  }

  if (form.password.length < 12) {
    return 'Le mot de passe doit contenir au moins 12 caractères.'
  }

  if (!/[a-z]/.test(form.password)) {
    return 'Le mot de passe doit contenir une lettre minuscule.'
  }

  if (!/[A-Z]/.test(form.password)) {
    return 'Le mot de passe doit contenir une lettre majuscule.'
  }

  if (!/[0-9]/.test(form.password)) {
    return 'Le mot de passe doit contenir un chiffre.'
  }

  if (
    form.password !==
    form.passwordConfirmation
  ) {
    return 'Les deux mots de passe ne correspondent pas.'
  }

  return null
}

export function CreateUserPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const canCreate =
    user?.permissions.includes('users.create') ??
    false

  const siteCode = user?.site?.code ?? 'JFC2'
  const siteName =
    user?.site?.name ?? 'Site industriel JFC2'

  const [form, setForm] =
    useState<UserFormState>(initialForm)

  const [showPassword, setShowPassword] =
    useState(false)

  const [isSubmitting, setIsSubmitting] =
    useState(false)

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null)

  const updateField = <
    Field extends keyof UserFormState,
  >(
    field: Field,
    value: UserFormState[Field],
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }))
  }

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    if (isSubmitting) return

    const validationError =
      validateForm(form)

    if (validationError) {
      setErrorMessage(validationError)
      return
    }

    const payload: CreateUserPayload = {
      employeeNumber:
        form.employeeNumber.trim(),
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password,
      roleCode: form.roleCode,
      siteCode,
      jobTitle:
        form.jobTitle.trim() || undefined,
      department:
        form.department.trim() || undefined,
    }

    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      await createUser(payload)

      navigate('/users', {
        replace: true,
      })
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Impossible de créer cet utilisateur.',
        ),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!canCreate) {
    return (
      <main className="create-user-access">
        <CircleAlert size={44} />

        <h1>Création non autorisée</h1>

        <p>
          Vous ne disposez pas de la permission
          nécessaire pour créer un utilisateur.
        </p>

        <button
          type="button"
          onClick={() => navigate('/users')}
        >
          Retour aux utilisateurs
        </button>
      </main>
    )
  }

  return (
    <main className="create-user-page">
      <button
        className="create-user-back"
        type="button"
        onClick={() => navigate('/users')}
      >
        <ArrowLeft size={18} />
        Retour aux utilisateurs
      </button>

      <header className="create-user-header">
        <div>
          <p>Administration des accès</p>

          <h1>Créer un utilisateur</h1>

          <span>
            Enregistrez un collaborateur et attribuez-lui
            les autorisations correspondant à sa fonction.
          </span>
        </div>

        <div className="create-user-header__icon">
          <UserPlus size={34} />
        </div>
      </header>

      <form
        className="create-user-form"
        onSubmit={handleSubmit}
      >
        <section className="create-user-card">
          <header>
            <UserPlus size={22} />

            <div>
              <h2>Identité du collaborateur</h2>
              <p>
                Informations professionnelles et
                coordonnées du compte.
              </p>
            </div>
          </header>

          <div className="create-user-grid">
            <label>
              <span>Matricule *</span>

              <input
                required
                minLength={3}
                maxLength={50}
                value={form.employeeNumber}
                placeholder="Exemple : EMP-0025"
                onChange={(event) =>
                  updateField(
                    'employeeNumber',
                    event.target.value,
                  )
                }
              />
            </label>

            <label>
              <span>Adresse e-mail *</span>

              <input
                required
                type="email"
                maxLength={190}
                autoComplete="email"
                value={form.email}
                placeholder="prenom.nom@hse-jfc2.local"
                onChange={(event) =>
                  updateField(
                    'email',
                    event.target.value,
                  )
                }
              />
            </label>

            <label>
              <span>Prénom *</span>

              <input
                required
                minLength={2}
                maxLength={100}
                autoComplete="given-name"
                value={form.firstName}
                onChange={(event) =>
                  updateField(
                    'firstName',
                    event.target.value,
                  )
                }
              />
            </label>

            <label>
              <span>Nom *</span>

              <input
                required
                minLength={2}
                maxLength={100}
                autoComplete="family-name"
                value={form.lastName}
                onChange={(event) =>
                  updateField(
                    'lastName',
                    event.target.value,
                  )
                }
              />
            </label>

            <label>
              <span>Fonction</span>

              <input
                maxLength={120}
                value={form.jobTitle}
                placeholder="Exemple : Inspecteur HSE"
                onChange={(event) =>
                  updateField(
                    'jobTitle',
                    event.target.value,
                  )
                }
              />
            </label>

            <label>
              <span>Département</span>

              <input
                maxLength={120}
                value={form.department}
                placeholder="Exemple : Sécurité industrielle"
                onChange={(event) =>
                  updateField(
                    'department',
                    event.target.value,
                  )
                }
              />
            </label>
          </div>
        </section>

        <section className="create-user-card">
          <header>
            <ShieldCheck size={22} />

            <div>
              <h2>Rôle et affectation</h2>
              <p>
                Définissez les droits et le site de
                rattachement.
              </p>
            </div>
          </header>

          <div className="create-user-grid">
            <label>
              <span>Rôle utilisateur *</span>

              <select
                required
                value={form.roleCode}
                onChange={(event) =>
                  updateField(
                    'roleCode',
                    event.target
                      .value as UserRoleCode,
                  )
                }
              >
                {roleOptions.map((role) => (
                  <option
                    key={role.value}
                    value={role.value}
                  >
                    {role.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Site de rattachement</span>

              <div className="create-user-site">
                <Building2 size={19} />

                <span>
                  <strong>{siteCode}</strong>
                  <small>{siteName}</small>
                </span>
              </div>
            </label>
          </div>
        </section>

        <section className="create-user-card">
          <header>
            <LockKeyhole size={22} />

            <div>
              <h2>Sécurité du compte</h2>
              <p>
                Définissez le mot de passe initial de
                l’utilisateur.
              </p>
            </div>
          </header>

          <div className="create-user-grid">
            <label>
              <span>Mot de passe *</span>

              <div className="create-user-password">
                <input
                  required
                  minLength={12}
                  maxLength={72}
                  type={
                    showPassword
                      ? 'text'
                      : 'password'
                  }
                  autoComplete="new-password"
                  value={form.password}
                  placeholder="12 caractères minimum"
                  onChange={(event) =>
                    updateField(
                      'password',
                      event.target.value,
                    )
                  }
                />

                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? 'Masquer le mot de passe'
                      : 'Afficher le mot de passe'
                  }
                  onClick={() =>
                    setShowPassword(
                      (current) => !current,
                    )
                  }
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </label>

            <label>
              <span>Confirmer le mot de passe *</span>

              <input
                required
                minLength={12}
                maxLength={72}
                type={
                  showPassword
                    ? 'text'
                    : 'password'
                }
                autoComplete="new-password"
                value={form.passwordConfirmation}
                onChange={(event) =>
                  updateField(
                    'passwordConfirmation',
                    event.target.value,
                  )
                }
              />
            </label>
          </div>

          <p className="create-user-password-help">
            Le mot de passe doit contenir au moins
            12 caractères, une majuscule, une minuscule
            et un chiffre.
          </p>
        </section>

        {errorMessage && (
          <div className="create-user-error">
            <CircleAlert size={20} />
            <span>{errorMessage}</span>
          </div>
        )}

        <footer className="create-user-actions">
          <button
            className="create-user-cancel"
            type="button"
            disabled={isSubmitting}
            onClick={() => navigate('/users')}
          >
            Annuler
          </button>

          <button
            className="create-user-submit"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <LoaderCircle
                className="create-user-spin"
                size={19}
              />
            ) : (
              <Save size={19} />
            )}

            {isSubmitting
              ? 'Création...'
              : 'Créer l’utilisateur'}
          </button>
        </footer>
      </form>
    </main>
  )
}