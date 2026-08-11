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
import { ChecklistDetailPage } from './pages/ChecklistDetailPage'
import { CreateChecklistPage } from './pages/CreateChecklistPage'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { Sidebar } from './components/layout/Sidebar'
import { ChecklistsPage } from './pages/ChecklistsPage'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'

import './App.css'

interface ModulePlaceholderProps {
  title: string
}

const placeholderRoutes = [
  {
    path: 'inspections',
    title: 'Gestion des inspections',
  },
  {
    path: 'incidents',
    title: 'Déclaration des incidents',
  },
  {
    path: 'non-conformities',
    title: 'Suivi des non-conformités',
  },
  {
    path: 'corrective-actions',
    title: 'Actions correctives',
  },
  {
    path: 'notifications',
    title: 'Centre de notifications',
  },
  {
    path: 'reports',
    title: 'Rapports et exports',
  },
  {
    path: 'users',
    title: 'Gestion des utilisateurs',
  },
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
        Ce module sera connecté aux données réelles pendant
        les prochaines étapes du projet.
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