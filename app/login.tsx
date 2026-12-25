import { useState } from "react";
import { useApp } from "../components/i18n/AppProviders";
export default function Login() {
  const { api, user } = useApp();
  const [email, set] = useState(""),
    [sent, send] = useState(false),
    [msg, notify] = useState(""),
    [busy, setBusy] = useState(false);
  return user ? (
    <button onClick={() => api.client.signOut()}>Sign out</button>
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
            if (sent) await api.client.verifyCode(email, token);
            else {
              await api.client.requestSignIn(email);
              send(true);
            }
            notify("");
          } catch {
            notify(
              sent
                ? "Check the code or request another."
                : "Could not reach Supabase. Try again.",
            );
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
