"use client";
import { useState } from "react";
import { routeCall } from "../../../lib/client/kissa";
import { practiceMemories } from "../../../lib/memories/practice";
import type { FamilyTarget } from "../../../lib/placement/family";
import type { Story } from "../../../lib/memoryTools";
import { useApp } from "../../i18n/AppProviders";
import { MemoryTools } from "../MemoryTools";
import s from "./room.module.css";

export function FamilySearch({
  roomId,
  local,
  targets,
  visit,
}: {
  roomId: string;
  local: boolean;
  targets: FamilyTarget[];
  visit: (id: string) => void;
}) {
  const { api, lang } = useApp();
  const hi = lang === "hi";
  const [stories, show] = useState<Story[]>();
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  async function load() {
    wait(true);
    fail(false);
    try {
      if (local) {
        const all = await Promise.all(
          targets.map(({ id }) =>
            practiceMemories(roomId, id, api.client).getMemories(roomId, id),
          ),
        );
        show(
          all
            .flatMap((m) => m.stories)
            .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
            .slice(-12)
            .map((story) => ({
              objectId: story.objectId,
              original: story.text.slice(0, 500),
            })),
        );
      } else {
        const recent = await routeCall<Story[]>(
          "/api/rooms/" + encodeURIComponent(roomId) + "/memories/recent",
        );
        show(
          recent.filter((story) =>
            targets.some((target) => target.id === story.objectId),
          ),
        );
      }
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <div className={s.find}>
      <button
        type="button"
        disabled={busy}
        aria-expanded={!!stories}
        onClick={() => (stories ? show(undefined) : load())}
      >
        {busy
          ? "…"
          : stories
            ? hi
              ? "खोज बंद करें"
              : "Close search"
            : hi
              ? "घर में कहानियाँ खोजें"
              : "Search this home"}
      </button>
      {error && (
        <small role="alert">
          {hi ? "फिर कोशिश करें।" : "Couldn’t load stories. Please retry."}
        </small>
      )}
      {stories &&
        (stories.length ? (
          <MemoryTools
            family
            practice={local}
            only={["search"]}
            defaultTool="search"
            stories={stories}
            lang={lang}
            onFind={(id) => {
              show(undefined);
              visit(id);
            }}
            draft=""
            onDraft={() => {}}
          />
        ) : (
          <small>
            {hi
              ? "पहली कहानी जोड़ें।"
              : "Save a story on an object to find it here."}
          </small>
        ))}
    </div>
  );
}
