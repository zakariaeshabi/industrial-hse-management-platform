import {
  BellRing,
  Building2,
  CheckCircle2,
  CircleAlert,
  CirclePlus,
  Database,
  LoaderCircle,
  MapPinned,
  Moon,
  Pencil,
  RotateCcw,
  Save,
  Settings2,
  ShieldAlert,
  Tags,
  X,
} from 'lucide-react'
import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'

import { useAuth } from '../hooks/useAuth'
import {
  createChecklistCategorySetting,
  createWorkZone,
  fetchSettings,
  updateChecklistCategorySetting,
  updateGeneralSettings,
  updateSiteSettings,
  updateWorkZone,
} from '../services/settings.service'
import type {
  ChecklistCategorySettings,
  ChecklistCategorySettingsPayload,
  GeneralSettings,
  SettingsSnapshot,
  UpdateSiteSettingsPayload,
  WorkZonePayload,
  WorkZoneSettings,
} from '../types/settings'
import { getApiErrorMessage } from '../utils/apiError'
import { applyApplicationTheme } from '../utils/theme'

import './SettingsPage.css'

type SettingsSection = 'site' | 'zones' | 'categories' | 'general'

const emptyZoneForm: WorkZonePayload = {
  code: '',
  name: '',
  description: '',
  isActive: true,
}

const emptyCategoryForm: ChecklistCategorySettingsPayload = {
  code: '',
  name: '',
  description: '',
  isActive: true,
}

const initialSiteForm: UpdateSiteSettingsPayload = {
  code: '',
  name: '',
  location: '',
  description: '',
  isActive: true,
}

const initialGeneralForm: GeneralSettings = {
  applicationName: 'JFC2 HSE',
  organizationName: 'OCP Group',
  defaultPageSize: 20,
  notificationsEnabled: true,
  darkModeEnabled: false,
}

const incidentTypes = [
  ['ACCIDENT', 'Accident'],
  ['NEAR_MISS', 'Quasi-accident'],
  ['HAZARD', 'Danger / situation dangereuse'],
  ['ENVIRONMENTAL', 'Événement environnemental'],
  ['OTHER', 'Autre'],
] as const

const riskLevels = [
  ['LOW', 'Faible'],
  ['MODERATE', 'Modéré'],
  ['HIGH', 'Élevé'],
  ['CRITICAL', 'Critique'],
] as const

