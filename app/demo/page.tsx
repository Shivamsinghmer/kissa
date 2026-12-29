import { redirect } from "next/navigation";
import Studio from "../studio";

export const dynamic = "force-dynamic";

export default function Page() {
  if (process.env.KISSA_FIXTURE_MODE !== "1") redirect("/login");
  return <Studio live={false} auth={false} />;
}
