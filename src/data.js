const EMPTY_VALUES = new Set(["", "unknown", "n/a", "na", "nan", "null", "undefined"]);

export function cleanText(value) {
  const text = String(value ?? "").trim().replace(/\s+/g, " ");
  return EMPTY_VALUES.has(text.toLowerCase()) ? "" : text;
}

export function safeUrl(value) {
  const text = cleanText(value);
  if (!text) return "";
  try {
    const url = new URL(text.startsWith("www.") ? `https://${text}` : text);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

export function hasValidCoordinates(service) {
  const lat = Number(service.latitude);
  const lng = Number(service.longitude);
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= 34.3 && lat <= 35.8 && lng >= 31.9 && lng <= 34.7;
}

export function verificationLabel(value) {
  const status = cleanText(value).toLowerCase();
  if (!status) return "Verification status unavailable";
  if (/partial|some/.test(status)) return "Partially verified";
  if (/not.*verified|unverified|pending/.test(status)) return "Not yet verified";
  if (/website verified|verified/.test(status)) return "Verified";
  return "Verification status unavailable";
}

export function searchableText(service) {
  return Object.entries(service)
    .filter(([key]) => !["latitude", "longitude", "website"].includes(key))
    .map(([, value]) => cleanText(value))
    .join(" ")
    .toLocaleLowerCase();
}

export function matchesSearch(service, query) {
  const words = cleanText(query).toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const text = searchableText(service);
  return words.every((word) => text.includes(word));
}
