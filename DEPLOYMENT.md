# Put CINESTHETIC online before configuring payments

Deploy a public **preview** first. Visitors can browse films and events. A successful deployment gives you a customer-facing Vercel HTTPS URL. Real checkout is unavailable. The current backend accepts Razorpay test keys only.

| Service | Purpose | Project folder |
| --- | --- | --- |
| GitHub | Store the merged code in one private repository | Project root |
| MongoDB Atlas | Persist users, shows, bookings and catalogue | Separate cloud database |
| Render | Host the Express API | `backend` |
| Vercel | Host the React and Vite site | `frontend` |

Allow time for the first build and database setup. Leave Razorpay keys unset throughout this guide.

## Existing GitHub setup

The merged project is already connected to [code-with-soham/cinesthetic](https://github.com/code-with-soham/cinesthetic) as `soham`. The group repository is retained as `origin`. On this computer, `main` tracks `soham/main`. For updates, review the changes and push explicitly to your own remote.

```powershell
git status --short
git add -A
git diff --cached --stat
git commit -m "Describe the update"
git push soham main
```

Vercel builds without `VITE_API_BASE_URL` show a read-only preview using the public catalogue. Set the variable to the Render origin and redeploy to use the full API. Keep the repository files outside the frontend root available to the preview build. The preview has no account or payment endpoints.

## 1. Optional instructions for a new GitHub repository

Open [GitHub New Repository](https://github.com/new). Choose your own account, name the repository `cinesthetic` and choose **Private**. Leave README, licence and .gitignore unchecked. Confirm you have permission to copy the group code and use the catalogue artwork for your intended audience.

The merged folder already has a Git history and an `origin` pointing to `koushikhashcode/Real-Time-Event-Ticket-Booking-System`. Keep that remote intact. The commands below use a new remote called `soham`. They push the current branch including its history. Review the history for credentials and private material before uploading.

Open Windows PowerShell, then run these commands in order.

```powershell
Set-Location -LiteralPath 'D:\Group Project( Ticket booking App)\Real-Time-Event-Ticket-Booking-System'
git branch --show-current
git remote -v
git status --short
git check-ignore backend/.env
git add -A
git diff --cached --stat
git ls-files | Select-String '(^|/)\.env($|\.)|\.local-db/|\.pem$|\.key$'
```

The branch should be `main`. The last command should show only the three `.env.example` templates. Stop if you see a real .env, key or database file. Check files for hardcoded secrets, including the templates. The new artwork under `frontend/public/catalog` must be included.

Replace `YOUR_GITHUB_USERNAME` with the repository owner shown on GitHub. Run these lines only after reviewing the staged changes.

```powershell
git commit -m "Prepare CINESTHETIC for web preview"
git remote add soham https://github.com/YOUR_GITHUB_USERNAME/cinesthetic.git
git push -u soham main
```

Sign in to GitHub if prompted. Refresh the repository page and confirm the top level contains `backend` and `frontend`. For later changes, commit them and run `git push soham main`. If the remote already exists, check `git remote -v` instead of adding it again. See [GitHub's import guide](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github).

## 2. Create a fresh MongoDB Atlas database

1. Open [MongoDB Atlas](https://cloud.mongodb.com/). Create a project and cluster. A free cluster is suitable for a small preview if available. Choose a region close to your Render backend.
2. In **Database Access**, create a database user with a unique password and read/write access to a new database named `cinesthetic_preview`. Save the password in a password manager.
3. Under **Connect → Drivers → Node.js**, copy the connection string. Substitute the database username and password. URL-encode special characters in credentials. Add the database name after the host and preserve the supplied query options. The shape is shown below.

```text
mongodb+srv://DB_USER:ENCODED_PASSWORD@CLUSTER_HOST/cinesthetic_preview?retryWrites=true&w=majority
```

4. Keep Atlas open. In step 3 you will add Render's outbound IP ranges to **Network Access → IP Access List**. Adding only the address of your laptop will leave Render blocked. Avoid opening access to every internet address.

Atlas requires both a database user and a network access entry. See [Atlas connection instructions](https://www.mongodb.com/docs/atlas/driver-connection/). The local MongoDB data in `backend/.local-db` stays on your PC.

## 3. Deploy the backend on Render

Open [Render](https://dashboard.render.com/) and select **New → Web Service**. Connect your GitHub account, give Render access to the new repository and select it. Choose the following [Web Service settings](https://render.com/docs/web-services).

| Setting | Value |
| --- | --- |
| Name | `cinesthetic-api` or an available variant |
| Branch | `main` |
| Root Directory | `backend` |
| Runtime | Node |
| Build Command | `npm ci --omit=dev` |
| Start Command, first launch | Copy the single line below |
| Health Check Path | `/api/health` |
| Instance | Free for a small preview if available |

**First launch only.** The normal server skips auto-seeding in production. This command uses the repository's existing functions to create your admin and import 48 listings into an empty database before starting Express. It checks for admin credentials first. Copy the entire line into Render's **Start Command** box. It uses Linux shell quoting.

```sh
node --input-type=module -e 'import {connectDatabase,disconnectDatabase} from "./src/config/database.js"; import {ensureAdmin} from "./src/modules/auth/auth.service.js"; import {seedDatabaseIfEmpty} from "./src/seed/seedData.js"; if(!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length<16) throw Error("Set a private admin email and a strong password of at least 16 characters"); await connectDatabase(); try {await ensureAdmin(); await seedDatabaseIfEmpty()} finally {await disconnectDatabase()}; process.exit(0)' && npm start
```

Under **Environment**, enter each key and value separately. Replace every example description with an actual private value. Keep secrets out of GitHub and Vercel.

| Render variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `22.x` |
| `HOST` | `0.0.0.0` |
| `MONGO_URI` | Atlas connection string from step 2 |
| `JWT_SECRET` | A fresh random secret generated below |
| `ADMIN_EMAIL` | Your private administrator email, separate from your customer email |
| `ADMIN_PASSWORD` | Fresh unique password of at least 16 characters |
| `AUTO_SEED` | `false` |
| `USE_LOCAL_DB` | `false` |
| `USE_IN_MEMORY_DB` | `false` |

Generate a new JWT secret locally in PowerShell. Paste its output only in Render.

```powershell
node -p "require('node:crypto').randomBytes(48).toString('hex')"
```

Render supplies `PORT`. Leave Redis, TMDB and Razorpay settings unset for the first deployment. The existing API has a fallback cache. Use a single service instance for this preview.

1. Click **Create Web Service** or **Deploy Web Service**. On its details page, open **Connect → Outbound**. Copy all [Render outbound IP ranges](https://render.com/docs/outbound-ip-addresses) to the Atlas IP access list. If the first connection timed out, choose **Manual Deploy → Deploy latest commit** after Atlas applies the entries.
2. Open the service URL followed by `/api/health`. Check for `"status":"ok"` and `"dbConnected":true`. Open `/api/getEvents?limit=150` and confirm the response contains Ramayana. A 404 on the bare API domain can be normal.
3. **After confirming the listings**, change Render's Start Command to `npm start`. Save it and verify the new deployment. Only then remove both `ADMIN_EMAIL` and `ADMIN_PASSWORD` from Render and redeploy. The hashed password remains in Atlas. Keep the credentials securely. Changing the environment password later does not reset an existing admin.
4. Copy the actual Render base URL, such as `https://cinesthetic-api.onrender.com`. The example is illustrative. Omit the trailing slash and `/api`.

## 4. Deploy the frontend on Vercel

Open [Vercel New Project](https://vercel.com/new). Import the same GitHub repository. For a personal, non-commercial preview check [Hobby plan eligibility](https://vercel.com/docs/limits/fair-use-guidelines). Use a commercial plan for a business launch.

| Setting | Value |
| --- | --- |
| Project name | `cinesthetic` or an available name |
| Framework Preset | Vite |
| Root Directory | `frontend` |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Environment variable | `VITE_API_BASE_URL` |
| Variable value | Your actual Render URL, including `https://`, without `/api` |

Click **Deploy**. Open **Domains** and copy the stable production address ending in `.vercel.app`. Avoid the branch-specific preview URL. The first page load may show a network error until step 5. All `VITE_` values are visible to visitors. See [Vercel monorepo settings](https://vercel.com/docs/monorepos) and [environment variables](https://vercel.com/docs/environment-variables).

## 5. Connect the two domains

Return to **Render → your service → Environment**. Set `FRONTEND_URL` to the exact Vercel production origin, for example `https://cinesthetic.vercel.app`. Include the protocol and omit any path. If you later use more than one trusted domain, put the additional origins in `ALLOWED_ORIGINS`, separated by commas. Save and redeploy Render.

Open Vercel in an incognito window. Check these items.

- Ramayana, Jailer 2 and their artwork load. The concerts and comedy tabs display the Indian listings.
- The admin can sign in using the private credentials from step 3. The local development password will not work on a correctly initialized fresh preview.
- The site opens on another device with no GitHub or Vercel login. If necessary, check the production domain's deployment protection.
- No local test shows are copied automatically. Create a venue, a hall and a future show in Admin Studio only if you want to demonstrate seat selection. Keep real ticket sales closed.
- User sign-up remains unavailable until email delivery works. Payment remains unavailable until test keys are set.

## 6. Enable customer OTP and Google when ready

[Render Free](https://render.com/docs/free) sleeps after 15 minutes without incoming traffic and blocks outgoing ports 25, 465 and 587. The Gmail app-password instructions for local development therefore will not work on this tier.

For Render Free, choose one HTTPS mail provider. In the backend service's Environment tab, set `OTP_FROM` to the verified sender's plain email address, then set either `RESEND_API_KEY` ([Resend](https://resend.com/docs/api-reference/emails/send-email)) or `BREVO_API_KEY` ([Brevo](https://developers.brevo.com/reference/sendtransacemail)). Leave the other key blank. Use the same settings in the ignored backend/.env for local testing. Never put these secrets in the frontend. The HTTPS provider takes priority over SMTP. A partial HTTPS configuration disables sending.

For Google sign-in, set `GOOGLE_CLIENT_ID` on the backend and add `https://cinesthetic.vercel.app` as a JavaScript origin on that Google web client. Google sign-in works independently of the email provider. The fixed admin signs in by password.

The public `/api/auth/config` response indicates whether email settings are present and supplies the public Google client ID. The `/api/health` field `razorpayTestConfigured` indicates that a test key ID and secret are present. These flags do not test delivery or authenticate the keys. Verify an actual signup and a test checkout before opening bookings.

For an SMTP provider that supports STARTTLS on port 2525, enter the following values on Render and check a real code arrives. [Mailgun](https://documentation.mailgun.com/docs/mailgun/user-manual/sending-messages/send-smtp) documents this option. Check provider region, sender verification and sandbox recipient restrictions. Another option is a paid Render instance that supports your SMTP provider's port.

| Render variable | Value |
| --- | --- |
| `SMTP_HOST` | SMTP hostname supplied by your mail provider |
| `SMTP_PORT` | `2525` when supported |
| `SMTP_USER` | SMTP login |
| `SMTP_PASS` | SMTP password |
| `SMTP_FROM` | Approved sender email |
| `GOOGLE_CLIENT_ID` | Optional Google web client ID |

Add the exact Vercel origin to [Google's authorized JavaScript origins](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid). Save and redeploy Render. Check `/api/auth/config` and then verify an actual customer sign-up and login. A readiness flag only confirms the settings exist. Check that Google opens the account directly and password sign-in still prompts for a code.

## 7. Return to Razorpay

The website field in the KYC screen is for the public customer website. Use the stable HTTPS **Vercel production domain** after it represents your actual business and is reachable publicly. A private GitHub link, an API endpoint and localhost are unsuitable. Razorpay decides whether to approve the site.

For a project demonstration, [Razorpay documents test keys without a website](https://razorpay.com/docs/payments/dashboard/account-settings/api-keys/). Try the dashboard's Test Mode if it is available to your account. Keep this separate from business activation.

Before requesting live payment approval, verify rights to display the artwork and sell tickets. Provide accurate business details, pricing, support contacts, cancellation and refund terms, privacy information and ticket delivery details. Review [Razorpay's terms](https://razorpay.com/terms/). The app currently issues test passes only. Do not submit a test catalogue as an operating ticket business.

When ready for simulated payments, use [SETUP.md](SETUP.md) and put the Razorpay **test** credentials on Render. For webhook testing use your Render base URL plus `/api/payments/webhook`. Real money requires additional application changes and gateway activation.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Render fails to connect | Verify the Atlas database name, user, password encoding and all outbound IP entries. Check that the cluster is running. |
| Render builds the wrong app | Set the service root to `backend`, not the whole repository. |
| Empty catalogue | Verify that you used a new database and the first-launch command. It leaves existing events untouched. |
| Vercel shows network or CORS errors | Check `FRONTEND_URL` on Render and `VITE_API_BASE_URL` on Vercel. Redeploy the service whose settings changed. |
| Browser requests `/api/api/...` | Remove `/api` from the Vercel environment variable and redeploy Vercel. |
| Slow first visit | Wake the free API by loading `/api/health`, then refresh the website. |
| Password works locally only | The local database is separate from Atlas. Use the administrator credentials you set during the cloud bootstrap. |
