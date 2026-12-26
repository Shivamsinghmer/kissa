import { Join } from "../../../components/ui/Entry";
export const metadata = {
  title: "Join a place · Kissa",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return <Join token={(await params).token} />;
}
