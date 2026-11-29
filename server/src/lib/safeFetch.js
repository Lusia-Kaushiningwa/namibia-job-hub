import dns from "node:dns/promises";
import net from "node:net";
import { config } from "../config.js";

// Server-side requests to URLs that come from the database (link checks, RSS
// feeds) must never be able to reach the server's own network (SSRF).
// These helpers block private, loopback and link-local addresses.

function isPrivateIPv4(ip) {
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  );
}

export function isPrivateIp(ip) {
  if (net.isIPv4(ip)) return isPrivateIPv4(ip);
  const v6 = ip.toLowerCase();
  if (v6 === "::1" || v6 === "::") return true;
  if (v6.startsWith("fc") || v6.startsWith("fd") || v6.startsWith("fe8") ||
      v6.startsWith("fe9") || v6.startsWith("fea") || v6.startsWith("feb")) return true;
  const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  return mapped ? isPrivateIPv4(mapped[1]) : false;
}

export async function assertPublicUrl(urlString) {
  const u = new URL(urlString);
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new Error("Only http and https URLs are allowed");
  }
  if (config.allowPrivateFetch) return u;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  const addresses = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true });
  if (addresses.some((a) => isPrivateIp(a.address))) {
    throw new Error("Address is not allowed");
  }
  return u;
}

// fetch() with a timeout, a descriptive User-Agent and re-validation of every
// redirect target. Returns { status, ok, text, finalUrl }.
export async function safeFetch(
  urlString,
  { method = "GET", timeoutMs = 10000, readBody = false, maxRedirects = 3 } = {}
) {
  let url = urlString;
  for (let i = 0; i <= maxRedirects; i++) {
    await assertPublicUrl(url);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method,
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "NamibiaJobHubBot/1.0 (recruitment directory link checker)",
          Accept: "*/*",
        },
      });
      const location = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && location) {
        res.body?.cancel();
        url = new URL(location, url).toString();
        continue;
      }
      let text = null;
      if (readBody) text = (await res.text()).slice(0, 1_000_000);
      else res.body?.cancel();
      return { status: res.status, ok: res.status < 400, text, finalUrl: url };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("Too many redirects");
}
