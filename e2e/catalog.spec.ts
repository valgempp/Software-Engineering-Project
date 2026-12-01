import { expect, test } from '@playwright/test';

test('home page opens the model catalogue', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Browse models' })).toBeVisible();
  await page.getByRole('link', { name: 'Browse models' }).click();
  await expect(page).toHaveURL(/\/models$/);
  await expect(
    page.getByRole('heading', { name: 'Models', exact: true }),
  ).toBeVisible();
  await expect(page.locator('a[href^="/models/"]').first()).toBeVisible();
});

test('visitor sees model details and can return', async ({ page }) => {
  await page.goto('/models');
  const model = page.locator('a[href^="/models/"]').first();
  await expect(model).toBeVisible();
  const modelName = await model.innerText();
  await model.click();
  await expect(
    page.getByRole('heading', { name: modelName, exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Benchmark rank')).toBeVisible();
  await page.getByRole('link', { name: /All models/ }).click();
  await expect(page).toHaveURL(/\/models$/);
});

test('unknown frontend route displays 404 page', async ({ page }) => {
  await page.goto('/route-that-does-not-exist');
  await expect(
    page.getByRole('heading', { name: 'Page not found' }),
  ).toBeVisible();
});
