# The Great Mitch

[Public form](https://joelsiloko.github.io/the-great-mitch/) · [Pages deployments](https://github.com/joelsiloko/the-great-mitch/actions)

No payments are processed. Next saves an amount in USD cents. The next step saves contact details. Submit pledge saves a required message of up to 280 characters. All three steps send the organizer an email under the same reference. Messages are private.

## Edit from your phone

1. **Frontend** — Open [index.html](https://github.com/joelsiloko/the-great-mitch/edit/main/index.html) in your browser, edit, then commit to main. GitHub Pages publishes the change.
2. **Backend and email** — Open [your Google Apps Script editor](https://script.google.com/home/projects/1clNwjloLjjxmho3g8HoDX_zbX9FlALLUwUsbLx89tiqvZKOh0c505yIU/edit). Request the desktop website in your mobile browser if necessary. Edit Code.gs and save. Choose Deploy → Manage deployments → **Pledge API — GitHub Pages** → Edit (pencil) → New version → Deploy. Keep the deployment URL. Avoid changing the older notification-only deployment.
3. **Records** — In the Google project, open Project Settings → Script Properties. Each new pledge is stored under pledge.<id>. INBOX is the private recipient. Google limits how many properties appear in the settings panel. Use the owner-only editor for private data.
4. **Keeping a code copy** — backend/Code.gs is a snapshot. Changes in GitHub do not update Google automatically. If you edit the snapshot on GitHub, copy it into the Apps Script editor before deploying. If you edit in Google, copy the source back to GitHub to track revisions. Never copy any property values.

The public form uses Google Apps Script. The Worker folder documents the previous two-step backend. It does not support messages. Older records stay in the previous database. No ChatGPT session is needed for releases.

## Run locally

With Node 24 from the repository root, run `npm test` and `npm run dev`. Open http://127.0.0.1:3000. Local development uses an in-memory database, sends no email and resets on restart. No npm install is needed.

## Deployment options

- **Frontend** — Edit index.html and push to main. GitHub Pages publishes the root. The form uses Google Apps Script on joelsiloko.github.io and the local server during development.
- **Worker backend** — The original API uses worker/index.js, a private D1 database and worker/Notify.gs. See [independent deployment instructions](worker/README.md) for a copy under your Cloudflare account. A Git push alone does not update a running Worker.
- **Google backend (active)** — backend/Code.gs implements the entire submission and email flow in one Google Apps Script project. Set the INBOX script property privately in Project Settings. Deploy as a web app running as yourself with Anyone access. Use the command below with the resulting /exec URL. The form selects the right content type automatically. For later releases use Deploy → Manage deployments → select the web app → Edit → New version → Deploy. This retains the URL. Copy your changes back into Git so the two versions stay in sync.

## Optional CLI for switching endpoints

Only use a public submission URL you control. Never supply a secret or a private dashboard link. The URL becomes visible in the website source.

```sh
npm run set-api -- https://script.google.com/macros/s/DEPLOYMENT_ID/exec
npm test
git diff -- index.html
git add index.html
git commit -m "Use my own pledge API"
git push origin main
```

For Cloudflare, first implement the message stage in the legacy Worker, then substitute its URL ending in /pledge. To roll back, use the same command with the previous endpoint from Git history, then commit and push. Local development always posts to the local server.

## Data and limits

The Google version stores one private Script Property per pledge, keyed by pledge ID. Only project editors should have access. The public handler never returns the stored donor details. Check amountMail, detailsMail and messageMail for send status. A sent status records a successful MailApp call. Use your inbox to verify receipt.

Each deployment has its own records. Keep API endpoints in place until in-progress tests finish. The Google version is intended for small tests and is subject to [service quotas](https://developers.google.com/apps-script/guides/services/quotas). Add spam protection, access controls for administrative tools, a retention policy and monitored retries before production use.

Never commit email addresses, database exports, secrets or credentials. All tracked files on main are public.
