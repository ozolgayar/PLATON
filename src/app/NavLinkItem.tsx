import { NavLink } from 'react-router-dom'

interface NavLinkItemProps {
  to: string
  label: string
  layout: 'side' | 'bottom'
}

export function NavLinkItem({ to, label, layout }: NavLinkItemProps) {
  if (layout === 'bottom') {
    return (
      <NavLink
        to={to}
        end={to === '/'}
        className={({ isActive }) =>
          ['bottom-nav__link', isActive ? 'bottom-nav__link--active' : ''].filter(Boolean).join(' ')
        }
      >
        {label}
      </NavLink>
    )
  }

  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        ['nav-link', isActive ? 'nav-link--active' : ''].filter(Boolean).join(' ')
      }
    >
      {label}
    </NavLink>
  )
}