import { z } from "zod";
import { homeSchema } from "./homeSchema";
import { schema } from "../scene";

const choice = z.strictObject({ home: homeSchema.strict(), assets: schema });
const key = "kissa:house-preview:v1";
// Only catalogue names and the house plan can cross the studio boundary.
export function carryPlan(plan: z.infer<typeof choice>) {
  sessionStorage.setItem(key, JSON.stringify(choice.parse(plan)));
}
export function studioPlan() {
  try {
    return choice.parse(JSON.parse(sessionStorage.getItem(key) ?? "null"));
  } catch {
    return null;
  }
}
export function forgetPlan() {
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* Tab storage disabled. */
  }
}
