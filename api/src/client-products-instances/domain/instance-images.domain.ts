export const INSTANCE_IMAGES_BUCKET =
  'medusa-collection-client-product-instance-images';

export const MAX_INSTANCE_IMAGES_PER_UPLOAD = 10;
export const MAX_INSTANCE_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
export const INSTANCE_IMAGE_SIGNED_URL_TTL_SECONDS = 60 * 60;

export const ALLOWED_INSTANCE_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type InstanceImageMimeType =
  (typeof ALLOWED_INSTANCE_IMAGE_MIME_TYPES)[number];

export interface InstanceImageUpload {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

export function isAllowedInstanceImageMimeType(
  mimeType: string,
): mimeType is InstanceImageMimeType {
  return ALLOWED_INSTANCE_IMAGE_MIME_TYPES.some(
    (allowedMimeType) => allowedMimeType === mimeType,
  );
}
