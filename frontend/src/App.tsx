import {
  ArrowLeft,
  Construction,
} from 'lucide-react'
import {
  BrowserRouter,
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
} from 'react-router'

import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { Sidebar } from './components/layout/Sidebar'
import { ScrollToTop } from './components/navigation/ScrollToTop'
import { ChecklistDetailPage } from './pages/ChecklistDetailPage'
import { ChecklistsPage } from './pages/ChecklistsPage'
import { CorrectiveActionDetailPage } from './pages/CorrectiveActionDetailPage'
import { CorrectiveActionsPage } from './pages/CorrectiveActionsPage'
import { CreateChecklistPage } from './pages/CreateChecklistPage'
import { CreateCorrectiveActionPage } from './pages/CreateCorrectiveActionPage'
import { CreateIncidentPage } from './pages/CreateIncidentPage'
import { CreateInspectionPage } from './pages/CreateInspectionPage'
import { CreateNonConformityPage } from './pages/CreateNonConformityPage'
import { CreateUserPage } from './pages/CreateUserPage'
import { DashboardPage } from './pages/DashboardPage'
import { IncidentsPage } from './pages/IncidentsPage'
import { InspectionDetailPage } from './pages/InspectionDetailPage'
import { InspectionsPage } from './pages/InspectionsPage'
import { LoginPage } from './pages/LoginPage'
import { NonConformitiesPage } from './pages/NonConformitiesPage'
import { NonConformityDetailPage } from './pages/NonConformityDetailPage'
import { NotificationsPage } from './pages/NotificationsPage'
import { ReportsPage } from './pages/ReportsPage'
import { UsersPage } from './pages/UsersPage'

import './App.css'

interface ModulePlaceholderProps {
  title: string
}

const placeholderRoutes = [
  {
    path: 'settings',
    title: 'Paramètres',
  },
]

function ModulePlaceholder({
  title,
}: ModulePlaceholderProps) {
  return (
    <main className="module-placeholder">
      <div className="module-placeholder__icon">
        <Construction
          size={36}
          aria-hidden="true"
        />
      </div>

      <p className="dashboard-card__eyebrow">
        Module HSE
      </p>

      <h1>{title}</h1>

      <p>
        Ce module sera connecté aux données réelles
        pendant les prochaines étapes du projet.
      </p>

      <Link
        className="primary-button"
        to="/"
      >
        <ArrowLeft
          size={18}
          aria-hidden="true"
        />
        Retour au tableau de bord
      </Link>
    </main>
  )
}

function AppLayout() {
  return (
    <div className="app-shell">
      <Sidebar />

      <div className="app-shell__content">
        <Outlet />
      </div>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />

      <Routes>
        <Route
          path="/login"
          element={<LoginPage />}
        />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route
              index
              element={<DashboardPage />}
            />

            <Route
              path="checklists"
              element={<ChecklistsPage />}
            />

            <Route
              path="checklists/new"
              element={<CreateChecklistPage />}
            />

            <Route
              path="checklists/:checklistId"
              element={<ChecklistDetailPage />}
            />

            <Route
              path="inspections"
              element={<InspectionsPage />}
            />

            <Route
              path="inspections/new"
              element={<CreateInspectionPage />}
            />

            <Route
              path="inspections/:inspectionId"
              element={<InspectionDetailPage />}
            />

            <Route
              path="incidents"
              element={<IncidentsPage />}
            />

            <Route
              path="incidents/new"
              element={<CreateIncidentPage />}
            />

            <Route
              path="non-conformities"
              element={<NonConformitiesPage />}
            />

            <Route
              path="non-conformities/new"
              element={<CreateNonConformityPage />}
            />

            <Route
              path="non-conformities/:nonConformityId"
              element={<NonConformityDetailPage />}
            />

            <Route
              path="corrective-actions"
              element={<CorrectiveActionsPage />}
            />

            <Route
              path="corrective-actions/new"
              element={<CreateCorrectiveActionPage />}
            />

            <Route
              path="corrective-actions/:correctiveActionId"
              element={<CorrectiveActionDetailPage />}
            />

            <Route
              path="reports"
              element={<ReportsPage />}
            />

            <Route
              path="users"
              element={<UsersPage />}
            />

            <Route
              path="users/new"
              element={<CreateUserPage />}
            />

            <Route
              path="notifications"
              element={<NotificationsPage />}
            />

            {placeholderRoutes.map((route) => (
              <Route
                key={route.path}
                path={route.path}
                element={
                  <ModulePlaceholder
                    title={route.title}
                  />
                }
              />
            ))}

            <Route
              path="*"
              element={
                <Navigate
                  replace
                  to="/"
                />
              }
            />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App