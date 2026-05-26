const DEFAULT_INTERNAL_REDIRECT_PREFIXES = [
  "/items",
  "/pool",
  "/pending",
  "/tags",
  "/projects",
  "/organize",
  "/backup",
  "/"
];

const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001F\u007F]/;

function normalizeFallback(fallback: string) {
  return (
    fallback.startsWith("/") &&
    !fallback.startsWith("//") &&
    !fallback.includes("\\") &&
    !CONTROL_CHARACTER_PATTERN.test(fallback)
  )
    ? fallback
    : "/";
}

function isAllowedPath(pathname: string, allowedPrefixes: string[]) {
  return allowedPrefixes.some((prefix) => {
    if (prefix === "/") return pathname === "/" || pathname.startsWith("/");
    return pathname === prefix || pathname.startsWith(`${prefix}/`);
  });
}

export function safeInternalRedirectPath(
  candidate: FormDataEntryValue | string | null | undefined,
  fallback: string,
  allowedPrefixes = DEFAULT_INTERNAL_REDIRECT_PREFIXES
) {
  const safeFallback = normalizeFallback(fallback);

  if (typeof candidate !== "string") return safeFallback;

  const value = candidate.trim();

  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    CONTROL_CHARACTER_PATTERN.test(value)
  ) {
    return safeFallback;
  }

  try {
    const parsed = new URL(value, "http://app.local");

    if (parsed.origin !== "http://app.local") return safeFallback;
    if (!isAllowedPath(parsed.pathname, allowedPrefixes)) return safeFallback;

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return safeFallback;
  }
}
