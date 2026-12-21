import { createFileRoute } from '@tanstack/react-router'
import { Link, Outlet, redirect, useRouter } from '@tanstack/react-router'

import { useAuth } from '../auth'

export const Route = createFileRoute('/_auth')({
  beforeLoad: ({ context, location }) => {
    if (!context.auth.isAuthenticated) {
      throw redirect({
        to: '/login',
        search: {
          redirect: location.href,
        },
      })
    }
  },
  component: AuthLayout,
})

function AuthLayout() {
  const router = useRouter()
  const navigate = Route.useNavigate()
  const auth = useAuth()

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      auth.logout().then(() => {
        router.invalidate().finally(() => {
          navigate({ to: '/' })
        })
      })
    }
  }

  return (
    <div className="p-2 h-full">
      <h1>Authenticated Route</h1>
      <p>This route's content is only visible to authenticated users.</p>
      <ul className="py-2 flex gap-2">
        <li>
          <Link
            to="/dashboard"
            className="hover:underline data-[status='active']:font-semibold"
          >
            Dashboard
          </Link>
        </li>
        <li>
          <Link
            to="/invoices"
            className="hover:underline data-[status='active']:font-semibold"
          >
            Invoices
          </Link>
        </li>
        <li>
          <Link
            to="/stations"
            className="hover:underline data-[status='active']:font-semibold"
          >
            Станции
          </Link>
        </li>
        <li>
          <Link
            to="/measurements"
            className="hover:underline data-[status='active']:font-semibold"
          >
            Измерения
          </Link>
        </li>
        <li>
          <Link
            to="/currentWeather"
            className="hover:underline data-[status='active']:font-semibold"
          >
            Текущая погода
          </Link>
        </li>
        <li>
          <Link
            to="/soapRadiation"
            className="hover:underline data-[status='active']:font-semibold"
          >
            Радиация
          </Link>
        </li>
        <li>
          <Link
            to="/forecast"
            className="hover:underline data-[status='active']:font-semibold"
          >
            Прогноз на 3 дня
          </Link>
        </li>
        {/* <li>
          <Link
            to="/avgTemperature"
            className="hover:underline data-[status='active']:font-semibold"
          >
            Среднесуточная температура
          </Link>
        </li> */}
        <li>
          <button
            type="button"
            className="hover:underline"
            onClick={handleLogout}
          >
            Logout
          </button>
        </li>
      </ul>
      <hr />
      <Outlet />
    </div>
  )
}
