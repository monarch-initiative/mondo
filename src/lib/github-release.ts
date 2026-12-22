// Reads the version and date of the latest Mondo release from GitHub at build time, so the Downloads page
// shows them without hand edits. Release tags look like "v2026-12-01". If GitHub can't be reached,
// this returns null and the page leaves the line out.
import { getJson } from "./github";

interface Release { version: string; date: string }

let cached: Promise<Release | null> | undefined;

/** The latest release as version "2026-12-01" and date "December 1, 2026", or null if unknown. */
export function latestRelease(): Promise<Release | null> {
  cached ??= getJson("repos/monarch-initiative/mondo/releases/latest")
    .then((r: { tag_name?: string }) => {
      const m = /(\d{4}-\d{2}-\d{2})/.exec(r.tag_name ?? "");
      if (!m) return null;
      const date = new Date(`${m[1]}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
      return { version: m[1], date };
    })
    .catch((err) => {
      console.warn(`[release] Couldn't read the latest release from GitHub (${err.message}).`);
      return null;
    });
  return cached;
}
