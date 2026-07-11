// Keeps interface text in one place for future translations.
export const messages = {
  en: {
    title: "Cyprus Refugee Health Access Map",
    intro: "Find healthcare and health-support services for refugees, asylum seekers, migrants, and the people helping them across Cyprus.",
    searchLabel: "Search services",
    searchPlaceholder: "Try “mental health”, “Arabic”, or “Nicosia”",
    category: "Service category",
    district: "District",
    language: "Language",
    cost: "Cost",
    verification: "Verification",
    all: "All",
    clear: "Clear filters",
    map: "Map",
    directory: "Directory",
    results: "services found",
    loading: "Loading services…",
    loadError: "We could not load the service directory. Please refresh the page or try again later.",
    empty: "No services match your search.",
    emptyHint: "Try fewer words or clear the filters.",
    noMap: "Directory only",
    details: "View details",
    close: "Close details",
    website: "Visit website",
    directions: "Get directions",
    verifyNotice: "Information can change. Confirm eligibility, opening hours, cost, and access directly with the organization before visiting.",
    disclaimer: "This directory does not provide medical advice and is not an emergency service. In an emergency in Cyprus, call 112 or 199.",
    updated: "Last verified",
    status: "Verification status"
  }
};

export function t(key) {
  return messages.en[key] ?? key;
}
