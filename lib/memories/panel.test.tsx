import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { MemoryPanel } from "../../components/memories/MemoryPanel";
import { AppProviders } from "../../components/i18n/AppProviders";

it("starts with an accessible dialog and a polite loading state", () => {
  const html = renderToStaticMarkup(
    createElement(AppProviders, { live: false, children: createElement(MemoryPanel, {
      roomId: "demo-home",
      objectId: "bed-1",
      objectLabel: "Charpai",
      client: { getMemories: async () => ({ stories: [], questions: [] }) },
      onClose: () => undefined,
      onChanged: () => undefined,
    }) }),
  );

  expect(html).toContain('role="dialog"');
  expect(html).toContain('aria-modal="true"');
  expect(html).toContain('role="status"');
  expect(html).toContain("Loading memories…");
  expect(html).toContain('role="tablist"');
  expect(html).toContain("Stories");
  expect(html).toContain("Questions");
});
