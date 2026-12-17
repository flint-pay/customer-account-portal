// A read-only tour of the real account views with fictional data. This process has no
// database, account routes, API client, payment pages or connection to the sandbox app.
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { testModeBanner } from '../../../src/copy.ts';
import { renderPage, type PageId } from '../../../src/views/index.ts';
import { ids, invoice, pageContext } from './fixtures.ts';

const pages = new Map<string, [PageId, string?]>([
  ['/', ['ac-home', 'nothing_needed']],
  ['/orders', ['ac-orders']],
  [`/orders/${ids.order}`, ['ac-order']],
  [`/orders/${ids.order}/receipt`, ['ac-order-receipt']],
  [`/orders/${ids.order}/return`, ['ac-return-start']],
  ['/returns', ['ac-returns']],
  [`/returns/${ids.returnId}`, ['ac-return']],
  ['/subscriptions', ['ac-subscriptions']],
  [`/subscriptions/${ids.subscription}`, ['ac-subscription']],
  ['/invoices', ['ac-invoices']],
  [`/invoices/${ids.invoice}`, ['ac-invoice']],
  ['/gift-cards', ['ac-gift-cards']],
  [`/gift-cards/${ids.giftCard}`, ['ac-gift-card']],
  ['/payment-methods', ['ac-payment-methods']],
  ['/profile', ['ac-profile']],
  ['/addresses', ['ac-addresses']],
  ['/email-preferences', ['ac-email-preferences', 'signed_in']],
  ['/privacy', ['ac-privacy', 'empty']],
]);

const publicDir = fileURLToPath(new URL('../../../public', import.meta.url));
export const preview = new Hono();
preview.use('*', async (c, next) => {
  c.header('Content-Security-Policy', "default-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'");
  c.header('Cache-Control', 'no-store');
  await next();
});
preview.get('/assets/*', serveStatic({ root: publicDir, rewriteRequestPath: (path) => path.slice('/assets'.length) }));
preview.get('/js/*', serveStatic({ root: publicDir }));
preview.get('/preview.js', (c) => {
  c.header('Content-Type', 'text/javascript');
  return c.body(`
    const pages = new Set(${JSON.stringify([...pages.keys()])});
    for (const link of Array.from(document.links)) {
      if (link.origin === location.origin && pages.has(link.pathname) && !link.search) continue;
      link.removeAttribute('href');
      link.setAttribute('aria-disabled', 'true');
      link.title = 'Unavailable in this read-only preview';
    }
    for (const button of document.querySelectorAll('button[type="submit"], input[type="submit"]')) {
      button.disabled = true;
    }
  `);
});

for (const [path, [id, variant]] of pages) {
  preview.get(path, (c) => {
    const ctx = pageContext(id, variant);
    ctx.storefrontOrigin = null;
    ctx.support = {};
    ctx.timeZone = 'UTC';
    // Use just the first record from each list so every row has a matching detail page.
    for (const key of ['orders', 'subscriptions', 'invoices', 'returns']) {
      const list = ctx.data[key]?.value;
      if (list?.items) ctx.data[key].value = { items: list.items.slice(0, 1) };
    }
    // Keep the order and payment earlier than the delivery updates in this tour.
    const orderedAt = '2026-10-02T15:04:00Z';
    const order = ctx.data.orders?.value?.items[0] ?? ctx.data.order ?? ctx.data.billing_history?.value?.items[0];
    if (order?.created_at) order.created_at = orderedAt;
    if (ctx.data.payments?.value) {
      ctx.data.payments.value = ctx.data.payments.value.map((payment: object) => ({ ...payment, created_at: orderedAt }));
    }
    if (ctx.data.refunds?.value) ctx.data.refunds.value = [];
    if (id === 'ac-return-start') {
      // This preview order contains only the coffee. The full test fixture also exercises an unrelated mug.
      ctx.data.eligibility.line_items = ctx.data.eligibility.line_items.filter(
        (line: { order_line_item_id: string }) => line.order_line_item_id === ids.line,
      );
    }
    if (id === 'ac-home') {
      ctx.data.invoices.value.items = [invoice({ buyer_actions: [{ kind: 'pay', is_required: true, is_available: false }] })];
    }
    const document = renderPage(id, ctx)
      .replace(testModeBanner, 'Local preview with sample data. You can browse the account, but changes and payments are disabled.')
      .replace('</body>', '<script type="module" src="/preview.js"></script></body>');
    return c.html(document);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  serve({ fetch: preview.fetch, hostname: '127.0.0.1', port: 4292 }, () => {
    console.info('Open http://127.0.0.1:4292 for the local customer account preview.');
  });
}
