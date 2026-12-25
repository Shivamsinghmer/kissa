import Studio from "./studio";
export const dynamic = "force-dynamic";
export default function Page() {
  return (
    <Studio
      live={!!process.env.SARVAM_API_KEY}
      auth={
        !!(
          process.env.NEXT_PUBLIC_SUPABASE_URL &&
          process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
        )
      }
    />
  );
}
