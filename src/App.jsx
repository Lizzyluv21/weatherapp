import React, { useEffect, useRef, useState } from 'react';
import ReactAnimatedWeather from 'react-animated-weather';
import { getWeather } from './weather.js';

function WeatherIcon({ icon, size, description }) {
  return (
    <span className="weather-icon" role="img" aria-label={description || 'Weather conditions'}>
      <ReactAnimatedWeather icon={icon} color="#1e1e1e" size={size} animate={!window.matchMedia('(prefers-reduced-motion: reduce)').matches} />
    </span>
  );
}

function WeatherInfo({ weather }) {
  const options = weather.timezone ? { timeZone: weather.timezone } : {};
  const weekday = weather.date.toLocaleDateString('en-US', { ...options, weekday: 'long' });
  const time = weather.date.toLocaleTimeString('en-GB', { ...options, hour: '2-digit', minute: '2-digit', hour12: false });
  return (
    <div className="WeatherInfo">
      <div className="row">
        <div className="col-6">
          <h1>{weather.city}</h1>
          <ul>
            <li><span>{weekday} {time}</span>, {weather.description}</li>
            <li>Humidity: <strong>{weather.humidity}%</strong>, Wind: <strong>{weather.wind}km/h</strong></li>
          </ul>
        </div>
        <div className="col-lg-6 col-md-6 col-sm-8">
          <div className="temperature-container d-flex justify-content-end">
            <WeatherIcon icon={weather.icon} size={52} description={weather.description} />
            <div><span className="temperature">{Math.round(weather.temperature)}</span><span className="unit">°C</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

function WeatherForecast({ weather }) {
  return (
    <div className="WeatherForecast row" aria-label="Five-day forecast">
      {weather.forecast.map(day => (
        <div className="col" key={day.date.toISOString()}>
          <div className="WeatherForecastPreview">
            <div className="forecast-time">{day.date.toLocaleDateString('en-US', { weekday: 'short', ...(weather.timezone ? { timeZone: weather.timezone } : {}) })}</div>
            <WeatherIcon icon={day.icon} size={38} description={day.description} />
            <div className="forecast-temperature">
              <span className="forecast-temperature-max">{Math.round(day.maximum)}°</span>
              <span className="forecast-temperature-min">{Math.round(day.minimum)}°</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [query, setQuery] = useState('');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const activeRequest = useRef(null);

  async function search(city) {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setLoading(true);
    setError('');
    try {
      const result = await getWeather(city, controller.signal);
      if (!controller.signal.aborted) setWeather(result);
    } catch (failure) {
      if (controller.signal.aborted) return;
      setError(failure instanceof TypeError ? 'Unable to connect. Check your connection and try again.' : failure.message);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    search('San Francisco');
    return () => activeRequest.current?.abort();
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    const city = query.trim();
    if (!city) {
      setError('Please enter a city.');
      return;
    }
    search(city);
  }

  return (
    <main className="App">
      <div className="container">
        <div className="Weather">
          <a href="/" aria-label="Elizabeth home">
            <img src="/images/logo.webp" className="logo" alt="Elizabeth Logo" width="150" height="42" />
          </a>
          <form onSubmit={handleSubmit} aria-label="Search weather by city">
            <div className="row">
              <div className="col-9">
                <input type="search" placeholder="Enter a city.." className="form-control search-input" aria-label="City" value={query} onChange={event => setQuery(event.target.value)} />
              </div>
              <div className="col-3 p-0">
                <input type="submit" value={loading ? 'Searching…' : 'Search'} className="btn btn-primary w-100" disabled={loading} />
              </div>
            </div>
          </form>
          {error && <p className="search-error" role="alert">{error}</p>}
          <div aria-live="polite" aria-busy={loading}>
            {weather ? <><WeatherInfo weather={weather} /><WeatherForecast weather={weather} /></> : (
              <div className="loading-weather" role="status">
                {loading ? 'Loading weather…' : <button className="retry-button" onClick={() => search(query.trim() || 'San Francisco')}>Try again</button>}
              </div>
            )}
          </div>
          <footer>
            This project was coded by{' '}
            <a href="https://en.wikipedia.org/wiki/Elizabeth_I" target="_blank" rel="noopener noreferrer">Elizabeth</a>{' '}not the Queen but me and is{' '}
            <a href="https://github.com/Lizzyluv21/weatherapp" target="_blank" rel="noopener noreferrer">open-sourced on GitHub</a>{' '}and{' '}
            <a href="https://weather-app-liza.netlify.app/" target="_blank" rel="noopener noreferrer">hosted on Netlify</a>
          </footer>
        </div>
        {weather?.provider === 'open-meteo' && <div className="data-credit">Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a></div>}
      </div>
    </main>
  );
}
