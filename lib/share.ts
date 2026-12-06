import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from "lz-string";
import { GuideSchema, type Guide } from "./schema";

/**
 * Generated guides are shared without a database: the whole guide is
 * compressed into the URL fragment. The fragment never reaches the server,
 * so a shared guide costs nothing to host and nothing is stored about it.
 */
export function encodeGuide(g: Guide): string {
  return compressToEncodedURIComponent(JSON.stringify(g));
}

export function decodeGuide(data: string): Guide | null {
  try {
    const json = decompressFromEncodedURIComponent(data);
    if (!json) return null;
    const parsed = GuideSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
