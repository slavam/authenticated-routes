import { useMemo, useState } from 'react'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from '@tanstack/react-table'
import { Link } from '@tanstack/react-router'
import Badge from 'react-bootstrap/Badge'

import {
  FORECAST_DAYS,
  HOUR_INDEXES,
  REAL_TEMP_POINTS,
  dayLabel,
  formatWind,
  toCelsius,
  type ForecastDay,
  type ForecastHour,
  type RealTempPoint,
} from '../utils/forecast'

// ---------- Ссылки на дни ----------
export function ForecastLinks() {
  return (
    <div className="bg-light border rounded nav-scroller py-1 mb-2">
      <nav className="nav d-flex justify-content-between">
        {Array.from({ length: FORECAST_DAYS }, (_, i) => (
          <Link
            key={i}
            to="/forecast"
            search={{ i_day: i }}
            className="p-3"
            activeProps={{ style: { fontWeight: 'bold' } }}
          >
            {dayLabel(i)}
          </Link>
        ))}
      </nav>
    </div>
  )
}

// ---------- Описание дня ----------
export function ForecastDescription({
  iDay,
  todayForecast,
}: {
  iDay: number
  todayForecast: ForecastDay
}) {
  const {
    condition: { icon, text },
    maxtemp_c,
    mintemp_c,
    avghumidity,
    daily_chance_of_rain,
    maxwind_kph,
  } = todayForecast

  const precipitation =
    daily_chance_of_rain === 0
      ? 'Осадков не ожидается'
      : `Вероятность осадков ${daily_chance_of_rain}%`

  const maxWind = formatWind(maxwind_kph)

  return (
    <div className="row g-0 border rounded overflow-hidden flex-md-row mb-4 shadow-sm position-relative">
      <div className="col p-4 d-flex flex-column position-static">
        <p className="card-text mb-auto">
          <img
            className="img-thumbnail rounded float-start"
            src={icon}
            alt={text}
            title={text}
          />
          {dayLabel(iDay)} ожидается <b>{text}</b>. Дневная температура достигнет{' '}
          <b>{maxtemp_c} &deg;C</b>. Ночью температура опустится до{' '}
          <b>{mintemp_c} &deg;C</b>. {precipitation}. Влажность будет около{' '}
          <b>{avghumidity}%</b>. Скорость ветра <b>{maxWind} м/сек</b>
        </p>
      </div>
    </div>
  )
}

// ---------- Сводка (в стиле RadiationSummary) ----------
export function ForecastSummary({
  todayForecast,
  hourly,
}: {
  todayForecast: ForecastDay
  hourly: ForecastHour[]
}) {
  // const hourly = HOUR_INDEXES.map((idx) => todayForecast.hour[idx])
  const points = HOUR_INDEXES.map((idx) => hourly[idx]).filter(Boolean)
  const temps = points.map((h) => h.temp_c)
  const max = Math.max(...temps)
  const min = Math.min(...temps)
  const avg = temps.reduce((a, b) => a + b, 0) / temps.length
  const maxWind = Math.max(...hourly.map((h) => h.wind_kph))

  return (
    <div className="flex flex-wrap items-center gap-3 text-base text-foreground">
      <span className="font-medium">Макс. t&deg;C</span>
      <Badge bg="secondary">{max.toFixed(1)}</Badge>
      <span className="font-medium">Мин. t&deg;C</span>
      <Badge bg="secondary">{min.toFixed(1)}</Badge>
      <span className="font-medium">Средняя t&deg;C</span>
      <Badge bg="secondary">{avg.toFixed(1)}</Badge>
      <span className="font-medium">Макс. ветер м/с</span>
      <Badge bg="secondary">{formatWind(maxWind)}</Badge>
    </div>
  )
}

// ---------- Таблица по часам (TanStack Table) ----------
type ForecastRow = {
  hour: string
  icon: string
  text: string
  temp_c: number
  real_temp?: string
  wind_ms: string
  wind_degree: number
  precip_mm: number
  cloud: number
  humidity: number
  pressure_mb: number
}

const columnHelper = createColumnHelper<ForecastRow>()

