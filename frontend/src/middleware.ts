import { NextResponse, type NextRequest } from "next/server";

const API_BASE = (
  process.env.INTERNAL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api/v1"
).replace(/\/+$/, "");

const SKIP_PREFIXES = [
  "/_next",
  "/api",
  "/assets",
  "/admin",
  "/dashboard",
  "/jobs",
  "/properties",
  "/marketplace",
  "/blogs",
  "/bank",
  "/search",
  "/login",
  "/register",
  "/contact-us",
  "/about-us",
  "/our-plans",
  "/our-services",
  "/privacy-policy",
  "/terms-and-conditions",
  "/posting-rules",
  "/advertise",
  "/gmb-auditor",
  "/website-audit",
  "/home-services",
  "/real-estate",
  "/refund-policy",
  "/infringement-policy",
];

const STATIC_EXT_RE = /\.(png|jpg|jpeg|webp|gif|svg|ico|css|js|json|xml|txt|woff2?|ttf|map|pdf|avif)$/i;

// Lightweight in-memory TTL caches inside middleware runtime
let redirectMapCache: { expiresAt: number; data: Record<string, string> } = {
  expiresAt: 0,
  data: {},
};
const canonicalCache = new Map<string, { expiresAt: number; target: string | null }>();

function safeDecode(p: string): string {
  try {
    return decodeURIComponent(p);
  } catch {
    return p;
  }
}

function normalizePath(raw: string): string {
  const decoded = safeDecode(raw).replace(/^\/+|\/+$/g, "");
  return decoded ? `/${decoded}` : "/";
}

function buildRedirectUrl(req: NextRequest, targetPath: string): URL {
  const proto = req.headers.get("x-forwarded-proto") || req.nextUrl.protocol.replace(":", "");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || req.nextUrl.host;
  const cleanTarget = targetPath.startsWith("/") ? targetPath : `/${targetPath}`;
  return new URL(`${cleanTarget}${req.nextUrl.search}`, `${proto}://${host}`);
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 1500): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const json = await res.json().catch(() => null);
    return json && typeof json === "object" && "data" in json ? json.data : json;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function getRedirectMap(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < redirectMapCache.expiresAt) return redirectMapCache.data;
  const data = await fetchJsonWithTimeout(`${API_BASE}/surls/redirect-map`, 1200);
  const map =
    data?.redirects && typeof data.redirects === "object" ? (data.redirects as Record<string, string>) : {};
  redirectMapCache = { expiresAt: now + 30_000, data: map };
  return map;
}

async function lookupCanonical(cat: string, city: string): Promise<string | null> {
  const key = `${cat.toLowerCase()}::${city.toLowerCase()}`;
  const now = Date.now();
  const cached = canonicalCache.get(key);
  if (cached && now < cached.expiresAt) return cached.target;

  const data = await fetchJsonWithTimeout(
    `${API_BASE}/surls/canonical?cat=${encodeURIComponent(cat)}&city=${encodeURIComponent(city)}&module=business`,
    1500
  );
  const target = data?.found && typeof data?.canonicalPath === "string" ? data.canonicalPath : null;
  // Cap cache size to prevent unbounded memory growth
  if (canonicalCache.size > 3000) canonicalCache.clear();
  canonicalCache.set(key, { expiresAt: now + (target ? 60_000 : 30_000), target });
  return target;
}

export async function middleware(req: NextRequest) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return NextResponse.next();
  }

  const pathname = req.nextUrl.pathname;
  if (!pathname || pathname === "/") return NextResponse.next();
  if (STATIC_EXT_RE.test(pathname)) return NextResponse.next();

  const lower = pathname.toLowerCase();
  if (
    lower === "/favicon.ico" ||
    lower === "/robots.txt" ||
    lower === "/sitemap.xml" ||
    SKIP_PREFIXES.some((prefix) => lower === prefix || lower.startsWith(`${prefix}/`))
  ) {
    return NextResponse.next();
  }

  const normPath = normalizePath(pathname);
  const normLower = normPath.toLowerCase();

  // Never redirect permanently removed /list-of* URLs — let Next.js return 404
  if (/^\/list[-_ ]?of/i.test(normPath)) {
    return NextResponse.next();
  }

  // 1. O(1) true HTTP 301 check for edited slugs (redirectFrom[]) and duplicate legacy rows
  const redirectMap = await getRedirectMap();
  const mappedTarget = redirectMap[normLower] || redirectMap[pathname.toLowerCase()];
  if (mappedTarget && normalizePath(mappedTarget) !== normPath) {
    return NextResponse.redirect(buildRedirectUrl(req, mappedTarget), 301);
  }

  // 2. For clean 2-segment /{cat}/{city} URLs, HTTP 301 redirect to canonical ranked surl or /top-<cat>-in-<city>
  const parts = normPath.replace(/^\/+/, "").split("/").filter(Boolean);
  if (parts.length === 2) {
    const [catSeg, citySeg] = parts;
    const cityLower = (citySeg || "").toLowerCase();
    if (catSeg && citySeg && cityLower !== "india" && cityLower !== "all") {
      const canonical = await lookupCanonical(catSeg, citySeg);
      if (canonical && normalizePath(canonical) !== normPath) {
        return NextResponse.redirect(buildRedirectUrl(req, canonical), 301);
      }
    }
  }

  // 2b. If someone hits /top-<cat>-in-<city> directly when a ranked legacy surl exists in DB, 301 to the legacy surl!
  if (parts.length === 1) {
    const topMatch = /^top-(.+)-in-(.+)$/i.exec(parts[0]!);
    if (topMatch && topMatch[1] && topMatch[2]) {
      const canonical = await lookupCanonical(topMatch[1], topMatch[2]);
      if (canonical && normalizePath(canonical) !== normPath) {
        return NextResponse.redirect(buildRedirectUrl(req, canonical), 301);
      }
    }
  }

  // 3. For /top-* or 3+ segment legacy URLs not in the compact map, check /surls/resolve for case/duplicate 301
  if (parts.length >= 3 || (parts.length === 1 && normLower.startsWith("/top-"))) {
    const resolveKey = `resolve::${normLower}`;
    const now = Date.now();
    const cached = canonicalCache.get(resolveKey);
    let target: string | null = null;
    if (cached && now < cached.expiresAt) {
      target = cached.target;
    } else {
      const data = await fetchJsonWithTimeout(
        `${API_BASE}/surls/resolve?path=${encodeURIComponent(normPath)}`,
        1500
      );
      target =
        data?.redirectTo && typeof data.redirectTo === "string" ? data.redirectTo : null;
      if (canonicalCache.size > 3000) canonicalCache.clear();
      canonicalCache.set(resolveKey, { expiresAt: now + (target ? 60_000 : 30_000), target });
    }
    if (target && normalizePath(target) !== normPath) {
      return NextResponse.redirect(buildRedirectUrl(req, target), 301);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|api/|assets/).*)",
  ],
};
