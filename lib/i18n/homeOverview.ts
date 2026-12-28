type Row = { room_id: string };
type Piece = Row & { object_id: string; asset: string; x: number; z: number };
type Event = Row & {
  object_id: string;
  id: string;
  created_at: string;
  kind: "question" | "story" | "reply";
};

export function summarizeHomes(
  ids: string[],
  members: Row[],
  pieces: Piece[],
  events: Event[],
) {
  return Object.fromEntries(
    ids.map((id) => {
      const active = pieces.filter((p) => p.room_id === id);
      const recent = events
        .filter(
          (e) =>
            e.room_id === id && active.some((p) => p.object_id === e.object_id),
        )
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
      const seen = new Set<string>();
      return [
        id,
        {
          people: members.filter((m) => m.room_id === id).length,
          map: active.map(({ x, z, asset }) => ({ x, z, asset })),
          events: recent
            .filter((e) => {
              if (seen.has(e.kind)) return false;
              seen.add(e.kind);
              return true;
            })
            .map(({ kind, object_id, id }) => ({
              kind,
              object: object_id,
              id,
            })),
        },
      ] as const;
    }),
  );
}
export type Overview = ReturnType<typeof summarizeHomes>;
