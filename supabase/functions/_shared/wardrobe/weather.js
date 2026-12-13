// מזג אוויר מ-Open-Meteo: חינמי, בלי מפתח, עובד גם מהדפדפן וגם מ-Deno (פונקציית notify).
// מביאים תחזית שעתית של היום, כדי להבדיל בין בוקר קר, צהריים חמים וערב קריר.

const CODES = {
  0: ['בהיר', '☀️'], 1: ['בהיר ברובו', '🌤️'], 2: ['מעונן חלקית', '⛅'], 3: ['מעונן', '☁️'],
  45: ['ערפל', '🌫️'], 48: ['ערפל', '🌫️'],
  51: ['טפטוף', '🌦️'], 53: ['טפטוף', '🌦️'], 55: ['טפטוף', '🌦️'],
  61: ['גשם קל', '🌧️'], 63: ['גשם', '🌧️'], 65: ['גשם חזק', '🌧️'],
  71: ['שלג', '🌨️'], 73: ['שלג', '🌨️'], 75: ['שלג', '🌨️'],
  80: ['ממטרים', '🌦️'], 81: ['ממטרים', '🌧️'], 82: ['ממטרים חזקים', '⛈️'],
  95: ['סופת רעמים', '⛈️'], 96: ['סופת רעמים', '⛈️'], 99: ['סופת רעמים', '⛈️'],
}
const RAIN_CODES = new Set([51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99])

export const DEFAULT_LOCATION = { city: 'תל אביב', lat: 32.0853, lon: 34.7818, timezone: 'Asia/Jerusalem' }

/**
 * תחזית ליום (ברירת מחדל: היום באזור הזמן של המיקום).
 * מחזיר סיכום יומי + hours: { hour, feels, temp, rain, wind, humidity } לכל שעה ביום.
 * @param {{ lat?: number, lon?: number, timezone?: string, date?: string }} [opts]
 */
export async function fetchWeather({ lat, lon, timezone = 'Asia/Jerusalem', date } = {}) {
  const params = new URLSearchParams({
    latitude: String(lat ?? DEFAULT_LOCATION.lat),
    longitude: String(lon ?? DEFAULT_LOCATION.lon),
    timezone,
    daily: 'temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max,weather_code,uv_index_max',
    hourly: 'temperature_2m,apparent_temperature,precipitation_probability,wind_speed_10m,relative_humidity_2m',
    forecast_days: '3',
  })
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`)
  if (!res.ok) throw new Error(`weather ${res.status}`)
  return parseForecast(await res.json(), date)
}

/** פירוק תשובת Open-Meteo (מופרד כדי שאפשר לבדוק בלי רשת). */
export function parseForecast(json, date) {
  const d = json.daily
  const i = date ? Math.max(0, d.time.indexOf(date)) : 0
  const day = d.time[i]
  const code = d.weather_code[i]
  const [label, icon] = CODES[code] || ['', '🌡️']
  const h = json.hourly || {}
  const hours = []
  for (let k = 0; k < (h.time || []).length; k++) {
    if (!h.time[k].startsWith(day)) continue
    hours.push({
      hour: Number(h.time[k].slice(11, 13)),
      temp: h.temperature_2m[k],
      feels: h.apparent_temperature[k],
      rain: h.precipitation_probability?.[k] ?? 0,
      wind: h.wind_speed_10m?.[k] ?? 0,
      humidity: h.relative_humidity_2m?.[k] ?? 50,
    })
  }
  return {
    date: day,
    tempMax: Math.round(d.temperature_2m_max[i]),
    tempMin: Math.round(d.temperature_2m_min[i]),
    feelsMax: Math.round(d.apparent_temperature_max[i]),
    feelsMin: Math.round(d.apparent_temperature_min[i]),
    rainProb: d.precipitation_probability_max[i] ?? 0,
    uv: d.uv_index_max?.[i] ?? null,
    code, label, icon, hours,
  }
}

/** חיפוש עיר (לשמירת קואורדינטות בהעדפות). */
export async function searchCity(name) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=6&language=he&format=json`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`geocoding ${res.status}`)
  const json = await res.json()
  return (json.results || []).map((r) => ({
    city: r.name, country: r.country, admin: r.admin1, lat: r.latitude, lon: r.longitude, timezone: r.timezone,
  }))
}

/**
 * הטמפרטורות (מורגשות) בחלון השעות שבו לובשים את התלבושת.
 * main = הטמפרטורה שלפיה בוחרים את הבסיס (חציון החלון), low/high = הקצוות (לשכבה להוריד / להוסיף).
 * window = [שעת התחלה, שעת סיום], למשל עבודה [7, 19], ערב [19, 23].
 */
export function windowTemps(weather, window = [8, 20]) {
  if (!weather) return { main: 22, low: 22, high: 22, rain: 0, wind: 0, humidity: 50, known: false }
  const [from, to] = window
  const hrs = (weather.hours || []).filter((h) => h.hour >= from && h.hour <= to && h.feels != null)
  if (!hrs.length) {
    // בלי תחזית שעתית: הערכה מהיומית
    const hi = weather.feelsMax ?? weather.tempMax
    const lo = weather.feelsMin ?? weather.tempMin
    const evening = from >= 17
    return { main: evening ? lo + (hi - lo) * 0.3 : lo + (hi - lo) * 0.6, low: lo, high: hi, rain: weather.rainProb ?? 0, wind: 0, humidity: 50, lowHour: evening ? to : from, highHour: evening ? from : 14, known: true }
  }
  const feels = hrs.map((h) => h.feels)
  const low = Math.min(...feels)
  const high = Math.max(...feels)
  const sorted = [...feels].sort((a, b) => a - b)
  const main = sorted[Math.floor(sorted.length / 2)]
  return {
    main,
    low,
    high,
    rain: Math.max(...hrs.map((h) => h.rain)),
    wind: Math.max(...hrs.map((h) => h.wind)),
    humidity: Math.round(hrs.reduce((s, h) => s + h.humidity, 0) / hrs.length),
    lowHour: hrs[feels.indexOf(low)].hour,
    highHour: hrs[feels.indexOf(high)].hour,
    known: true,
  }
}

export function isRainy(weather, rainProb) {
  const p = rainProb ?? weather?.rainProb ?? 0
  return p >= 50 || (!!weather && RAIN_CODES.has(weather.code) && p >= 30)
}

/** טקסט קצר בעברית, למשל "☁️ מעונן · 12°–19° · גשם 60%" */
export function weatherText(w) {
  if (!w) return ''
  const rain = w.rainProb >= 20 ? ` · גשם ${w.rainProb}%` : ''
  return `${w.icon} ${w.label} · ${w.tempMin}°–${w.tempMax}°${rain}`
}
