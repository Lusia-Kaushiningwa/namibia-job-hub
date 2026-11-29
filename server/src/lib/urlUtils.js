// Turns a URL into a short comparable key so the same site is not listed twice,
// e.g. "https://www.JobPortunities.net/" and "http://jobportunities.net" both
// become "jobportunities.net".
export function urlKey(input) {
  const u = new URL(input);
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  const pathname = u.pathname.replace(/\/+$/, "");
  return (host + pathname).slice(0, 500);
}

export function slugify(text) {
  return text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}