export function ForecastTable({
  iDay,
  todayForecast,
  hourly,
  realWeather = [],
}: {
  iDay: number
  todayForecast: ForecastDay
  hourly: ForecastHour[]
  realWeather?: RealTempPoint[]
}) {
  const [sorting, setSorting] = useState<SortingState>([])

  const realTemps: (string | undefined)[] = []
  if (iDay === 0 && realWeather.length) {
    realWeather.forEach((rw) => {
      const idx = REAL_TEMP_POINTS.indexOf(
        rw.point as (typeof REAL_TEMP_POINTS)[number]
      )
      if (idx !== -1) realTemps[idx] = toCelsius(rw.value).toFixed(1)
    })
  }

  const rows: ForecastRow[] = useMemo(
    () =>
      HOUR_INDEXES.map((hourIdx, i) => {
        const d = hourly[hourIdx] // ← было todayForecast.hour[hourIdx]
        if (!d) {
          return {
            hour: `${String(HOUR_INDEXES[i]).padStart(2, '0')}:00`,
            icon: '',
            text: '',
            temp_c: NaN,
            real_temp: realTemps[i],
            wind_ms: '',
            wind_degree: NaN,
            precip_mm: NaN,
            cloud: NaN,
            humidity: NaN,
            pressure_mb: NaN,
          }
        }
        return {
          hour: `${String(HOUR_INDEXES[i]).padStart(2, '0')}:00`,
          icon: d.condition.icon,
          text: d.condition.text,
          temp_c: d.temp_c,
          real_temp: realTemps[i],
          wind_ms: formatWind(d.wind_kph),
          wind_degree: d.wind_degree,
          precip_mm: d.precip_mm,
          cloud: d.cloud,
          humidity: d.humidity,
          pressure_mb: d.pressure_mb,
        }
      }),
    [hourly, iDay, realWeather]
  )

  const columns = useMemo(
    () => [
      // ... как было, только заголовок температуры:
      columnHelper.accessor('hour', {
        header: 'Час',
        cell: (info) => info.getValue(),
        enableSorting: false,
      }),
      columnHelper.accessor('icon', {
        header: 'Погода',
        cell: (info) => (
          <img
            className="img-thumbnail rounded mx-auto"
            src={info.getValue()}
            alt={info.row.original.text}
            title={info.row.original.text}
          />
        ),
        enableSorting: false,
      }),
      columnHelper.accessor('temp_c', {
        header: () => (
          <>
            Температура &deg;C
            {iDay === 0 ? (
              <>
                <br />
                прогноз/факт
              </>
            ) : null}
          </>
        ),
        cell: (info) => (
          <>
            {info.getValue()}
            {info.row.original.real_temp ? `/${info.row.original.real_temp}` : null}
          </>
        ),
        sortingFn: (a, b) => a.original.temp_c - b.original.temp_c,
      }),
      // ... остальные колонки без изменений
      columnHelper.accessor('wind_ms', {
        header: 'Ветер м/с',
        cell: (info) => info.getValue(),
        sortingFn: (a, b) => Number(a.original.wind_ms) - Number(b.original.wind_ms),
      }),
      columnHelper.accessor('wind_degree', {
        header: 'Направление &deg;',
        cell: (info) => info.getValue(),
      }),
      columnHelper.accessor('precip_mm', {
        header: 'Осадки мм',
        cell: (info) => info.getValue(),
      }),
      columnHelper.accessor('cloud', {
        header: 'Облачность %',
        cell: (info) => info.getValue(),
      }),
      columnHelper.accessor('humidity', {
        header: 'Влажность %',
        cell: (info) => info.getValue(),
      }),
      columnHelper.accessor('pressure_mb', {
        header: 'Давление mb',
        cell: (info) => info.getValue(),
      }),
    ],
    [iDay]
  )

  const table = useReactTable<ForecastRow>({
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    enableSortingRemoval: true,
    enableMultiSort: false,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  return (
    <div className="overflow-x-auto rounded-lg border border-border shadow-sm">
      <table className="min-w-full text-sm text-foreground">
        <thead className="bg-muted">
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((header) => {
                const canSort = header.column.getCanSort()
                const sortDir = header.column.getIsSorted()
                return (
                  <th
                    key={header.id}
                    onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                    className={[
                      'border-b border-border px-4 py-3 text-center font-semibold text-foreground/90',
                      'border-r border-border last:border-r-0',
                      canSort
                        ? 'cursor-pointer select-none hover:bg-muted/70 transition-colors'
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    title={canSort ? 'Нажмите для сортировки' : undefined}
                  >
                    <span className="inline-flex items-center justify-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {canSort &&
                        (sortDir === 'asc' ? '🔼' : sortDir === 'desc' ? '🔽' : '↕️')}
                    </span>
                  </th>
                )
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              className="border-b border-border last:border-b-0 even:bg-muted/30 hover:bg-muted/60 transition-colors"
            >
              {row.getVisibleCells().map((cell) => (
                <td
                  key={cell.id}
                  className="border-r border-border px-4 py-2.5 text-center align-middle last:border-r-0"
                >
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
          {table.getRowModel().rows.length === 0 && (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-8 text-center text-foreground/60"
              >
                Нет данных
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}