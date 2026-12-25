import { createClient } from "@supabase/supabase-js";
import { useState, useEffect } from "react";
const client = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
);
export default function Login() {
  const [email, set] = useState(""),
    [sent, send] = useState(false),
    [msg, notify] = useState(""),
    [logged, login] = useState(false),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    const { data } = client.auth.onAuthStateChange((_, s) => login(!!s));
    return () => data.subscription.unsubscribe();
  }, []);
  return logged ? (
    <button onClick={() => client.auth.signOut()}>Sign out</button>
  ) : (
    <details>
      <summary>Host sign in</summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setBusy(true);
          const token = String(
            new FormData(e.currentTarget).get("token"),
          ).trim();
          try {
            const { error } = sent
              ? await client.auth.verifyOtp({ email, token, type: "email" })
              : await client.auth.signInWithOtp({
                  email,
                  options: { emailRedirectTo: window.location.origin },
                });
            notify(error?.message || "");
            send((!sent && !error) || (sent && !!error));
          } catch {
            notify("Could not reach Supabase. Try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <input
          required
          type="email"
          disabled={sent || busy}
          value={email}
          onChange={(e) => set(e.target.value)}
          placeholder="Email"
        />
        {sent && (
          <>
            <div role="status">
              Enter your email code or follow the sign-in link in your email.
            </div>
            <input
              required
              name="token"
              autoComplete="one-time-code"
              inputMode="numeric"
              placeholder="Email code"
            />
          </>
        )}
        <button disabled={busy}>
          {busy ? "…" : sent ? "Verify" : "Send sign-in email"}
        </button>
        {sent && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              send(false);
              notify("");
            }}
          >
            Change email
          </button>
        )}
        <div role="alert">{msg}</div>
      </form>
    </details>
  );
}
