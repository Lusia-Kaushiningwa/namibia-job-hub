// Remembers, in this browser, when each platform was last opened.
const KEY = "nioc:lastVisit";
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

export const lastVisit = (id) => read()[id] || 0;

export function markVisited(id) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...read(), [id]: Date.now() })); } catch { /* storage blocked: badge just stays */ }
}

// Posts from the last 30 days that are newer than the last visit.
export const countNew = (p) => (p.post_times || []).filter((t) => new Date(t).getTime() > lastVisit(p.id)).length;
