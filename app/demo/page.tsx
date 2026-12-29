import Studio from "../studio";

export const dynamic = "force-dynamic";

export default function Page() {
  const fixture = process.env.KISSA_FIXTURE_MODE === "1";
  return (
    <Studio
      live={!fixture && !!process.env.SARVAM_API_KEY}
      auth={
        !fixture &&
        !!(
          process.env.NEXT_PUBLIC_SUPABASE_URL &&
          process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
        )
      }
    />
  );
}
