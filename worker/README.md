# Worker and D1 deployment

This is the portable version of the original hosted pledge API. It serves the two POST routes. GitHub Pages serves the frontend. The SQL file creates a fresh database without any donor data.

Use Node 24 and run these commands inside this folder using your own Cloudflare account.

```sh
npx wrangler@4 login
npx wrangler@4 d1 create mitch-pledges
cp wrangler.example.jsonc wrangler.jsonc
```

If Wrangler offers to write the configuration automatically, decline and use the template. Enter the returned database ID in wrangler.jsonc. Check the allowed GitHub Pages origin in index.js.

```sh
npx wrangler@4 d1 migrations apply DB --remote
npx wrangler@4 deploy
```

Copy the resulting workers.dev origin into the URL in Notify.gs, keeping /mail. Replace the example recipient in a **private** Apps Script project. Deploy Notify.gs there as a web app executing as you, with Anyone access. This version checks a one-use server token before sending. Keep the web app URL out of Git, and supply it at the prompt below.

```sh
npx wrangler@4 secret put MAIL_URL
```

Switch the frontend API to your Worker origin followed by /pledge and use application/json for the POST. Test both messages before retiring the previous deployment. Subsequent server releases use `npx wrangler@4 deploy`. Apply pending migrations first if the schema changed. Existing submissions stay with the original deployment.

[Cloudflare migrations](https://developers.cloudflare.com/d1/reference/migrations/) · [Google deployments](https://developers.google.com/apps-script/concepts/deployments)
