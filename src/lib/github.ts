// Small helper for reading the GitHub API at build time.
// Set GITHUB_TOKEN for a higher API rate limit (the deploy workflow does this).

const headers: Record<string, string> = {
  Accept: "application/vnd.github+json",
  "User-Agent": "mondo-website-build",
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
};

export async function getJson(path: string) {
  const res = await fetch(`https://api.github.com/${path}`, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${path}`);
  return res.json();
}
