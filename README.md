# Customer portal for order tracking, returns, and subscriptions

Already selling with Stripe? See how a Flint Pay store can let buyers track a package, start a return, or pause a subscription on your own site. The example uses Cedar & Stone, a fictional coffee roaster.

The portal reads orders and subscriptions from Flint Pay. It doesn't import your existing Stripe customers or orders. Stripe.js handles card entry when Flint requests it. You don't need a Stripe API key.

[Sign up for Flint Pay](https://app.withflintpay.com/sign-up?ref=github-customer-account-portal) · [Customer account guide](https://developers.withflintpay.com/docs/guides/headless-customer-accounts?ref=github-customer-account-portal) · [All examples](https://github.com/flint-pay/examples)

![Illustration of a coffee shop account with an invoice due, a fulfilled order, and an active coffee subscription](docs/preview.svg)

## Try it locally without a key

Use Node.js 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm run preview
```

Open [the local preview](http://127.0.0.1:4292). Select **Order 1001** to see delivery updates and a receipt. Choose Start a return to try selecting items and a reason. Under Subscriptions, open the coffee club to see the next charge and pause options.

The preview uses the app's real pages and fictional records. It runs on your computer without a database, sign-in, or API calls. You can open dialogs and fill in sample forms. Saving changes, sending email, downloading PDFs, and paying are disabled. Stop the preview with Ctrl+C.

## Connect a Flint sandbox

Use a dedicated sandbox with card payments ready (`accept_card_payments`) and a mailbox where you can receive verification codes. The server refuses live keys. Setup changes where **all buyers in this sandbox** land when they follow account links from Flint emails.

1. Run `cp .env.example .env`. Set `FLINT_API_KEY` to a sandbox test key and `FLINT_SANDBOX_ID` to the matching sandbox ID. Leave `commerce.gift_cards.secrets.write` off the key. Keep the API key on the server.
2. Run `npm run setup` to read the current mode and preview the new account URL and routes. The dry run sends no settings update.
3. If the target and routes are correct, run these commands in order. Choose an unused private snapshot path before applying. The example below saves the previous settings under `data/` before sending the update. Keep that path even if the request times out.

```sh
npm run setup -- --apply --snapshot=data/account-setup.json
npm run setup -- --check
npm run dev
```

Open [the sandbox app](http://localhost:4200), create an account, and enter the code from Flint. The email uses your sandbox's business name. A new account can be empty. The setup script doesn't create orders, subscriptions, or invoices.

- To try pausing a subscription and choosing when to cancel, add `--buyer-capabilities=demo` to the initial `--apply` command. Available actions also depend on the subscription's state.
- To show **Shop**, set `STOREFRONT_ORIGIN` to your store's origin, such as `http://localhost:4100` for the [headless storefront](https://github.com/flint-pay/headless-storefront). This adds a link. It doesn't share login sessions.
- To undo the account settings change, run `npm run setup -- --restore=PATH`, replacing `PATH` with the saved snapshot path, such as `data/account-setup.json`. If the apply response was lost, use `npm run setup -- --resume=PATH` with that same snapshot. Keep snapshots private. If settings have changed in the meantime, review them before retrying.

## What buyers can do

| Buyer task | How the portal handles it |
| --- | --- |
| Find a past order | Verify an email address, link eligible guest purchases, check tracking and refunds, or print and request a receipt. |
| Return an item | Select eligible items and a reason, follow the return, see shipping instructions, withdraw a request, or pay an exchange balance. |
| Manage billing | Download invoices and credit notes, pay an open invoice, change the default card, and retry a past-due subscription payment. |
| Manage a subscription | Pause, resume, schedule or undo cancellation, or cancel immediately when the store allows it. |
| Use gift cards | Save a card to check its balance and history. Enter its code separately on an eligible invoice or exchange to cover part or all of the balance. |
| Update an account | Manage addresses, profile, password, and email preferences, or request account deletion. Changing email requires codes sent to both addresses. |

## How the portal works

[The server](src/app.ts) renders pages with Hono and reads current data from Flint. It doesn't require a webhook endpoint. A link from an email identifies the requested page. The app checks the signed-in buyer's access before showing it.

[Credential selection](src/flint/auth.ts) stays on the server. A merchant key connects the verified login to a Flint customer. A [customer session](https://developers.withflintpay.com/docs/guides/customer-sessions?ref=github-customer-account-portal) gives the buyer access to their own records. To [pay an invoice or exchange balance](https://developers.withflintpay.com/docs/guides/headless-checkout?ref=github-customer-account-portal#collect-an-invoice-or-a-return-balance), the server gets a separate checkout credential scoped to that order.

The [payment code](src/payments/engine.ts) checks the amount the buyer saw. If a response is lost, it checks the existing attempt before starting another. Some payment methods require a redirect or additional authentication. Repeated failed gift card codes can open a Flint verification frame. A gift card that covers the whole balance needs no card entry.

Change the display name with `STORE_NAME`. Edit [buyer-facing text](src/copy.ts), [page templates](src/views/pages), and [styles](public/styles.css) to match your shop.

## Local checks

```sh
npm run check
npm run test:integration
npx playwright install chromium
npm run test:browser
```

`check` runs TypeScript and unit tests. The integration tests use local SQLite and simulated API responses. The default browser suite uses local fixtures, including stand-ins for Stripe.js and the gift card verification frame. Leave `ACCOUNT_BROWSER_MODE` unset for local checks. The tests don't verify email delivery or payment processing with external services. Node runs the TypeScript directly, so there is no build step.

## Limits before launch

- This example is for test mode only. It pins `@flintpay/node` to `9.0.0-beta.2`. SDK method names and fields can change.
- The sample login and local SQLite storage are for development. SQLite stores session and checkout credentials in plaintext. Replace the login and protect credentials, backups, and session storage before adapting this for a real store.
- Use HTTPS for a hosted app. Keep `APP_ORIGIN` aligned with the browser's origin and preserve the [security headers](src/security/headers.ts). Wallets need a registered HTTPS host.
- Gift card purchase and the recipient page linked from gift card emails are outside this portal. Buyers can paste a recipient link into the Gift cards page. Subscription renewal invoices don't accept gift cards here.

## Related examples and license

Pair the portal with the [headless storefront](https://github.com/flint-pay/headless-storefront) or see how to [process paid orders in Node.js](https://github.com/flint-pay/node-webhook-receiver). Browse the [Flint Pay examples directory](https://github.com/flint-pay/examples).

Adapted from Flint Pay's [original customer account example](https://github.com/flint-pay/examples/tree/dab75c4b55cbf2080845f6e4d3b5ac5b6a780e01/headless/account). Licensed under [Apache 2.0](LICENSE).
