# Test a booking from start to finish

Open the project root in PowerShell and run `npm run dev` if it is not running. Open [CINESTHETIC](http://127.0.0.1:5173) and check [API health](http://127.0.0.1:5173/api/health). Leave the server running.

Use the existing [backend/.env](backend/.env) file. Change only the named values. Keep the rest of the file intact and never share secrets in screenshots, chat, Git or frontend variables. For local development, the app reloads these settings when saved. Close and reopen the sign-in panel after editing the file. Other launch modes require a restart.

## 1. Generate Razorpay test credentials

1. Sign in or create an account at the [Razorpay Dashboard](https://dashboard.razorpay.com/).
2. Select **Test Mode**. Check the mode before creating keys. Razorpay permits test key generation without a website.
3. Open **Account & Settings**. Under **Website and app settings**, select **API Keys** and then **Generate Key**. Complete any verification requested by Razorpay.
4. Save the Key ID beginning with `rzp_test_` and the Key Secret immediately in a password manager. If you lost the secret, first check which integrations already use that key. Regenerating can affect them. See [Razorpay API keys](https://razorpay.com/docs/payments/dashboard/account-settings/api-keys/).
5. Fill the two existing lines below. Keep `RAZORPAY_WEBHOOK_SECRET` blank for the first localhost checkout. It is a separate secret.

```dotenv
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
```

6. Check [Payment Capture Settings](https://razorpay.com/docs/payments/payments/capture-settings/) in the dashboard and choose automatic capture for test payments. The server verifies the signature, payment ID, expected order, INR amount and captured status before issuing a pass.

## 2. Configure email OTP

Email and password registration and sign-in require a code sent by email. Existing verified sessions can refresh. The administrator signs in with a password. Codes expire after five minutes and allow five guesses. You can request another code after one minute.

1. Choose a dedicated sender mailbox with authenticated SMTP access. If using Gmail, enable 2-Step Verification, then create an [app password](https://support.google.com/accounts/answer/185833) for CINESTHETIC. If that option is unavailable, use an SMTP provider that permits password authentication.
2. For Gmail, fill in the following existing entries. Put the sending email address in both user and from, and the app password without display spaces in pass. For another provider, use its SMTP host, credentials and approved sender. Port 465 uses TLS from the start and 587 requires STARTTLS.

```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```

3. Open **Sign In → Sign Up**. Use an inbox you can read and a new password of at least eight characters. The name, phone and email examples are placeholders. The account is created after successful verification. If the email does not arrive, check spam, the SMTP credentials and the provider's sending restrictions.

## 3. Enable Google sign-in

This step is optional for password-based checkout. Google sign-in works without email OTP.

1. In [Google Cloud Console](https://console.cloud.google.com/), create or select a project. Open **Google Auth Platform**. Configure branding and audience, including your test account if prompted.
2. In **Clients**, create an OAuth client with application type **Web application**. Under **Authorized JavaScript origins**, add `http://localhost`, `http://localhost:5173` and `http://127.0.0.1:5173` for the addresses you use. Use the exact protocol, hostname and port. See [Google's setup instructions](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).
3. Copy the client ID ending in `.apps.googleusercontent.com` to `GOOGLE_CLIENT_ID=` in `backend/.env`. No Google client secret is needed for this button.
4. Reopen **Sign In → User → Continue with Google**. Select a Google account to sign in directly. The server [validates the Google ID token](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) and requires a verified email. Administrator accounts cannot use Google. An existing verified password account can be linked automatically only for Gmail or Google Workspace addresses.
5. Check [public sign-in configuration](http://127.0.0.1:5173/api/auth/config) if the button stays disabled. Email readiness checks that settings exist. Successful delivery still depends on valid credentials.

## 4. Create a show and test payment

1. In a separate browser profile or private window, select **Sign In → Admin**. The default local admin is `admin@cinestore.in` with password `admin123`. Keep this development account local. Change the password before sharing access.
2. Under **Venues & Halls**, add your venue and a hall. Optionally enter actual refreshments, one per line using `Item name | Whole rupee price`. Leave it blank if the venue has no menu. Confirm seats under **Seat Matrix**.
3. In **Shows**, choose a catalogue film such as Ramayana, the hall, a future start time, price and format. Enter a duration if the film or event has no published runtime. Choose **Schedule Show**. To publish your own event first, use **Events & Movies** and provide an image URL.
4. Refresh the customer window. Sign in with Google or email, find the title and select **Book tickets**. Choose the date, show, available seats and checkout. The hold lasts up to five minutes. Click **Test payment**.
5. In [Razorpay Test Mode](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) choose **Netbanking**, select any bank, then choose **Success** on the simulated bank page. UPI QR payments need Live Mode. Never scan a test QR or enter a real UPI PIN. Alternatively, choose **Cards** and enter Visa test number `4100 2800 0000 1007`, any future expiry and any three-digit CVV. Choose **Success** on the simulated bank page. Use only [Razorpay test cards](https://razorpay.com/docs/payments/payments/test-card-details/).
6. Check the confirmed QR pass and **My Tickets**, then compare the payment amount and captured status in the Razorpay test dashboard. For a separate failure test choose **Failure** and confirm no pass is issued. For a pending payment check its status under **My Tickets** before making another payment.
7. To test cancellation, cancel a confirmed booking from **My Tickets** and check the refund in the test dashboard. For asynchronous notifications, see [webhook setup](README.md#razorpay-test-checkout). A remote webhook requires a publicly reachable HTTPS endpoint.

The [film and artist catalogue](CATALOGUE.md) is a dated snapshot. Published dates and external links are for discovery. Only shows created in this app have reservable seats. Test transactions move no money and test passes cannot be used at a venue.
