# The Great Mitch

[Public form](https://joelsiloko.github.io/the-great-mitch/) · [Pages deployments](https://github.com/joelsiloko/the-great-mitch/actions)

No payments are processed. Next saves an amount in USD cents. Submit pledge adds the contact details. Both stages send an organizer alert under the same reference.

## Run locally

With Node 24 from the repository root, run `npm test` and `npm run dev`. Open http://127.0.0.1:3000. Local development uses an in-memory database, sends no email and resets on restart. No npm install is needed.

## Deploy

- **Frontend** — Edit index.html and push to main. GitHub Pages publishes the root. The form uses the hosted API on joelsiloko.github.io and the local server during development.
- **Worker backend** — The original API uses worker/index.js, a private D1 database and worker/Notify.gs. See [independent deployment instructions](worker/README.md) for a copy under your Cloudflare account. A Git push alone does not update a running Worker.
- **Google backend option** — backend/Code.gs implements the entire submission and email flow in one Google Apps Script project. Set the INBOX script property privately in Project Settings. Deploy as a web app running as yourself with Anyone access. Set the frontend API to the resulting /exec URL and use text/plain for JSON requests to Apps Script. For later releases use Deploy → Manage deployments → select the web app → Edit → New version → Deploy. This retains the URL. Copy your changes back into Git so the two versions stay in sync.

## Data and limits

The Google version stores one private Script Property per pledge, keyed by pledge ID. Only project editors should have access. The public handler never returns the stored donor details. Check amountMail and detailsMail for send status. A sent status records a successful MailApp call. Use your inbox to verify receipt.

Each deployment has its own records. Keep API endpoints in place until in-progress tests finish. The Google version is intended for small tests and is subject to [service quotas](https://developers.google.com/apps-script/guides/services/quotas). Add spam protection, access controls for administrative tools, a retention policy and monitored retries before production use.

Never commit email addresses, database exports, secrets or credentials. All tracked files on main are public.
