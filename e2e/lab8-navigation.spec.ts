import { expect, test } from '@playwright/test';

async function signUpTemporaryUser(
  page: import('@playwright/test').Page,
  suffix: string,
) {
  const unique = `${Date.now()}-${suffix}`;
  const response = await page.request.post('/api/auth/register', {
    data: {
      email: `e2e-${unique}@example.com`,
      username: `e2e_${unique}`,
      password: 'Password123!',
      privacyAccepted: true,
    },
  });
  expect(response.status()).toBe(201);
}

test('home and main navigation open compare, suggestions, and ranking with active styling', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('main').getByRole('link', { name: 'Compare' }).click();
  await expect(page).toHaveURL(/\/compare$/);
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Compare' }),
  ).toHaveAttribute('aria-current', 'page');

  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Suggestions' })
    .click();
  await expect(page).toHaveURL(/\/suggestions$/);
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Suggestions' }),
  ).toHaveAttribute('aria-current', 'page');

  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Ranking' })
    .click();
  await expect(page).toHaveURL(/\/ranking$/);
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Ranking' }),
  ).toHaveAttribute('aria-current', 'page');
});

test('compares two models, saves and deletes the comparison without leaving data', async ({
  page,
}) => {
  await signUpTemporaryUser(page, 'compare');
  await page.goto('/compare');

  const checkboxes = page.getByRole('checkbox');
  await expect(checkboxes.first()).toBeVisible();
  await checkboxes.nth(0).check();
  await checkboxes.nth(1).check();

  const comparisonName = `E2E Pick ${Date.now()}`;
  await page.getByLabel('Comparison name').fill(comparisonName);
  await page.getByRole('button', { name: 'Save selection' }).click();
  await expect(page.getByText(comparisonName)).toBeVisible();

  const row = page.locator('li', { hasText: comparisonName });
  await row.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText(comparisonName)).toBeHidden();
});

test('adds and deletes a model suggestion without leaving data', async ({
  page,
}) => {
  await signUpTemporaryUser(page, 'suggest');
  await page.goto('/suggestions');

  const modelName = `E2E Model ${Date.now()}`;
  await page.getByLabel('Model name').fill(modelName);
  await page.getByLabel('Provider').fill('E2E Provider');
  await page.getByRole('button', { name: 'Suggest model' }).click();
  await expect(page.getByText(modelName)).toBeVisible();

  const row = page.locator('li', { hasText: modelName });
  await row.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText(modelName)).toBeHidden();
});
