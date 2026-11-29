export const PLATFORM_TYPES = [
  { key: "job_board", label: "Job board", plural: "Job boards" },
  { key: "government", label: "Government", plural: "Government" },
  { key: "agency", label: "Agency", plural: "Recruitment agencies" },
  { key: "company_careers", label: "Company careers", plural: "Company careers" },
  { key: "international", label: "International", plural: "International" },
];

export const typeLabel = (key) => PLATFORM_TYPES.find((t) => t.key === key)?.label || key;

export const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

// "Namibia@Work" -> "N", "Jobs Namibia" -> "JN", "Elite Employment" -> "EE"
export const initials = (name) => {
  const words = name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0][0].toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

export const fmtDateTime = (d) =>
  d
    ? new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "—";
