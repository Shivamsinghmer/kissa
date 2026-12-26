// One-time owner setup. Never import this module into the app.
import { readFileSync } from "node:fs";

const smtpHost = "smtp.resend.com";
const template = new URL("../supabase/templates/sign-in.html", import.meta.url);

// Validate the bare sender before writing credentials to shared Auth settings.
function validSender(address) {
  if (typeof address !== "string" || address.length > 254) return false;
  const [local, domain, extra] = address.split("@");
  if (extra !== undefined || !domain || local.length > 64 ||
      !/^[a-zA-Z0-9_+-]+(?:\.[a-zA-Z0-9_+-]+)*$/.test(local)) return false;
  if (/^(?:resend\.dev|example\.(com|org|net))$/i.test(domain)) return false;
  return /\.(?:[a-z]{2,}|xn--[a-z0-9-]+)$/i.test(domain) && domain.split(".").every(label =>
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label));
}

export async function setupResend(env, args, request = fetch) {
  if (args.some(arg => !["--apply", "--templates"].includes(arg))) {
    throw Error("Supported options are --apply and --templates.");
  }
  const ref = /^https:\/\/([a-z0-9]{20})\.supabase\.co\/?$/.exec(
    env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  )?.[1];
  if (!ref) throw Error("Check NEXT_PUBLIC_SUPABASE_URL. Use the hosted project URL.");
  const key = env.RESEND_API_KEY;
  const from = env.RESEND_FROM_EMAIL;
  if (!/^re_[a-zA-Z0-9_-]+$/.test(key ?? "")) throw Error("Set RESEND_API_KEY.");
  if (!validSender(from)) {
    throw Error("Set RESEND_FROM_EMAIL to a bare address on your verified domain.");
  }

  const patch = {
    smtp_host: smtpHost,
    smtp_port: "465",
    smtp_user: "resend",
    smtp_pass: key,
    smtp_admin_email: from,
    smtp_sender_name: "Kissa",
  };
  if (args.includes("--templates")) {
    const html = readFileSync(template, "utf8");
    for (const kind of ["confirmation", "magic_link"]) {
      patch[`mailer_templates_${kind}_content`] = html;
      patch[`mailer_subjects_${kind}`] = "Your Kissa sign-in link and code";
    }
  }
  if (!args.includes("--apply")) {
    return `Local check passed for ${ref}. No changes made. Use --apply to configure SMTP.`;
  }
  const token = env.SUPABASE_ACCESS_TOKEN;
  if (!/^sbp_[a-zA-Z0-9_-]+$/.test(token ?? "")) {
    throw Error("Set SUPABASE_ACCESS_TOKEN to a temporary personal access token.");
  }
  const url = `https://api.supabase.com/v1/projects/${ref}/config/auth`;
  async function config(method) {
    let response;
    try {
      response = await request(url, {
        method,
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        redirect: "error",
        signal: AbortSignal.timeout(15000),
        body: method === "PATCH" ? JSON.stringify(patch) : undefined,
      });
    } catch {
      throw Error(`Supabase ${method} connection failed. Check SMTP settings before retrying.`);
    }
    // Provider error bodies and auth configuration can contain secrets.
    if (!response.ok) throw Error(`Supabase ${method} failed (HTTP ${response.status}).`);
    if (method === "GET") {
      const data = await response.json().catch(() => null);
      if (!data || !Object.hasOwn(data, "smtp_host")) throw Error("Cannot read SMTP settings.");
      return data;
    }
  }

  const before = await config("GET");
  if (before.smtp_host && before.smtp_host !== smtpHost) {
    throw Error("Another SMTP provider is configured. Review it in Supabase first.");
  }
  if (before.hook_send_email_enabled) throw Error("An active Send Email hook overrides SMTP.");
  // Match the dashboard's custom SMTP default only on the initial switch.
  if (!before.smtp_host && before.rate_limit_email_sent === 2) patch.rate_limit_email_sent = 30;
  await config("PATCH");
  const saved = await config("GET");
  for (const [field, expected] of Object.entries(patch)) {
    if (field !== "smtp_pass" && String(saved[field]) !== String(expected)) {
      throw Error(`Supabase received the update but did not confirm ${field}. Check the dashboard.`);
    }
  }
  return "Resend SMTP settings saved. Test delivery through /login. No email sent by setup.";
}

if (import.meta.main) {
  setupResend(process.env, process.argv.slice(2)).then(console.log).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
