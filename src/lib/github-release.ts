// Reads the date of the latest Mondo release from GitHub at build time, so the Downloads page
// shows it without hand edits. Release tags look like "v2026-12-01". If GitHub can't be reached,
// this returns null and the page leaves the line out.
import { getJson } from "./github";

let cached: Promise<string | null> | undefined;

/** The latest release date as "December 1, 2026", or null if unknown. */
export function latestReleaseDate(): Promise<string | null> {
  cached ??= getJson("repos/monarch-initiative/mondo/releases/latest")
    .then((r: { tag_name?: string }) => {
      const m = /(\d{4}-\d{2}-\d{2})/.exec(r.tag_name ?? "");
      if (!m) return null;
      return new Date(`${m[1]}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
    })
    .catch((err) => {
      console.warn(`[release] Couldn't read the latest release from GitHub (${err.message}).`);
      return null;
    });
  return cached;
}
