import { arrangementSchema } from "../placement/arrangement";
import { z } from "zod";
import { homeSchema } from "../placement/homeSchema";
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
  home: homeSchema.strict().optional(),
  arrangement: arrangementSchema.optional(),
}).refine(o => (!o.home && !o.arrangement) || (o.asset === "floor" && !!o.home), "Only a floor can carry a house plan.");
const openingSchema = z
  .strictObject({
    ...transform,
    asset: z.enum(["door", "window"]),
    // Older layouts encode this in the opening ID. New opaque IDs cannot.
    kitchen: z.literal(true).optional(),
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
      if (!wall || !["back", "left", "right"].includes(wall.asset)) {
        ctx.addIssue({ code: "custom", path: [index, "wallId"], message: "Expected a wall" });
        return;
      }
      // Dimensions are local to each object. Project onto the wall axis so
      // rotated editor openings and axis-aligned imports use the same bounds.
      const back = wall.asset === "back";
      const span = wall.size[back ? 0 : 2];
      const angle = item.rotation - (back ? 0 : Math.PI / 2);
      const half = (Math.abs(Math.cos(angle)) * item.size[0] +
        Math.abs(Math.sin(angle)) * item.size[2]) / 2;
      if (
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
