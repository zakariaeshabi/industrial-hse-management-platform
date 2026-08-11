import {
  LoaderCircle,
} from 'lucide-react'
import {
  Navigate,
  Outlet,
  useLocation,
} from 'react-router'

import {
  useAuth,
} from '../../hooks/useAuth'

export function ProtectedRoute() {
  const {
    isAuthenticated,
    isInitializing,
  } = useAuth()

  const location = useLocation()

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

        <p>Chargement de votre session…</p>
      </main>
    )
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        replace
        to="/login"
        state={{
          from: location,
        }}
      />
    )
  }

  return <Outlet />
}