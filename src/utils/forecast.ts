import { queryOptions, useQuery } from '@tanstack/react-query'

// ---------- Типы ----------
export type ForecastCondition = {
  icon: string
  text: string
  code?: number
}

export type ForecastHour = {
  time_epoch: number
  time: string
  temp_c: number
  is_day: number
  condition: ForecastCondition
  wind_kph: number
  wind_degree: number
  wind_dir?: string
  pressure_mb: number
  precip_mm: number
  snow_cm?: number
  humidity: number
  cloud: number
}

export type ForecastDay = {
  maxtemp_c: number
  mintemp_c: number
  avgtemp_c?: number
  maxwind_kph: number
  totalprecip_mm?: number
  totalsnow_cm?: number
  avgvis_km?: number
  avghumidity: number
  daily_will_it_rain?: number
  daily_chance_of_rain: number
  daily_will_it_snow?: number
  daily_chance_of_snow?: number
  condition: ForecastCondition
  uv?: number
}

export type ForecastAstro = {
  sunrise: string
  sunset: string
  moonrise: string
  moonset: string
  moon_phase: string
  moon_illumination: number
  is_moon_up: number
  is_sun_up: number
}

export type ForecastDayEntry = {
  date: string
  date_epoch: number
  day: ForecastDay
  astro: ForecastAstro
  hour: ForecastHour[]
}

export type ForecastResponse = {
  location?: {
    name: string
    region?: string
    country?: string
    lat?: number
    lon?: number
    tz_id?: string
    localtime_epoch?: number
    localtime?: string
  }
  current?: unknown
  forecast: {
    forecastday: ForecastDayEntry[]
  }
}

export type RealTempPoint = {
  point: number
  value: number
}

export type ForecastParams = {
  iDay: number
}

// ---------- Константы ----------
export const FORECAST_DAYS = 3
export const ABSOLUTE_ZERO = 273.15

/** Индексы часов в массиве hour[] для 8 точек по 3 часа */
export const HOUR_INDEXES = [0, 3, 6, 9, 12, 15, 18, 21] as const

/** Соответствие point -> индекс в HOUR_INDEXES (для реальных температур) */
export const REAL_TEMP_POINTS = [
  0, 10800, 21600, 32400, 43200, 54000, 64800, 75600,
] as const

export const dateOptions: Intl.DateTimeFormatOptions = {
  month: 'long',
  day: 'numeric',
}

// ---------- Утилиты ----------
const DAY_MS = 24 * 3600 * 1000

export function formatForecastDate(iDay: number, base = Date.now()): string {
  return new Date(base + iDay * DAY_MS).toLocaleDateString('ru', dateOptions)
}

export function dayLabel(iDay: number, base = Date.now()): string {
  if (iDay === 0) return 'Сегодня'
  if (iDay === 1) return 'Завтра'
  return formatForecastDate(iDay, base)
}

export const toCelsius = (kelvin: number) => kelvin - ABSOLUTE_ZERO
export const formatWind = (kph: number) => ((kph * 1000) / 3600).toFixed(1)

// ---------- Запросы ----------
async function fetchForecast(): Promise<ForecastResponse> {
  const apiKey = process.env.WEATHER_API_KEY
  const url = `http://api.weatherapi.com/v1/forecast.json?key=2ca6be9004a34fcbadf72634241608&q=id:2495932&days=3`
  // const url = new URL('http://10.54.1.11:8083/observations/forecast') // ← поменяйте на реальный эндпоинт
  const res = await fetch(url.toString())
  if (!res.ok) {
    throw new Error(`Failed to load forecast: ${res.status}`)
  }
  return res.json()
}

async function fetchTodayTempDonetsk(): Promise<RealTempPoint[]> {
  const reportDate = new Date().toISOString().slice(0, 10)
  let reportDateSec = Math.round(new Date(reportDate).getTime() / 1000)
  try {
    let data = await fetch(`http://10.54.1.30:8640/get?quality=1&sources=100&hashes=795976906&point=0,10800,21600,32400,43200,54000,64800,75600&stations=34519&notbefore=${reportDateSec}&notafter=${reportDateSec + 22 * 60 * 60}`)
    let realWeather = await data.json()
    return Array.isArray(realWeather) ? realWeather : []
  } catch (error) {
    console.error('CSDN API Error:', error);
    return []
  }
}
//   const url = new URL('http://10.54.1.11:8083/observations/today-temp-donetsk') // ← поменяйте на реальный эндпоинт
//   const res = await fetch(url.toString())
//   if (!res.ok) {
//     throw new Error(`Failed to load real temp: ${res.status}`)
//   }
//   return res.json()
export async function fetchWeatherForecast3() {
  const apiKey = process.env.WEATHER_API_KEY
  const query = `http://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=id:2495932&days=3`
  // revalidatePath('/dashboard/forecast')
  // // revalidatePath(path)
  try {
    let data = await fetch(query)
    return Array.isArray(data) ? data : []
    // return await data.json()
  } catch (error) {
    console.error('WeatherAPI Error:', error);
  }
}



// ---------- queryOptions ----------
export const forecastQueryOptions = (params: ForecastParams) =>
  queryOptions({
    queryKey: ['forecast', params],
    queryFn: async () => {
      const [forecast, realWeather] = await Promise.all([
        fetchForecast(),
        params.iDay === 0
          ? fetchTodayTempDonetsk()
          : Promise.resolve<RealTempPoint[]>([]),
      ])
      return {
        forecast,
        realWeather: realWeather ?? [], // ← гарантируем массив
      }
    },
    staleTime: 5 * 60_000,
  })

export function useForecast(params: ForecastParams) {
  return useQuery(forecastQueryOptions(params))
}