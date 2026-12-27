/** Fingerprint of everything in public/assets, set in vite.config.ts. */
declare const __ASSET_VERSION__: string | undefined;

const VERSION = typeof __ASSET_VERSION__ === "string" ? __ASSET_VERSION__ : "";

/**
 * Address of a picture in public/assets. The live site lets phones keep those files for a year,
 * so the address has to change whenever a picture does, or people go on seeing the old one.
 */
export const asset = (path: string) =>
  VERSION && path.startsWith("/assets/") ? `${path}?v=${VERSION}` : path;
