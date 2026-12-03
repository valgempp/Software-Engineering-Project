import { expect, test } from '@playwright/test';

test('home links open the comparison page and highlight the active link', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('main').getByRole('link', { name: 'Compare' }).click();
  await expect(page).toHaveURL(/\/compare$/);
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Compare' }),
  ).toHaveAttribute('aria-current', 'page');
  await expect(
    page.getByRole('heading', { name: 'Compare Models' }),
  ).toBeVisible();
  await page.getByRole('navigation').getByRole('link', { name: 'Ranking' }).click();
  await expect(page).toHaveURL(/\/ranking$/);
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Ranking' }),
  ).toHaveAttribute('aria-current', 'page');
});
