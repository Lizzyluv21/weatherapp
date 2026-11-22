const apiKey = import.meta.env.VITE_SHECODES_API_KEY;

async function getJson(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Weather is temporarily unavailable. Please try again.');
  return response.json();
}

export function conditionFor(code, isDay = true) {
  if (code === 0) return { description: 'clear sky', icon: isDay ? 'CLEAR_DAY' : 'CLEAR_NIGHT' };
  if (code === 1 || code === 2) return { description: code === 1 ? 'mainly clear' : 'partly cloudy', icon: isDay ? 'PARTLY_CLOUDY_DAY' : 'PARTLY_CLOUDY_NIGHT' };
  if (code === 3) return { description: 'overcast clouds', icon: 'CLOUDY' };
  if (code === 45 || code === 48) return { description: 'mist', icon: 'FOG' };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { description: 'snow', icon: 'SNOW' };
  if ([56, 57, 66, 67].includes(code)) return { description: 'freezing rain', icon: 'SLEET' };
  if (code >= 95) return { description: 'thunderstorm', icon: 'RAIN' };
  if ([51, 53, 55].includes(code)) return { description: 'drizzle', icon: 'RAIN' };
  return { description: 'rain', icon: 'RAIN' };
}

const sheCodesIcons = {
  'clear-sky-day': 'CLEAR_DAY', 'clear-sky-night': 'CLEAR_NIGHT',
  'few-clouds-day': 'PARTLY_CLOUDY_DAY', 'few-clouds-night': 'PARTLY_CLOUDY_NIGHT',
  'scattered-clouds-day': 'PARTLY_CLOUDY_DAY', 'scattered-clouds-night': 'PARTLY_CLOUDY_NIGHT',
  'broken-clouds-day': 'CLOUDY', 'broken-clouds-night': 'CLOUDY',
  'shower-rain-day': 'RAIN', 'shower-rain-night': 'RAIN',
  'rain-day': 'RAIN', 'rain-night': 'RAIN',
  'thunderstorm-day': 'RAIN', 'thunderstorm-night': 'RAIN',
  'snow-day': 'SNOW', 'snow-night': 'SNOW', 'mist-day': 'FOG', 'mist-night': 'FOG',
};

async function getSheCodesWeather(city, signal) {
  const params = new URLSearchParams({ query: city, key: apiKey, units: 'metric' });
  const [current, forecast] = await Promise.all([
    getJson(`https://api.shecodes.io/weather/v1/current?${params}`, signal),
    getJson(`https://api.shecodes.io/weather/v1/forecast?${params}`, signal),
  ]);
  if (!current.city || !current.temperature || !forecast.daily?.length) {
    throw new Error(`We couldn't find “${city}”. Please try another city.`);
  }
  return {
    city: current.city,
    date: new Date(current.time * 1000),
    temperature: current.temperature.current,
    humidity: current.temperature.humidity,
    wind: current.wind.speed,
    description: current.condition.description,
    icon: sheCodesIcons[current.condition.icon] || 'CLOUDY',
    forecast: forecast.daily.slice(0, 5).map(day => ({
      date: new Date(day.time * 1000),
      maximum: day.temperature.maximum,
      minimum: day.temperature.minimum,
      icon: sheCodesIcons[day.condition.icon] || 'CLOUDY',
      description: day.condition.description,
    })),
    provider: 'shecodes',
  };
}

export async function getWeather(city, signal) {
  if (apiKey) return getSheCodesWeather(city, signal);
  const query = new URLSearchParams({ name: city, count: '1', language: 'en', format: 'json' });
  const locations = await getJson(`https://geocoding-api.open-meteo.com/v1/search?${query}`, signal);
  const location = locations.results?.[0];
  if (!location) throw new Error(`We couldn't find “${city}”. Please try another city.`);

  const params = new URLSearchParams({
    latitude: location.latitude,
    longitude: location.longitude,
    current: 'temperature_2m,relative_humidity_2m,is_day,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    timezone: 'auto',
    forecast_days: '5',
    wind_speed_unit: 'kmh',
  });
  const data = await getJson(`https://api.open-meteo.com/v1/forecast?${params}`, signal);
  if (!data.current || data.daily?.time?.length !== 5) {
    throw new Error('Weather is temporarily unavailable. Please try again.');
  }
  return {
    city: location.name,
    date: new Date(`${data.current.time}Z`),
    timezone: 'UTC', // The API timestamp already represents the searched city's local clock.
    temperature: data.current.temperature_2m,
    humidity: data.current.relative_humidity_2m,
    wind: data.current.wind_speed_10m,
    ...conditionFor(data.current.weather_code, data.current.is_day === 1),
    forecast: data.daily.time.map((date, index) => ({
      date: new Date(`${date}T12:00:00Z`),
      maximum: data.daily.temperature_2m_max[index],
      minimum: data.daily.temperature_2m_min[index],
      ...conditionFor(data.daily.weather_code[index]),
    })),
    provider: 'open-meteo',
  };
}
