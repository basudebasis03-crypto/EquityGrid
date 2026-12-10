import { expect, test } from '@playwright/test';

test.describe('EquityGrid Browser UI Smoke & Responsiveness', () => {
  test('renders landing hero, navigation, theme toggle, protected route gate, and legal disclosures without console errors', async ({ page }) => {
    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByText('Multi-Agent Market Intelligence & Verified Equity Research')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Launch AI Research' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Explore Live Markets' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Latest Market News' })).toBeVisible();

    // Theme toggle works
    const html = page.locator('html');
    await expect(html).toHaveClass(/dark/);
    await page.getByRole('button', { name: 'Switch to Light Mode' }).click();
    await expect(html).not.toHaveClass(/dark/);

    // Protected route redirects cleanly to Sign In gate with continuing label
    await page.getByRole('button', { name: 'Explore Live Markets' }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText('Continuing to Market Research')).toBeVisible();

    // About & 10-Step Research Guide toggle work
    await page.getByRole('link', { name: 'About' }).click();
    await expect(page).toHaveURL(/\/about/);
    await expect(page.getByText('Transparent Stock Research')).toBeVisible();
    await page.getByRole('button', { name: '10-Step Research Guide' }).click();
    await expect(page.getByText('10-Step Independent Company Research Guide')).toBeVisible();

    // Legal disclosures navigation works
    await page.getByRole('link', { name: 'Disclosures', exact: true }).click();
    await expect(page).toHaveURL(/\/legal/);
    await expect(page.getByText('1. Financial Disclaimer')).toBeVisible();

    // Mobile viewport check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Toggle navigation menu' })).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