export function SettingsPage() {
  const { user } = useAuth()

  const canManage = user?.permissions.includes('settings.manage') ?? false

  const [activeSection, setActiveSection] = useState<SettingsSection>('site')

  const [settings, setSettings] = useState<SettingsSnapshot | null>(null)

  const [siteForm, setSiteForm] = useState<UpdateSiteSettingsPayload>(initialSiteForm)

  const [generalForm, setGeneralForm] = useState<GeneralSettings>(initialGeneralForm)

  const [zoneForm, setZoneForm] = useState<WorkZonePayload>({ ...emptyZoneForm })

  const [categoryForm, setCategoryForm] = useState<ChecklistCategorySettingsPayload>({
    ...emptyCategoryForm,
  })

  const [editingZoneId, setEditingZoneId] = useState<number | null>(null)

  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null)

  const [isLoading, setIsLoading] = useState(true)

  const [isSaving, setIsSaving] = useState(false)

  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (!canManage) {
      return
    }

    let cancelled = false

    fetchSettings()
      .then((data) => {
        if (cancelled) {
          return
        }

        setSettings(data)

        setSiteForm({
          code: data.site.code,
          name: data.site.name,
          location: data.site.location,
          description: data.site.description ?? '',
          isActive: data.site.isActive,
        })

        setGeneralForm(data.general)

        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return
        }

        setErrorMessage(
          getApiErrorMessage(error, 'Impossible de charger les paramètres.'),
        )
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [canManage, refreshKey])

  const activeZoneCount = useMemo(
    () => settings?.workZones.filter((zone) => zone.isActive).length ?? 0,
    [settings],
  )

  const activeCategoryCount = useMemo(
    () => settings?.categories.filter((category) => category.isActive).length ?? 0,
    [settings],
  )

  const prepareSave = () => {
    setIsSaving(true)
    setErrorMessage(null)
    setSuccessMessage(null)
  }

  const finishSave = () => {
    setIsSaving(false)
  }

  const showSaveError = (error: unknown, fallback: string) => {
    setErrorMessage(getApiErrorMessage(error, fallback))
  }

  const syncSettingsFromServer = async () => {
    const data = await fetchSettings()

    setSettings(data)

    setSiteForm({
      code: data.site.code,
      name: data.site.name,
      location: data.site.location,
      description: data.site.description ?? '',
      isActive: data.site.isActive,
    })

    setGeneralForm(data.general)

    return data
  }

  const selectSection = (section: SettingsSection) => {
    setActiveSection(section)
    setErrorMessage(null)
    setSuccessMessage(null)
  }

  const handleRefresh = () => {
    if (isLoading || isSaving) {
      return
    }

    setSuccessMessage(null)
    setErrorMessage(null)
    setIsLoading(true)

    setRefreshKey((current) => current + 1)
  }

  const handleSiteSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSaving) {
      return
    }

    prepareSave()

    try {
      await updateSiteSettings(siteForm)

      await syncSettingsFromServer()

      setSuccessMessage('Informations du site enregistrées avec succès.')
    } catch (error) {
      showSaveError(error, 'Impossible d\u2019enregistrer les informations du site.')
    } finally {
      finishSave()
    }
  }

  const resetZoneEditor = () => {
    setEditingZoneId(null)

    setZoneForm({ ...emptyZoneForm })
  }

  const handleEditZone = (zone: WorkZoneSettings) => {
    setEditingZoneId(zone.id)

    setZoneForm({
      code: zone.code,
      name: zone.name,
      description: zone.description ?? '',
      isActive: zone.isActive,
    })

    setSuccessMessage(null)
    setErrorMessage(null)
  }

  const handleZoneSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSaving) {
      return
    }

    prepareSave()

    const isCreation = editingZoneId === null

    try {
      if (isCreation) {
        await createWorkZone(zoneForm)
      } else {
        await updateWorkZone(editingZoneId, zoneForm)
      }

      await syncSettingsFromServer()

      resetZoneEditor()

      setSuccessMessage(
        isCreation
          ? 'Zone de travail créée avec succès.'
          : 'Zone de travail mise à jour avec succès.',
      )
    } catch (error) {
      showSaveError(error, 'Impossible d\u2019enregistrer la zone de travail.')
    } finally {
      finishSave()
    }
  }

  const resetCategoryEditor = () => {
    setEditingCategoryId(null)

    setCategoryForm({ ...emptyCategoryForm })
  }

  const handleEditCategory = (category: ChecklistCategorySettings) => {
    setEditingCategoryId(category.id)

    setCategoryForm({
      code: category.code,
      name: category.name,
      description: category.description ?? '',
      isActive: category.isActive,
    })

    setSuccessMessage(null)
    setErrorMessage(null)
  }

  const handleCategorySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSaving) {
      return
    }

    prepareSave()

    const isCreation = editingCategoryId === null

    try {
      if (isCreation) {
        await createChecklistCategorySetting(categoryForm)
      } else {
        await updateChecklistCategorySetting(editingCategoryId, categoryForm)
      }

      await syncSettingsFromServer()

      resetCategoryEditor()

      setSuccessMessage(
        isCreation ? 'Catégorie créée avec succès.' : 'Catégorie mise à jour avec succès.',
      )
    } catch (error) {
      showSaveError(error, 'Impossible d\u2019enregistrer la catégorie.')
    } finally {
      finishSave()
    }
  }

  const handleGeneralSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSaving) {
      return
    }

    prepareSave()

    try {
      await updateGeneralSettings({
        applicationName: generalForm.applicationName,
        organizationName: generalForm.organizationName,
        defaultPageSize: generalForm.defaultPageSize,
        notificationsEnabled: generalForm.notificationsEnabled,
        darkModeEnabled: generalForm.darkModeEnabled,
      })

      const refreshedSettings = await syncSettingsFromServer()

      applyApplicationTheme(refreshedSettings.general.darkModeEnabled)

      setSuccessMessage('Paramètres généraux enregistrés avec succès.')
    } catch (error) {
      showSaveError(error, 'Impossible d\u2019enregistrer les paramètres généraux.')
    } finally {
      finishSave()
    }
  }

  if (!canManage) {
    return (
      <main className="settings-access">
        <ShieldAlert size={48} />

        <h1>Accès refusé</h1>

        <p>
          Vous ne disposez pas de la permission nécessaire pour gérer les paramètres de
          l’application.
        </p>
      </main>
    )
  }

  if (isLoading) {
    return (
      <main className="settings-state">
        <LoaderCircle className="settings-spin" size={42} />

        <h1>Chargement des paramètres</h1>

        <p>Récupération de la configuration du site JFC2.</p>
      </main>
    )
  }

  if (!settings) {
    return (
      <main className="settings-state">
        <CircleAlert size={45} />

        <h1>Paramètres indisponibles</h1>

        <p>{errorMessage ?? 'Impossible de récupérer les paramètres.'}</p>

        <button type="button" onClick={handleRefresh}>
          <RotateCcw size={18} />
          Réessayer
        </button>
      </main>
    )
  }

  return (
    <main className="settings-page">
      <header className="settings-page__header">
        <div>
          <p className="settings-page__eyebrow">Administration</p>

          <h1>Paramètres</h1>

          <span>
            Centralisez la configuration du site, les zones de travail, les référentiels
            HSE et les paramètres généraux de la plateforme.
          </span>
        </div>

        <div className="settings-page__header-icon" aria-hidden="true">
          <Settings2 size={32} />
        </div>
      </header>

      <section className="settings-summary">
        <article>
          <Building2 size={21} />

          <div>
            <span>Site actif</span>

            <strong>{settings.site.code}</strong>
          </div>
        </article>

        <article>
          <MapPinned size={21} />

          <div>
            <span>Zones actives</span>

            <strong>{activeZoneCount}</strong>
          </div>
        </article>

        <article>
          <Tags size={21} />

          <div>
            <span>Catégories actives</span>

            <strong>{activeCategoryCount}</strong>
          </div>
        </article>

        <article>
          <Database size={21} />

          <div>
            <span>Organisation</span>

            <strong>{settings.general.organizationName}</strong>
          </div>
        </article>
      </section>

      {errorMessage && (
        <div className="settings-alert settings-alert--error">
          <CircleAlert size={19} />

          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="settings-alert settings-alert--success">
          <CheckCircle2 size={19} />

          <span>{successMessage}</span>
        </div>
      )}

      <div className="settings-layout">
        <nav className="settings-tabs" aria-label="Sections des paramètres">
          <button
            className={activeSection === 'site' ? 'is-active' : ''}
            type="button"
            onClick={() => selectSection('site')}
          >
            <Building2 size={19} />
            Informations du site
          </button>

          <button
            className={activeSection === 'zones' ? 'is-active' : ''}
            type="button"
            onClick={() => selectSection('zones')}
          >
            <MapPinned size={19} />
            Zones de travail
          </button>

          <button
            className={activeSection === 'categories' ? 'is-active' : ''}
            type="button"
            onClick={() => selectSection('categories')}
          >
            <Tags size={19} />
            Types et catégories
          </button>

          <button
            className={activeSection === 'general' ? 'is-active' : ''}
            type="button"
            onClick={() => selectSection('general')}
          >
            <Settings2 size={19} />
            Paramètres généraux
          </button>
        </nav>

        <div className="settings-content">
          {activeSection === 'site' && (
            <section className="settings-card">
              <header>
                <div>
                  <span>01</span>

                  <div>
                    <h2>Informations du site</h2>

                    <p>
                      Informations principales du site industriel associé à votre
                      compte administrateur.
                    </p>
                  </div>
                </div>
              </header>

              <form
                className="settings-form"
                onSubmit={(event) => {
                  void handleSiteSubmit(event)
                }}
              >
                <div className="settings-form__grid">
                  <label>
                    <span>Code du site</span>

                    <input
                      required
                      maxLength={50}
                      value={siteForm.code}
                      onChange={(event) =>
                        setSiteForm((current) => ({
                          ...current,
                          code: event.target.value.toUpperCase(),
                        }))
                      }
                    />
                  </label>

                  <label>
                    <span>Nom du site</span>

                    <input
                      required
                      maxLength={150}
                      value={siteForm.name}
                      onChange={(event) =>
                        setSiteForm((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label className="settings-form__wide">
                    <span>Localisation</span>

                    <input
                      required
                      maxLength={150}
                      value={siteForm.location}
                      onChange={(event) =>
                        setSiteForm((current) => ({
                          ...current,
                          location: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label className="settings-form__wide">
                    <span>Description</span>

                    <textarea
                      rows={5}
                      maxLength={2000}
                      value={siteForm.description ?? ''}
                      onChange={(event) =>
                        setSiteForm((current) => ({
                          ...current,
                          description: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label className="settings-switch-field settings-form__wide">
                    <span>Statut du site</span>

                    <span className="settings-switch-row">
                      <input
                        type="checkbox"
                        checked={siteForm.isActive}
                        onChange={(event) =>
                          setSiteForm((current) => ({
                            ...current,
                            isActive: event.target.checked,
                          }))
                        }
                      />
                      Site actif dans la plateforme
                    </span>
                  </label>
                </div>

                <footer>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => {
                      setSiteForm({
                        code: settings.site.code,
                        name: settings.site.name,
                        location: settings.site.location,
                        description: settings.site.description ?? '',
                        isActive: settings.site.isActive,
                      })

                      setErrorMessage(null)
                      setSuccessMessage(null)
                    }}
                  >
                    <RotateCcw size={18} />
                    Annuler les changements
                  </button>

                  <button className="settings-primary-button" type="submit" disabled={isSaving}>
                    {isSaving ? (
                      <LoaderCircle className="settings-spin" size={18} />
                    ) : (
                      <Save size={18} />
                    )}

                    {isSaving ? 'Enregistrement...' : 'Enregistrer'}
                  </button>
                </footer>
              </form>
            </section>
          )}

          {activeSection === 'zones' && (
            <section className="settings-card">
              <header>
                <div>
                  <span>02</span>

                  <div>
                    <h2>Zones de travail</h2>

                    <p>
                      Gérez les zones utilisées dans les inspections, incidents et
                      non-conformités.
                    </p>
                  </div>
                </div>
              </header>

              <form
                className="settings-reference-editor"
                onSubmit={(event) => {
                  void handleZoneSubmit(event)
                }}
              >
                <div>
                  <label>
                    <span>Code</span>

                    <input
                      required
                      maxLength={50}
                      placeholder="EX: LABORATORY"
                      value={zoneForm.code}
                      onChange={(event) =>
                        setZoneForm((current) => ({
                          ...current,
                          code: event.target.value.toUpperCase(),
                        }))
                      }
                    />
                  </label>

                  <label>
                    <span>Nom</span>

                    <input
                      required
                      maxLength={150}
                      placeholder="Nom de la zone"
                      value={zoneForm.name}
                      onChange={(event) =>
                        setZoneForm((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label className="settings-reference-editor__description">
                    <span>Description</span>

                    <input
                      maxLength={500}
                      placeholder="Description optionnelle"
                      value={zoneForm.description ?? ''}
                      onChange={(event) =>
                        setZoneForm((current) => ({
                          ...current,
                          description: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label className="settings-reference-editor__status">
                    <span>Statut</span>

                    <span>
                      <input
                        type="checkbox"
                        checked={zoneForm.isActive}
                        onChange={(event) =>
                          setZoneForm((current) => ({
                            ...current,
                            isActive: event.target.checked,
                          }))
                        }
                      />
                      Active
                    </span>
                  </label>
                </div>

                <footer>
                  {editingZoneId !== null && (
                    <button type="button" disabled={isSaving} onClick={resetZoneEditor}>
                      <X size={18} />
                      Annuler
                    </button>
                  )}

                  <button className="settings-primary-button" type="submit" disabled={isSaving}>
                    {isSaving ? (
                      <LoaderCircle className="settings-spin" size={18} />
                    ) : editingZoneId === null ? (
                      <CirclePlus size={18} />
                    ) : (
                      <Save size={18} />
                    )}

                    {editingZoneId === null ? 'Ajouter la zone' : 'Enregistrer la zone'}
                  </button>
                </footer>
              </form>

              <div className="settings-reference-list">
                {settings.workZones.length === 0 ? (
                  <div className="settings-empty-state">
                    Aucune zone de travail enregistrée.
                  </div>
                ) : (
                  settings.workZones.map((zone) => (
                    <article key={zone.id}>
                      <div className="settings-reference-list__main">
                        <div>
                          <strong>{zone.name}</strong>

                          <code>{zone.code}</code>
                        </div>

                        <p>{zone.description || 'Aucune description.'}</p>
                      </div>

                      <div className="settings-reference-list__actions">
                        <span className={zone.isActive ? 'is-active' : 'is-inactive'}>
                          {zone.isActive ? 'Active' : 'Inactive'}
                        </span>

                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleEditZone(zone)}
                        >
                          <Pencil size={16} />
                          Modifier
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          )}

          {activeSection === 'categories' && (
            <section className="settings-card">
              <header>
                <div>
                  <span>03</span>

                  <div>
                    <h2>Types et catégories</h2>

                    <p>Gérez les catégories de checklist et consultez les référentiels HSE.</p>
                  </div>
                </div>
              </header>

              <div className="settings-subsection">
                <div className="settings-subsection__title">
                  <div>
                    <h3>Catégories de checklist</h3>

                    <p>
                      Ces catégories sont utilisées pour classer les checklists
                      d’inspection HSE.
                    </p>
                  </div>

                  <span>{settings.categories.length} catégorie(s)</span>
                </div>

                <form
                  className="settings-reference-editor"
                  onSubmit={(event) => {
                    void handleCategorySubmit(event)
                  }}
                >
                  <div>
                    <label>
                      <span>Code</span>

                      <input
                        required
                        maxLength={50}
                        placeholder="EX: ENVIRONMENT"
                        value={categoryForm.code}
                        onChange={(event) =>
                          setCategoryForm((current) => ({
                            ...current,
                            code: event.target.value.toUpperCase(),
                          }))
                        }
                      />
                    </label>

                    <label>
                      <span>Nom</span>

                      <input
                        required
                        maxLength={120}
                        placeholder="Nom de la catégorie"
                        value={categoryForm.name}
                        onChange={(event) =>
                          setCategoryForm((current) => ({
                            ...current,
                            name: event.target.value,
                          }))
                        }
                      />
                    </label>

                    <label className="settings-reference-editor__description">
                      <span>Description</span>

                      <input
                        maxLength={500}
                        placeholder="Description optionnelle"
                        value={categoryForm.description ?? ''}
                        onChange={(event) =>
                          setCategoryForm((current) => ({
                            ...current,
                            description: event.target.value,
                          }))
                        }
                      />
                    </label>

                    <label className="settings-reference-editor__status">
                      <span>Statut</span>

                      <span>
                        <input
                          type="checkbox"
                          checked={categoryForm.isActive}
                          onChange={(event) =>
                            setCategoryForm((current) => ({
                              ...current,
                              isActive: event.target.checked,
                            }))
                          }
                        />
                        Active
                      </span>
                    </label>
                  </div>

                  <footer>
                    {editingCategoryId !== null && (
                      <button type="button" disabled={isSaving} onClick={resetCategoryEditor}>
                        <X size={18} />
                        Annuler
                      </button>
                    )}

                    <button
                      className="settings-primary-button"
                      type="submit"
                      disabled={isSaving}
                    >
                      {isSaving ? (
                        <LoaderCircle className="settings-spin" size={18} />
                      ) : editingCategoryId === null ? (
                        <CirclePlus size={18} />
                      ) : (
                        <Save size={18} />
                      )}

                      {editingCategoryId === null
                        ? 'Ajouter la catégorie'
                        : 'Enregistrer la catégorie'}
                    </button>
                  </footer>
                </form>

                <div className="settings-reference-list">
                  {settings.categories.length === 0 ? (
                    <div className="settings-empty-state">Aucune catégorie enregistrée.</div>
                  ) : (
                    settings.categories.map((category) => (
                      <article key={category.id}>
                        <div className="settings-reference-list__main">
                          <div>
                            <strong>{category.name}</strong>

                            <code>{category.code}</code>
                          </div>

                          <p>{category.description || 'Aucune description.'}</p>
                        </div>

                        <div className="settings-reference-list__actions">
                          <span className={category.isActive ? 'is-active' : 'is-inactive'}>
                            {category.isActive ? 'Active' : 'Inactive'}
                          </span>

                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleEditCategory(category)}
                          >
                            <Pencil size={16} />
                            Modifier
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </div>

              <div className="settings-subsection settings-subsection--readonly">
                <div className="settings-subsection__title">
                  <div>
                    <h3>Types d’incident</h3>

                    <p>
                      Référentiel technique utilisé pour la déclaration des événements
                      HSE.
                    </p>
                  </div>

                  <span>Lecture seule</span>
                </div>

                <div className="settings-type-grid">
                  {incidentTypes.map(([code, label]) => (
                    <article key={code}>
                      <code>{code}</code>

                      <strong>{label}</strong>
                    </article>
                  ))}
                </div>
              </div>

              <div className="settings-subsection settings-subsection--readonly">
                <div className="settings-subsection__title">
                  <div>
                    <h3>Niveaux de risque</h3>

                    <p>
                      Niveaux utilisés pour l’évaluation des risques dans les
                      différents modules HSE.
                    </p>
                  </div>

                  <span>Lecture seule</span>
                </div>

                <div className="settings-type-grid">
                  {riskLevels.map(([code, label]) => (
                    <article key={code}>
                      <code>{code}</code>

                      <strong>{label}</strong>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          )}

          {activeSection === 'general' && (
            <section className="settings-card">
              <header>
                <div>
                  <span>04</span>

                  <div>
                    <h2>Paramètres généraux</h2>

                    <p>Configuration générale de l’application HSE-JFC2.</p>
                  </div>
                </div>
              </header>

              <form
                className="settings-form"
                onSubmit={(event) => {
                  void handleGeneralSubmit(event)
                }}
              >
                <div className="settings-form__grid">
                  <label>
                    <span>Nom de l’application</span>

                    <input
                      required
                      maxLength={100}
                      value={generalForm.applicationName}
                      onChange={(event) =>
                        setGeneralForm((current) => ({
                          ...current,
                          applicationName: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label>
                    <span>Organisation</span>

                    <input
                      required
                      maxLength={150}
                      value={generalForm.organizationName}
                      onChange={(event) =>
                        setGeneralForm((current) => ({
                          ...current,
                          organizationName: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label className="settings-form__wide">
                    <span>Éléments par page</span>

                    <input
                      required
                      min={5}
                      max={100}
                      type="number"
                      value={generalForm.defaultPageSize}
                      onChange={(event) =>
                        setGeneralForm((current) => ({
                          ...current,
                          defaultPageSize: Number(event.target.value),
                        }))
                      }
                    />
                  </label>

                  <label className="settings-switch-field settings-form__wide">
                    <span>Notifications applicatives</span>

                    <span className="settings-switch-row">
                      <input
                        type="checkbox"
                        checked={generalForm.notificationsEnabled}
                        onChange={(event) =>
                          setGeneralForm((current) => ({
                            ...current,
                            notificationsEnabled: event.target.checked,
                          }))
                        }
                      />

                      <BellRing size={17} />
                      Activer les notifications de la plateforme
                    </span>
                  </label>

                  <label className="settings-switch-field settings-form__wide">
                    <span>Mode sombre</span>

                    <span className="settings-switch-row">
                      <input
                        type="checkbox"
                        checked={generalForm.darkModeEnabled}
                        onChange={(event) =>
                          setGeneralForm((current) => ({
                            ...current,
                            darkModeEnabled: event.target.checked,
                          }))
                        }
                      />

                      <Moon size={17} />
                      Activer le thème sombre de la plateforme
                    </span>
                  </label>
                </div>

                <footer>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => {
                      setGeneralForm({ ...settings.general })

                      setErrorMessage(null)
                      setSuccessMessage(null)
                    }}
                  >
                    <RotateCcw size={18} />
                    Annuler les changements
                  </button>

                  <button className="settings-primary-button" type="submit" disabled={isSaving}>
                    {isSaving ? (
                      <LoaderCircle className="settings-spin" size={18} />
                    ) : (
                      <Save size={18} />
                    )}

                    {isSaving ? 'Enregistrement...' : 'Enregistrer'}
                  </button>
                </footer>
              </form>
            </section>
          )}
        </div>
      </div>
    </main>
  )
}