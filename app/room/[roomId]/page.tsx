import { redirect } from "next/navigation";
import type { Viewport } from "next";
import { PracticeRoom } from "../../../components/invites/RoomNavigation";
import RoomEditor from "../../../components/studio/room/RoomEditor";
import { FIXTURE_ROOM_ID } from "../../../lib/contracts/rooms";
export const dynamic = "force-dynamic";
// Keep the scrollable memory panel above the Android keyboard while editing.
export const viewport: Viewport = { interactiveWidget: "resizes-content" };

export default async function RoomPage({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = await params;
  const local = roomId === FIXTURE_ROOM_ID;
  if (local && process.env.KISSA_FIXTURE_MODE !== "1") redirect("/login");
  const live =
    process.env.KISSA_FIXTURE_MODE !== "1" &&
    !!(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    );
  if (!live && /^practice-[a-f0-9-]{36}$/.test(roomId))
    return <PracticeRoom key={roomId} roomId={roomId} />;
  return (
    <RoomEditor
      key={roomId}
      roomId={roomId}
      mode={
        local
          ? "local"
          : live && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(roomId)
            ? "live"
            : "denied"
      }
    />
  );
}
