# SheCodes Weather — React recreation

A React + Vite recreation of https://www.weather.shecodes.io/

## Run locally

```sh
npm install
npm run dev
```

## Weather data

The default implementation uses live [Open-Meteo](https://open-meteo.com/) geocoding and weather APIs without an API key. Search a city and press Search or Enter. Temperatures are Celsius, wind speeds are km/h, and the forecast starts with today, matching the original. Current weather times use the searched city's local clock. The original site's third-party attribution links are preserved for visual fidelity; this recreation is built with Vite and hosted separately.

Default weather values may differ from the reference because the providers differ. A small Open-Meteo attribution appears below the card when using that provider. Empty searches, unknown cities, and network failures show recoverable errors. A failed search preserves the previous weather. Weather icon animation respects reduced-motion preferences.
