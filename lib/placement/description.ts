import { z } from "zod";

// Home descriptions have their own budget. Captions and short studio commands
// keep their existing limits.
export const descriptionLimit = 8000;
export const positionsSchema = z
  .array(
    z
      .strictObject({
        asset: z.enum([
          "neem",
          "charpai",
          "radio",
          "matka",
          "tulsi",
          "pump",
          "trunk",
          "chair",
          "lantern",
          "tea",
        ]),
        x: z.enum(["left", "middle", "right"]).optional(),
        z: z.enum(["back", "middle", "front"]).optional(),
        index: z.union([z.literal(1), z.literal(2)]).optional(),
      })
      .refine(
        (p) => !!(p.x || p.z) && (p.index !== 2 || p.asset === "charpai"),
      ),
  )
  .max(11);
export type Position = z.infer<typeof positionsSchema>[number];
