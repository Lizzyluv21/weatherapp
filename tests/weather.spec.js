import { test, expect } from '@playwright/test';

const conditions = {
  current: { time: '2026-11-22T16:09', temperature_2m: 12, relative_humidity_2m: 78, wind_speed_10m: 3.13, weather_code: 3, is_day: 1 },
  daily: {
    time: ['2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26'],
    weather_code: [3, 3, 61, 61, 3], temperature_2m_max: [12, 14, 17, 17, 17], temperature_2m_min: [8, 7, 8, 14, 13],
  },
};

test.beforeEach(async ({ page }) => {
  await page.route('https://geocoding-api.open-meteo.com/**', route => {
    const name = new URL(route.request().url()).searchParams.get('name');
    return route.fulfill({ json: { results: name === 'unknowncityxyz' ? [] : [{ name, latitude: 37.77, longitude: -122.42 }] } });
  });
  await page.route('https://api.open-meteo.com/**', route => route.fulfill({ json: conditions }));
});

test('matches the reference desktop layout and weather display', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'San Francisco' })).toBeVisible();
  await expect(page.locator('.temperature')).toHaveText('12');
  await expect(page.getByText('Sunday 16:09')).toBeVisible();
  await expect(page.locator('.WeatherForecastPreview')).toHaveCount(5);
  await expect(page.locator('canvas')).toHaveCount(6);
  await expect(page.locator('.forecast-time')).toHaveText(['Sun', 'Mon', 'Tue', 'Wed', 'Thu']);
  const card = await page.locator('.Weather').boundingBox();
  expect(card).toMatchObject({ x: 332, y: 60, width: 776, height: 665 });
  await expect(page.getByRole('img', { name: 'Elizabeth Logo' })).toHaveAttribute('src', '/images/logo.webp');
  await expect(page.locator('.logo')).toHaveJSProperty('naturalWidth', 800);
  expect(errors).toEqual([]);
});

test('searches a different city using Enter', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading')).toHaveText('San Francisco');
  await page.getByRole('searchbox', { name: 'City' }).fill('London');
  await page.getByRole('searchbox', { name: 'City' }).press('Enter');
  await expect(page.getByRole('heading')).toHaveText('London');
  await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeEnabled();
});

test('validates empty and unknown searches, then recovers', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading')).toHaveText('San Francisco');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Please enter a city.');
  await page.getByRole('searchbox').fill('unknowncityxyz');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText("couldn't find");
  await expect(page.getByRole('heading')).toHaveText('San Francisco');
  await page.getByRole('searchbox').fill('Paris');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('heading')).toHaveText('Paris');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('recovers from an initial network failure', async ({ page }) => {
  await page.route('https://api.open-meteo.com/**', route => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Unable to connect');
  await page.route('https://api.open-meteo.com/**', route => route.fulfill({ json: conditions }));
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading')).toHaveText('San Francisco');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('preserves mobile wrapping without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading')).toHaveText('San Francisco');
  const card = await page.locator('.Weather').boundingBox();
  expect(card).toMatchObject({ x: 12, y: 60, width: 366, height: 1024 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await expect(page.locator('.WeatherForecastPreview')).toHaveCount(5);
});
