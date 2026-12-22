// What to do when release data can't be read from GitHub. In CI this fails the build, so the published
// site stays as it is. Locally it logs a warning, and the pages leave the numbers out.
export const unavailable = (what: string) => (err: Error): null => {
  const message = `[release] Couldn't read ${what} (${err.message}).`;
  if (process.env.CI) throw new Error(message, { cause: err });
  console.warn(message);
  return null;
};
