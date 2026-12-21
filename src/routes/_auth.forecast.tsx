import classnames from 'classnames'
import { createFileRoute } from '@tanstack/react-router'
import { Spinner } from '../components/Spinner'
import {
  ForecastDescription,
  ForecastLinks,
  ForecastSummary,
  ForecastTable,
} from '../components/Forecast'
import { useForecast, formatForecastDate } from '../utils/forecast'

// Валидация search-params: i_day ∈ [0..2]
type ForecastSearch = {
  i_day?: number
}

export const Route = createFileRoute('/_auth/forecast')({
  validateSearch: (search: Record<string, unknown>): ForecastSearch => {
    const raw = Number(search.i_day ?? 0)
    const i_day =
      Number.isFinite(raw) && raw >= 0 && raw <= 2 ? raw : 0
    return { i_day }
  },
  component: ForecastRoute,
})

function ForecastRoute() {
  // search → i_day (number)
  const { i_day: iDay = 0 } = Route.useSearch()

  const {
    data,
    isLoading,
    isFetching,
    isSuccess,
    isError,
    error,
  } = useForecast({ iDay })

  let content: React.ReactNode = null

  if (isLoading) {
    content = (
      <div className="py-10 flex justify-center">
        <Spinner text="Loading..." />
      </div>
    )
  } else if (isSuccess && data) {
    const entry = data.forecast.forecast.forecastday[iDay]
    const todayForecast = entry?.day
    const hourly = entry?.hour ?? []
    // const todayForecast = data.forecast.forecast.forecastday[iDay]?.day
    if (!todayForecast) {
      content = (
        <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-amber-700">
          Нет данных на выбранный день
        </div>
      )
    } else {
      const containerClassname = classnames('space-y-4', {
        'opacity-60 pointer-events-none': isFetching,
      })
      content = (
        <div className={containerClassname}>
          <ForecastSummary todayForecast={todayForecast} hourly={hourly} />
          <ForecastDescription iDay={iDay} todayForecast={todayForecast} />
          <ForecastTable
            iDay={iDay}
            todayForecast={todayForecast}
            hourly={hourly}
            realWeather={data.realWeather}
          />
        </div>
      )
    }
  } else if (isError) {
    content = (
      <div className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
        {(error as Error).toString()}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 text-foreground">
      <h1 className="text-2xl font-bold tracking-tight">
        Прогноз погоды в г. Донецк на {formatForecastDate(iDay)}
      </h1>

      {/* Переключатель дней — отдельная «карточка» */}
      <section className="rounded-lg border border-border bg-card shadow-sm">
        <header className="border-b border-border px-4 py-3">
          <h2 className="text-lg font-semibold">Выбор дня</h2>
        </header>
        <div className="px-4 py-4">
          <ForecastLinks />
        </div>
      </section>

      {/* Найденные данные — отдельная «карточка» */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Прогноз по часам</h2>
        {content}
      </section>

      <div className="footer-bottom text-center pb-5">
        <small className="copyright">
          Copyright &copy;{' '}
          <a href="https://www.weatherapi.com" title="Weather API">
            Weather API
          </a>
        </small>
      </div>
    </div>
  )
}