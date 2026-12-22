import fs from "node:fs";
import path from "node:path";
import { load as yamlLoad } from "js-yaml";

const DATA_DIR = path.resolve("src/data");

/** Load a YAML file from src/data at build time. */
export function loadYaml<T = any>(name: string): T {
  return yamlLoad(fs.readFileSync(path.join(DATA_DIR, name), "utf8")) as T;
}

export const fmt = (n: number) => n.toLocaleString("en-US");

/** Resolve a site-internal path against the configured base. */
export const url = (p: string) => {
  if (/^(https?:|mailto:|#)/.test(p)) return p;
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return base + p;
};
