import { z } from "zod";
export const roomType = z.enum(["kitchen", "bedroom", "living", "none"]);
export type Room = z.infer<typeof roomType>;
const upperSchema = z
  .object({ left: roomType, right: roomType, back: roomType })
  .strict();
export const firstFloor: z.infer<typeof upperSchema> = {
  left: "none",
  right: "living",
  back: "bedroom",
};
export const rise = 3.32;
export const foot = { x: 8.42, z: 3.8 },
  landing = { x: 3.03, z: 3.8 };
export const homeSchema = z.object({
  upper: upperSchema.optional(),
  setting: z.enum(["village", "city"]),
  finish: z.enum(["ochre", "blue", "rose"]),
  left: roomType,
  right: roomType,
  back: roomType,
});
export type Home = z.infer<typeof homeSchema>;
