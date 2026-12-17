import { env } from "@niveshghar/env/server";
import type { PROJECT_IMAGE_KINDS, PROJECT_IMAGE_SIZES } from "@niveshghar/db/schema/rera";

export type ImageKind = (typeof PROJECT_IMAGE_KINDS)[number];
export type ImageSize = (typeof PROJECT_IMAGE_SIZES)[number];

/** Where a project image is stored, inside the bucket. One folder per project, then one per kind. */
export const imageKey = (projectId: number, kind: ImageKind, hash: string, size: ImageSize) =>
  `projects/${projectId}/${kind}/${hash}-${size}.webp`;

/**
 * The public URL of a stored size, or of the nearest stored one when `size` was not made (a site photo has no
 * `full`). Null when no image storage is set up.
 */
export function imageUrl(
  img: { projectId: number; kind: ImageKind; hash: string; sizes: string[] },
  size: ImageSize,
): string | null {
  const base = env.R2_PUBLIC_URL?.replace(/\/$/, "");
  if (!base) return null;
  const order: ImageSize[] = size === "thumb" ? ["thumb", "card", "full"] : size === "card" ? ["card", "full", "thumb"] : ["full", "card", "thumb"];
  const have = order.find((s) => img.sizes.includes(s));
  return have ? `${base}/${imageKey(img.projectId, img.kind, img.hash, have)}` : null;
}
