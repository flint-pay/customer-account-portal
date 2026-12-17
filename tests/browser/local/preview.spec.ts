import { expect, test } from '@playwright/test';
import { serve } from '@hono/node-server';
import { once } from 'node:events';
import type { Server } from 'node:http';
import { preview } from '../support/preview.ts';

test('the local preview lets buyers browse example records without external requests or writes', async ({ page }) => {
  const server = serve({ fetch: preview.fetch, hostname: '127.0.0.1', port: 0 }) as Server;
  try {
    await once(server, 'listening');
    const address = server.address();
    if (typeof address !== 'object' || !address) throw new Error('Preview did not bind a loopback port');
    const origin = 'http://127.0.0.1:' + address.port;
    const unexpected: string[] = [];
    page.on('request', (request) => {
      if (new URL(request.url()).origin !== origin || request.method() !== 'GET') unexpected.push(request.url());
    });
    page.on('pageerror', (error) => unexpected.push(error.message));
    const routes = new Set(['/']);
    for (const path of routes) {
      const response = await page.goto(origin + path);
      expect(response?.status(), path).toBe(200);
      expect(response?.headers()['content-security-policy']).toContain("form-action 'none'");
      await expect(page.locator('main')).toBeVisible();
      await expect(page.locator('button[type="submit"]:enabled')).toHaveCount(0);
      for (const href of await page.locator('a[href]').evaluateAll((links) => links.map((a) => a.getAttribute('href')!))) {
        const target = new URL(href, page.url());
        expect(target.origin).toBe(origin);
        routes.add(target.pathname);
      }
    }
    expect([...routes]).toEqual(expect.arrayContaining([
      '/orders/ord_example_001', '/orders/ord_example_001/return', '/invoices/inv_example_001',
      '/subscriptions/sub_example_001', '/returns/ret_example_001', '/gift-cards/gc_example_001',
    ]));
    await page.goto(origin);
    await page.getByRole('link', { name: 'Order 1001' }).click();
    await page.getByRole('link', { name: 'Start a return' }).click();
    await expect(page.locator('[data-return-select]').first()).toBeVisible();
    await expect(page.locator('main')).toContainText('House blend coffee');
    await expect(page.locator('main')).not.toContainText('Stoneware mug');
    await page.getByRole('navigation', { name: 'Account navigation' }).getByText('Subscriptions').click();
    await page.getByRole('link', { name: 'Coffee club, monthly' }).click();
    await page.getByTestId('ac-sub-action-pause').click();
    await expect(page.getByTestId('ac-pause-confirm')).toBeDisabled();
    expect(unexpected).toEqual([]);
    expect((await preview.request('/sign-out', { method: 'POST' })).status).toBe(404);
    expect((await preview.request('/invoices/inv_example_001/pay')).status).toBe(404);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
