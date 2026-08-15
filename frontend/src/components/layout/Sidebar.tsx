import {
  CircleX,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  ListChecks,
  LogOut,
  MapPin,
  Search,
  Settings,
  ShieldCheck,
  TriangleAlert,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import {
  NavLink,
  useNavigate,
} from 'react-router'

import { useAuth } from '../../hooks/useAuth'

interface NavigationItem {
  label: string
  path: string
  icon: LucideIcon
}

const navigationItems: NavigationItem[] = [
  {
    label: 'Tableau de bord',
    path: '/',
    icon: LayoutDashboard,
  },
  {
    label: 'Checklists',
    path: '/checklists',
    icon: ClipboardCheck,
  },
  {
    label: 'Inspections',
    path: '/inspections',
    icon: Search,
  },
  {
    label: 'Incidents',
    path: '/incidents',
    icon: TriangleAlert,
  },
  {
    label: 'Non-conformités',
    path: '/non-conformities',
    icon: CircleX,
  },
  {
    label: 'Actions correctives',
    path: '/corrective-actions',
    icon: ListChecks,
  },
  {
    label: 'Rapports',
    path: '/reports',
    icon: FileText,
  },
  {
    label: 'Utilisateurs',
    path: '/users',
    icon: Users,
  },
]

export function Sidebar() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  const [
    isLoggingOut,
    setIsLoggingOut,
  ] = useState(false)

  const handleLogout = async () => {
    if (isLoggingOut) {
      return
    }

    setIsLoggingOut(true)

    try {
      await logout()
    } catch (error) {
      console.error(
        'Erreur pendant la déconnexion :',
        error,
      )
    } finally {
      navigate('/login', {
        replace: true,
      })
    }
  }

  const siteLabel = user?.site
    ? `${user.site.code} · ${
        user.site.location ??
        user.site.name
      }`
    : 'Site non défini'

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <div
          className="sidebar__logo"
          aria-hidden="true"
        >
          <ShieldCheck
            size={28}
            strokeWidth={2.2}
          />
        </div>

        <div>
          <strong>JFC2 HSE</strong>

          <span>
            Safety Management
          </span>
        </div>
      </div>

      <nav
        className="sidebar__navigation"
        aria-label="Navigation principale"
      >
        {navigationItems.map(
          (item) => {
            const Icon = item.icon

            return (
              <NavLink
                className={({
                  isActive,
                }) =>
                  `sidebar__link ${
                    isActive
                      ? 'sidebar__link--active'
                      : ''
                  }`
                }
                end={item.path === '/'}
                key={item.path}
                to={item.path}
              >
                <Icon
                  size={20}
                  strokeWidth={1.9}
                  aria-hidden="true"
                />

                <span>
                  {item.label}
                </span>
              </NavLink>
            )
          },
        )}
      </nav>

      <div className="sidebar__footer">
        <div className="sidebar__site">
          <MapPin
            size={19}
            aria-hidden="true"
          />

          <div>
            <span>
              Site industriel
            </span>

            <strong>
              {siteLabel}
            </strong>
          </div>
        </div>

        <NavLink
          className="sidebar__settings"
          to="/settings"
        >
          <Settings
            size={19}
            aria-hidden="true"
          />

          <span>Paramètres</span>
        </NavLink>

        <button
          className="sidebar__logout"
          type="button"
          disabled={isLoggingOut}
          onClick={() => {
            void handleLogout()
          }}
        >
          <LogOut
            size={19}
            aria-hidden="true"
          />

          <span>
            {isLoggingOut
              ? 'Déconnexion...'
              : 'Se déconnecter'}
          </span>
        </button>
      </div>
    </aside>
  )
}