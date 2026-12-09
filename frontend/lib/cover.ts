const MINIO_BUCKET =
  process.env.NEXT_PUBLIC_MINIO_BUCKET || "ketabkadeh";

const MINIO_PUBLIC_URL =
  process.env.NEXT_PUBLIC_MINIO_PUBLIC_URL ||
  "http://localhost:9000";

const MINIO_INTERNAL_URL = "http://minio:9000";

export function resolveCoverUrl(value: string): string {
  try {
    const url = new URL(value);

    const publicOrigin = new URL(MINIO_PUBLIC_URL).origin;
    const internalOrigin = new URL(MINIO_INTERNAL_URL).origin;

    const allowedOrigin =
      url.origin === publicOrigin ||
      url.origin === internalOrigin;

    const coverPrefix = `/${MINIO_BUCKET}/covers/`;

    if (
      allowedOrigin &&
      !url.username &&
      !url.password &&
      url.pathname.startsWith(coverPrefix)
    ) {
      const objectPath = url.pathname.slice(
        coverPrefix.length,
      );

      if (objectPath) {
        return `/media/covers/${objectPath}${url.search}`;
      }
    }
  } catch {
    // Preserve existing relative image paths.
  }

  return value;
}