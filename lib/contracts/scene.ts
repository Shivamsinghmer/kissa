import { z } from "zod";
import { assets } from "../scene";

// Transport shapes only. Validate membership, revision and layout against the
// current room separately. Fixtures use readable IDs, shared rooms use UUIDs.
const id = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/);
const coordinate = z.number().min(-12).max(12);
const length = z.number().positive().max(24);
const size = z.tuple([length, length, length]); // metres, X / Y / Z
const rotation = z
  .number()
  .min(-2 * Math.PI)
  .max(2 * Math.PI); // radians around Y
const transform = { id, x: coordinate, z: coordinate, rotation, size };

export const placedObjectSchema = z.strictObject({
  ...transform,
  asset: z.enum(assets),
});
const openingSchema = z
  .strictObject({
    ...transform,
    asset: z.enum(["door", "window"]),
    wallId: id,
    // Distance from the start of the wall to the centre of the opening.
    offset: z.number().min(0).max(24),
  })
  .refine((o) => o.id !== o.wallId, "An opening cannot be its own wall");

export const sceneObjectSchema = z.union([placedObjectSchema, openingSchema]);
export type SceneObject = z.infer<typeof sceneObjectSchema>;
export type PlacedObject = z.infer<typeof placedObjectSchema>;
export type SelectionHandler = (objectId: SceneObject["id"] | null) => void;

export const sceneChangeSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("ADD_OBJECT"), object: placedObjectSchema }),
  z.strictObject({
    type: z.literal("MOVE_OBJECT"),
    id,
    x: coordinate,
    z: coordinate,
  }),
  z.strictObject({ type: z.literal("ROTATE_OBJECT"), id, rotation }),
  z.strictObject({ type: z.literal("RESIZE_OBJECT"), id, size }),
  z.strictObject({ type: z.literal("ATTACH_OPENING"), object: openingSchema }),
]);
export type SceneChange = z.infer<typeof sceneChangeSchema>;

export const sceneObjectsSchema = z
  .array(sceneObjectSchema)
  .superRefine((objects, ctx) => {
    const byId = new Map(objects.map((o) => [o.id, o]));
    if (byId.size !== objects.length)
      ctx.addIssue({ code: "custom", message: "Duplicate object ID" });
    objects.forEach((item, index) => {
      if (!("wallId" in item)) return;
      const wall = byId.get(item.wallId);
      const span =
        wall?.asset === "back"
          ? wall.size[0]
          : wall?.asset === "left" || wall?.asset === "right"
            ? wall.size[2]
            : 0;
      const half = item.size[0] / 2;
      if (
        !wall ||
        item.offset < half ||
        item.offset + half > span ||
        item.size[1] > wall.size[1]
      ) {
        ctx.addIssue({
          code: "custom",
          path: [index],
          message: "Opening must fit its parent wall",
        });
      }
    });
  });
