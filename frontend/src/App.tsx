import {
  ArrowLeft,
  Construction,
} from 'lucide-react'
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
} from 'react-router'

import { Sidebar } from './components/layout/Sidebar'
import { DashboardPage } from './pages/DashboardPage'

import './App.css'

interface ModulePlaceholderProps {
  title: string
}

const placeholderRoutes = [
  {
    path: '/checklists',
    title: 'Gestion des checklists',
  },
  {
    path: '/inspections',
    title: 'Gestion des inspections',
  },
  {
    path: '/incidents',
    title: 'Déclaration des incidents',
  },
  {
    path: '/non-conformities',
    title: 'Suivi des non-conformités',
  },
  {
    path: '/reports',
    title: 'Rapports et exports',
  },
  {
    path: '/users',
    title: 'Gestion des utilisateurs',
  },
  {
    path: '/settings',
    title: 'Paramètres',
  },
]

function ModulePlaceholder({
  title,
}: ModulePlaceholderProps) {
  return (
    <main className="module-placeholder">
      <div className="module-placeholder__icon">
        <Construction size={36} aria-hidden="true" />
      </div>

      <p className="dashboard-card__eyebrow">
        Module HSE
      </p>

      <h1>{title}</h1>

      <p>
        Ce module sera développé pendant les prochaines étapes
        du projet.
      </p>

      <Link className="primary-button" to="/">
        <ArrowLeft size={18} aria-hidden="true" />
        Retour au tableau de bord
      </Link>
    </main>
  )
}

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <Sidebar />

        <div className="app-shell__content">
          <Routes>
            <Route path="/" element={<DashboardPage />} />

            {placeholderRoutes.map((route) => (
              <Route
                key={route.path}
                path={route.path}
                element={
                  <ModulePlaceholder title={route.title} />
                }
              />
            ))}

            <Route
              path="*"
              element={<Navigate replace to="/" />}
            />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  )
}

export default App