import { describe, expect, it, vi } from "vitest";
import { setupResend } from "../scripts/setup-resend.mjs";

const env = {
  NEXT_PUBLIC_SUPABASE_URL: "https://abcdefghijklmnopqrst.supabase.co",
  RESEND_FROM_EMAIL: "login@kissa.test",
  RESEND_API_KEY: "re_test_only",
  SUPABASE_ACCESS_TOKEN: "sbp_test_only",
};

function project(initial = {}, persist = true) {
  const state = { smtp_host: null, rate_limit_email_sent: 2, ...initial };
  const request = vi.fn(async (_url, options) => {
    if (persist && options.method === "PATCH") {
      Object.assign(state, JSON.parse(options.body), { smtp_pass: "redacted" });
    }
    return Response.json(state);
  });
  return request;
}

describe("Kissa Resend setup", () => {
  it("checks locally without credentials for the management API", async () => {
    const request = project();
    await expect(setupResend({
      ...env, SUPABASE_ACCESS_TOKEN: "", RESEND_FROM_EMAIL: "login.team+auth@sign-in.kissa.test",
    }, [], request))
      .resolves.toContain("No changes made");
    expect(request).not.toHaveBeenCalled();
  });

  it.each([
    { RESEND_API_KEY: "" },
    { RESEND_FROM_EMAIL: "onboarding@resend.dev" },
    { RESEND_FROM_EMAIL: "Kissa <login@kissa.test>" },
    { RESEND_FROM_EMAIL: "one..two@kissa.test" },
    { RESEND_FROM_EMAIL: "login@-invalid.test" },
    { RESEND_FROM_EMAIL: "login@invalid-.test" },
    { RESEND_FROM_EMAIL: "login@" + "a".repeat(64) + ".test" },
    { RESEND_FROM_EMAIL: "a".repeat(65) + "@kissa.test" },
    { SUPABASE_ACCESS_TOKEN: "sb_publishable_sample" },
    { NEXT_PUBLIC_SUPABASE_URL: env.NEXT_PUBLIC_SUPABASE_URL + ".example.net" },
  ])("rejects invalid setup before any request", async change => {
    const request = project();
    await expect(setupResend({ ...env, ...change }, ["--apply"], request)).rejects.toThrow();
    expect(request).not.toHaveBeenCalled();
  });

  it("checks the target, patches only SMTP and the built-in cap, then verifies", async () => {
    const request = project();
    const result = await setupResend(env, ["--apply"], request);
    expect(result).not.toContain(env.RESEND_API_KEY);
    expect(request.mock.calls.map(([,o]) => o.method)).toEqual(["GET", "PATCH", "GET"]);
    for (const [url, options] of request.mock.calls) {
      expect(url).toBe("https://api.supabase.com/v1/projects/abcdefghijklmnopqrst/config/auth");
      expect(options.redirect).toBe("error");
      expect(options.headers.Authorization).toBe("Bearer " + env.SUPABASE_ACCESS_TOKEN);
    }
    expect(JSON.parse(request.mock.calls[1][1].body)).toEqual({
      smtp_host: "smtp.resend.com", smtp_user: "resend", smtp_port: "465",
      smtp_pass: env.RESEND_API_KEY, smtp_admin_email: env.RESEND_FROM_EMAIL,
      smtp_sender_name: "Kissa", rate_limit_email_sent: 30,
    });
  });

  it("preserves custom limits and enables both OTP and link templates on request", async () => {
    const request = project({ rate_limit_email_sent: 10 });
    await setupResend(env, ["--apply", "--templates"], request);
    const body = JSON.parse(request.mock.calls[1][1].body);
    expect(body.rate_limit_email_sent).toBeUndefined();
    for (const kind of ["magic_link", "confirmation"]) {
      const html = body[`mailer_templates_${kind}_content`];
      expect(html).toContain('href="{{ .ConfirmationURL }}"');
      expect(html).toContain("{{ .Token }}");
    }
  });

  it.each([{ smtp_host: "other.test" }, { hook_send_email_enabled: true }])(
    "leaves an existing email integration untouched", async state => {
      const request = project(state);
      await expect(setupResend(env, ["--apply"], request)).rejects.toThrow();
      expect(request).toHaveBeenCalledTimes(1);
    },
  );

  it("rejects unconfirmed updates and omits provider error content", async () => {
    await expect(setupResend(env, ["--apply"], project({}, false))).rejects.toThrow(/did not confirm/);
    const request = async () => new Response(env.RESEND_API_KEY, { status: 403 });
    await expect(setupResend(env, ["--apply"], request)).rejects.toThrow(/^Supabase GET failed \(HTTP 403\)\.$/);
  });
});
