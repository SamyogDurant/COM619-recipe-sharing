// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { and, eq, or } from "drizzle-orm";
import type { Db } from "@/db/client";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES, images, recipes, users } from "@/db/schema";
import { AppError } from "./errors";

type ImageType = (typeof ALLOWED_IMAGE_TYPES)[number];

/** Works out the real type from the file's first bytes, so a renamed file cannot pretend to be an image. */
export function detectImageType(bytes: Uint8Array): ImageType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b))
    return "image/png";
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  )
    return "image/webp";
  return null;
}

export async function saveImage(db: Db, ownerId: string, bytes: Uint8Array): Promise<{ id: string }> {
  if (bytes.length === 0) throw new AppError("VALIDATION_ERROR", "The image is empty.");
  if (bytes.length > MAX_IMAGE_BYTES) throw new AppError("PAYLOAD_TOO_LARGE", "Images must be 1 MB or smaller.");
  const mimeType = detectImageType(bytes);
  if (!mimeType) throw new AppError("VALIDATION_ERROR", "Only JPEG, PNG and WebP images are allowed.");

  const [row] = await db
    .insert(images)
    .values({ ownerId, mimeType, sizeBytes: bytes.length, data: Buffer.from(bytes) })
    .returning({ id: images.id });
  return row;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Returns the image if this viewer may see it: the owner always can; anyone can see an image
 * used by a public recipe or as a profile picture. Images on private recipes stay private (404).
 */
export async function getImageForViewer(
  db: Db,
  id: string,
  viewerId: string | null,
): Promise<{ mimeType: string; data: Buffer; isPublic: boolean } | null> {
  if (!UUID.test(id)) return null;
  const [image] = await db.select().from(images).where(eq(images.id, id));
  if (!image) return null;

  const [publicUse] = await db
    .select({ id: images.id })
    .from(images)
    .leftJoin(recipes, and(eq(recipes.imageId, images.id), eq(recipes.visibility, "public")))
    .leftJoin(users, eq(users.avatarImageId, images.id))
    .where(and(eq(images.id, id), or(eq(recipes.visibility, "public"), eq(users.avatarImageId, images.id))))
    .limit(1);

  const isPublic = Boolean(publicUse);
  if (!isPublic && image.ownerId !== viewerId) return null;
  return { mimeType: image.mimeType, data: image.data, isPublic };
}
