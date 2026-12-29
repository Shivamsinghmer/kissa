import { test, expect } from "@playwright/test";
import { build } from "esbuild";

// Exercise the real conversation components, using a fake transport. Never
// request microphone access or start a billable session in CI.
test("Mithu redraws during a call, ignores stale results and stops on exit", async ({
  page,
}) => {
  const bundle = await build({
    write: false,
    bundle: true,
    external: ["/story/*"],
    jsx: "automatic",
    outdir: "out",
    define: { "process.env.NODE_ENV": '"production"' },
    stdin: {
      resolveDir: process.cwd(),
      loader: "tsx",
      contents:
        'import {createRoot} from "react-dom/client";' +
        'import {HomeCall} from "./components/studio/room/HomeCall";' +
        'const root=createRoot(document.querySelector("aside"));' +
        'root.render(<HomeCall voice={{}} language="en" roomId="test" leave={()=>root.unmount()} review={()=>document.title="review"} draw={(edit)=>{document.querySelector("output").textContent=edit?.home.right||"";return true}}/>);',
    },
    plugins: [
      {
        name: "synthetic-voice",
        setup(b) {
          b.onResolve(
            {
              filter:
                /interview\.generated\.js$|lib\/client\/kissa$|i18n\/AppProviders$|walk\/Voice$/,
            },
            (args) => ({ path: args.path, namespace: "test" }),
          );
          b.onLoad({ filter: /.*/, namespace: "test" }, () => ({
            contents: [
              'export const accessToken=async()=>"fake",InteractionType={CALL:"call"},useApp=()=>({}),Voice=()=>null;',
              "export class BrowserAudioInterface {async start(){} async output(){} interrupt(){}}",
              "export class ConversationAgent { constructor(options){this.options=options} async start(){window.call=this.options} async waitForConnect(){return true} waitForDisconnect(){return new Promise(()=>{})} async stop(){window.stopped=true} }",
            ].join("\n"),
          }));
        },
      },
    ],
  });
  await page.setViewportSize({ width: 390, height: 844 });
  const results: string[] = [];
  await page.route("**/api/rooms/test/guide", async (route) => {
    const { turns, previous } = route.request().postDataJSON();
    if (results.length === 1)
      expect(previous.levels[0].rooms).toBe("kitchen on the right");
    const rooms = turns.at(-1).answer;
    results.push(rooms);
    if (rooms === "unknown" || rooms === "kitchen on the left") {
      await route.fulfill({
        status: 502,
        json: { error: "Guide unavailable" },
      });
      return;
    }
    if (results.length === 2)
      await new Promise((resolve) => setTimeout(resolve, 950));
    await route.fulfill({
      json: {
        setting: "city",
        floors: 1,
        levels: results.length === 1 ? [] : [{ level: 1, rooms: results.length > 4 ? "bedroom on the right, open space" : rooms }],
        outside: "",
        focus: 1,
      },
    });
  });
  await page.route("**/mock-call", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<main data-kissa-room><output></output><aside></aside></main>",
    }),
  );
  await page.goto("/mock-call");
  for (const file of bundle.outputFiles) {
    if (file.path.endsWith(".js"))
      await page.addScriptTag({ content: file.text });
    else if (file.path.endsWith(".css"))
      await page.addStyleTag({ content: file.text });
  }
  const start = page.getByRole("button", { name: "Start voice interview" });
  await expect(start).toBeDisabled();
  await page.getByRole("checkbox").check();
  await start.click();
  await expect(page.getByText("Microphone on")).toBeVisible();
  const greeting = await page.evaluate(
    () =>
      (
        window as unknown as {
          call: { config: { initial_bot_message: string } };
        }
      ).call.config.initial_bot_message,
  );
  expect(greeting).toContain("AI parrot");
  await page.evaluate(() =>
    (
      window as unknown as {
        call: {
          audioInterface: { output: (bytes: Uint8Array) => Promise<void> };
        };
      }
    ).call.audioInterface.output(new Uint8Array(32000)),
  );
  await expect(page.locator("svg[data-mood]")).toHaveAttribute(
    "data-mood",
    "talking",
  );
  await expect(page.locator("svg[data-mood]")).toHaveAttribute(
    "data-mood",
    "listening",
  );
  const send = (role: string, content: string) =>
    page.evaluate(
      ({ role, content }) =>
        (
          window as unknown as {
            call: { transcriptCallback: (msg: unknown) => Promise<void> };
          }
        ).call.transcriptCallback({ role, content }),
      { role, content },
    );
  await send("bot", "Which room was on the right?");
  expect(results).toEqual([]);
  await send("user", "I remember our village home had a kitchen on the right.");
  await expect(page.locator("output")).toHaveText("kitchen");
  await expect(page.getByText(/rough sketch on this device/)).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Your home so far" }),
  ).not.toContainText("I remember");
  await send("user", "hall on the right");
  await expect.poll(() => results.length).toBe(2);
  await send("user", "bedroom on the right");
  await expect(page.locator("output")).toHaveText("bedroom");
  await page.waitForTimeout(1050);
  await expect(page.locator("output")).toHaveText("bedroom");
  await send("user", "unknown");
  await expect(page.getByText(/earlier sketch is still visible/)).toBeVisible();
  await expect(page.locator("output")).toHaveText("bedroom");
  await send("bot", "What else was on the ground floor?");
  await send("user", "an open space");
  const summary = page.getByRole("region", { name: "Your home so far" });
  await expect(summary).toContainText("open space");
  await send("user", "As we go light to it, there is a kitchen and a bathroom.");
  await expect(summary).toContainText("kitchen");
  await expect(summary).toContainText("bathroom");
  await page.getByRole("button", { name: "Stop and review" }).click();
  expect(await page.evaluate(() => "stopped" in window)).toBe(true);
  await send("user", "late message");
  await expect(
    page.getByRole("region", { name: "Your home so far" }),
  ).toContainText("bedroom on the right");
  await expect(page.getByText("Which room was on the right?")).toHaveCount(0);
  await page.getByRole("button", { name: "Edit summary" }).click();
  await expect(page.getByRole("textbox")).toHaveCount(2);
  await expect(page.getByLabel("Ground floor")).toHaveValue(/open space.*kitchen.*bathroom/);
  await page.getByLabel("Ground floor").fill("kitchen on the right");
  await page.getByRole("button", { name: "Update preview" }).click();
  await expect(page.locator("output")).toHaveText("kitchen");
  await page.getByRole("button", { name: "Review this home" }).click();
  await expect(page).toHaveTitle("review");
  expect(results).toHaveLength(6);
});
