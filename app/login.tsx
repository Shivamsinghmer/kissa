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
    [logged, login] = useState(false);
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
          const token = String(new FormData(e.currentTarget).get("token"));
          const { error } = sent
            ? await client.auth.verifyOtp({ email, token, type: "email" })
            : await client.auth.signInWithOtp({ email });
          notify(error?.message || "");
          send((!sent && !error) || (sent && !!error));
        }}
      >
        <input
          required
          type="email"
          disabled={sent}
          value={email}
          onChange={(e) => set(e.target.value)}
          placeholder="Email"
        />
        {sent && <input required name="token" placeholder="Email code" />}
        <button>{sent ? "Verify" : "Send code"}</button>
        {msg}
      </form>
    </details>
  );
}
