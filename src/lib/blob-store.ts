/**
 * What the admin's small stores share. Each keeps its records in Vercel Blob, or
 * as files under `.data` on a machine of its own.
 */

const PAGES_MAX = 10;

/** The store refuses a longer object name. */
export const PATHNAME_MAX = 950;

export const blobEnabled = () => !!process.env.BLOB_READ_WRITE_TOKEN;
export const serverless = () => !!process.env.VERCEL || !!process.env.AWS_LAMBDA_FUNCTION_NAME;
/** A serverless host without storage keeps nothing, so it must not pretend to. */
export const storageReady = () => blobEnabled() || !serverless();

/** The names of every object that starts with `prefix`. */
export async function names(prefix: string): Promise<string[]> {
  const { list } = await import('@vercel/blob');
  const out: string[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < PAGES_MAX; page += 1) {
    const found = await list({ prefix, limit: 1000, cursor });
    out.push(...found.blobs.map((b) => b.pathname));
    if (!found.hasMore || !found.cursor) break;
    cursor = found.cursor;
  }
  return out;
}
