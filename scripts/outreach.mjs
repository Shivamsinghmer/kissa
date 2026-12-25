import { execFileSync } from "node:child_process";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const range = process.argv[2];
if (range && !/^[a-f0-9]{7,40}$/i.test(range)) throw Error("Use a commit hash");
console.log(
  git("log", "--format=%h %cs %s", ...(range ? [range + "..HEAD"] : ["-10"])),
);
console.log(
  "Review TASKS.md for every change above. Draft X post → publish via team account → submit URL once → send project update → check approvals. https://www.sarvam.ai/year-end-hackathon#update",
);
