import { AppProviders } from "../components/i18n/AppProviders";
export const dynamic = "force-dynamic";
import localFont from "next/font/local";
import "./style.css";

const book = localFont({
  variable: "--book",
  src: [
    { path: "./fonts/fraunces.woff2", weight: "100 900", style: "normal" },
    {
      path: "./fonts/fraunces-italic.woff2",
      weight: "100 900",
      style: "italic",
    },
  ],
  adjustFontFallback: "Times New Roman",
});
const sans = localFont({
  variable: "--sans",
  src: "./fonts/dm-sans.woff2",
  weight: "100 1000",
});
export const metadata = {
  title: "Kissa · Rooms you remember. Voices you love.",
  description:
    "Rebuild a family home in 3D, then listen to the stories behind each object.",
  icons: { icon: "/kissa.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  const live =
    process.env.KISSA_FIXTURE_MODE !== "1" &&
    !!(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    );
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={book.variable + " " + sans.variable}
    >
      <body>
        <AppProviders live={live}>{children}</AppProviders>
      </body>
    </html>
  );
}
