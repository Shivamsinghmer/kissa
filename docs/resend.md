# Kissa sign-in email

Kissa calls Supabase Auth from [the live client](../lib/client/kissa.ts). Supabase generates the one-time code, checks the redirect and establishes the session. Resend delivers the email over SMTP. This is a project setting shared by every app using that Supabase project, including local live mode. Fixtures work offline.

## One-time setup

1. [Verify a domain in Resend](https://resend.com/domains). Use a sender such as `login@your-domain` on that domain. Disable link tracking for authentication mail so the provider leaves the sign-in URL intact.
2. Create a [Resend sending key](https://resend.com/api-keys) restricted to that domain. In the ignored `.env.local`, fill `RESEND_API_KEY` and `RESEND_FROM_EMAIL`. Enter the bare address. The sender name is Kissa.
3. Run `npm run setup:resend` with Node 24. Check the project reference against the intended Supabase project. This offline check validates input formats only. The project comes from the existing `NEXT_PUBLIC_SUPABASE_URL`.
4. For automated setup, add a short-lived [Supabase personal access token](https://supabase.com/dashboard/account/tokens) to `SUPABASE_ACCESS_TOKEN` locally. This is an owner credential. Keep all three values out of Git, Vercel, logs and public environment variables.
5. Choose one command below. Back up any custom signup or sign-in templates first if you plan to replace them.

| Command | Changes |
| --- | --- |
| `npm run setup:resend -- --apply` | Configure Resend and preserve existing templates. |
| `npm run setup:resend -- --apply --templates` | Also replace the confirmation and magic link subjects and bodies with [Kissa’s sign-in email](../supabase/templates/sign-in.html). Both include the link and code. |

The [setup script](../scripts/setup-resend.mjs) checks for another SMTP provider or active email hook before writing. On first setup, it moves the built-in two-email limit to the [custom SMTP default](https://supabase.com/docs/guides/auth/auth-smtp) of 30 per hour. It preserves other limits. Reapplying updates the Resend credentials. The script reads back the non-secret settings. It cannot validate inbox delivery or the stored password.

Remove the temporary token from `.env.local` and revoke it after setup. Supabase retains the SMTP settings. No app redeploy is needed.

## Dashboard option

To skip the management token, follow the [Resend SMTP instructions](https://resend.com/docs/send-with-supabase-smtp) in Supabase Authentication → Email → SMTP Settings. Enter the verified sender, Kissa, `smtp.resend.com`, port `465`, username `resend` and the Resend key as password. Check the email rate limit. For code entry, both [email templates](https://supabase.com/docs/guides/auth/auth-email-templates) need `{{ .Token }}`. Keep `{{ .ConfirmationURL }}` for the link.

## Verify delivery

Choose a live-mode Kissa deployment connected to the same Supabase project as the setup command. Match its project reference to `NEXT_PUBLIC_SUPABASE_URL` and confirm that deployment’s exact `/login` URL is on that project's redirect allowlist. Use [production login](https://kissa-sage.vercel.app/login) only when it connects to the project you configured.

Sign in with a consenting test account outside the Supabase team. Check the sender and delivery event in Resend. Use either the code or the link once. Confirm the dashboard or first-time onboarding opens. Test the other method with a fresh message. Never paste sign-in links or codes into reports.

If delivery fails, check the verified sending domain, key permissions and Supabase Auth logs. A 429 means a rate limit is active. Avoid repeated sends. To roll back, restore prior email settings and any saved templates in Supabase. Disabling custom SMTP restores the built-in delivery restrictions.
