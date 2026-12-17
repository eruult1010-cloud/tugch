/**
 * Image manifest — the single place photography is wired in.
 *
 * Product colours reference keys like `w01-nude-1`. To use TUGCH's own photography,
 * drop files into public/images/products/ and point the keys at them (or, in
 * production, store CDN URLs on the product record). Missing keys render a designed
 * placeholder instead of a broken image. Admin uploads are stored as data: URLs.
 */
export interface ImageAsset {
  src: string;
  /** Responsive WebP variants, e.g. "images/products/w01-nude-1-600.webp 600w, … 1200w". */
  srcSet?: string;
  /** Pixel width of the largest file — below ~600 the UI avoids big displays and zoom. */
  width?: number;
  alt: string;
  /** CSS object-position, for consistent crops. */
  focal?: string;
  /** Temporary licensed sample photo (not the actual TUGCH product). */
  sample?: boolean;
  credit?: string;
}

import { PHOTOS } from './photos';

export const IMAGES: Record<string, ImageAsset> = PHOTOS;

export function resolveImage(ref?: string | null): ImageAsset | null {
  if (!ref) return null;
  if (ref.startsWith('data:') || ref.startsWith('blob:')) return { src: ref, alt: '' };
  return IMAGES[ref] ?? null;
}
