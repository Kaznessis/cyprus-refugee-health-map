import "leaflet/dist/leaflet.css";
import L from "leaflet";
import "./styles.css";
import { cleanText, hasValidCoordinates, matchesSearch, safeUrl, verificationLabel } from "./data.js";
import { t } from "./i18n.js";

const app = document.querySelector("#app");
let services = [];
let filtered = [];
let map;
let markers;
const markerById = new Map();

app.innerHTML = `
  <header class="site-header"><div class="header-inner"><a class="brand" href="#top"><span class="brand-mark" aria-hidden="true">⌇</span><div><h1>${t("title")}</h1><p>The Cyprus Refugee and Migrant Health Access Resource</p></div></a><nav aria-label="Primary navigation"><a href="#resource">Resources</a><a href="#how-to-use">How it works</a><a href="#about">About</a></nav></div></header>
  <main>
    <section id="top" class="hero" aria-labelledby="welcome-title"><div class="hero-copy"><p class="eyebrow">Cyprus Refugee Healthcare Access Initiative</p><h2 id="welcome-title">A clearer path to care.</h2><p>Bridging people to healthcare and support across Cyprus, and supporting the journey from displacement to accessing care.</p><a class="hero-link" href="#resource">Explore the resource <span aria-hidden="true">↓</span></a></div><div class="hero-mark" aria-hidden="true"><span>G</span><p>Care across<br>Cyprus</p></div></section>
    <section class="emergency-band" aria-labelledby="emergency-title"><div class="emergency-icon" aria-hidden="true">!</div><div><p class="eyebrow">Emergency information</p><h2 id="emergency-title">Need urgent help?</h2><p>This website is a service-navigation resource and is not monitored as an emergency service. If you or someone else is in immediate danger or experiencing a medical emergency, contact the appropriate emergency service immediately.</p></div><strong>Emergency phone number in Cyprus:<br>112 or 199</strong></section>
    <section id="how-to-use" class="content-section how-section"><div class="section-heading"><p class="eyebrow">Practical guidance</p><h2>How to use this resource</h2><p>Start with the need you have today. The directory and map are designed to make the next step clearer.</p></div><ol class="steps"><li><span>01</span><h3>Search for a need</h3><p>Use everyday words such as “mental health”, “Arabic”, “women’s health”, or a city name.</p></li><li><span>02</span><h3>Narrow the results</h3><p>Use the filters to focus on service type, district, language, cost, or verification information.</p></li><li><span>03</span><h3>Confirm directly</h3><p>Open a service listing to review details, then contact the organization before visiting.</p></li></ol></section>
    <section id="resource" class="resource-intro"><div><p class="eyebrow">Service directory</p><h2>Find healthcare and support across the island.</h2></div><p>The map is one way to explore services. Every listing is also available in the directory.</p></section>
    <section class="search-panel" aria-label="Search and filter services">
      <div class="search-field"><label for="search">${t("searchLabel")}</label><div class="search-input"><span aria-hidden="true">⌕</span><input id="search" type="search" placeholder="${t("searchPlaceholder")}" autocomplete="off" /></div></div>
      <div class="filters">
        ${select("category", t("category"))}${select("district", t("district"))}${select("language", t("language"))}
        <label class="check"><input id="free" type="checkbox" /><span>Free or low-cost</span></label>
        ${select("verification", t("verification"))}
        <button id="clear" class="text-button" type="button">${t("clear")}</button>
      </div>
    </section>
    <div class="mobile-tabs" role="tablist" aria-label="Service views"><button role="tab" aria-selected="true" data-view="directory">${t("directory")}</button><button role="tab" aria-selected="false" data-view="map">${t("map")}</button></div>
    <section class="workspace">
      <div class="directory-pane" data-pane="directory"><div class="results-heading"><div><p class="eyebrow">Matching services</p><h2 id="result-count" aria-live="polite">${t("loading")}</h2></div></div><div id="results" class="results" aria-busy="true"></div></div>
      <div class="map-pane" data-pane="map"><div id="map" role="region" aria-label="Map of service locations"></div><p class="map-note">All mapped locations are also available in the directory.</p></div>
    </section>
    <section id="about" class="content-section about-section"><div class="section-heading"><p class="eyebrow">Purpose and initiative</p><h2>About Gephyra</h2></div><div class="about-copy"><p>Refugees, asylum seekers, and migrants face a disproportionate level of barriers when trying to interact with local healthcare. Information is spread across organizations, available only in certain languages, difficult to verify, and often unclear about cost or eligibility.</p><p>Gephyra Health brings together healthcare and health-support information from across the island in one searchable map and directory, so users can identify organizations that may meet their needs.</p><p>The project is designed for people seeking care, but is also applicable to volunteers, community organizations, healthcare workers, researchers, and advocates supporting refugee and migrant communities.</p><p>Its immediate purpose is to reduce the time and uncertainty involved in finding appropriate services. Long-term, Gephyra Health hopes to support a more accessible and community-informed system for navigating healthcare resources across the region.</p></div></section>
    <section class="principles"><div class="section-heading"><p class="eyebrow">How we work</p><h2>Project principles</h2></div><div class="principle-grid">${principle("01", "Accessible", "The platform should be understandable and usable regardless of technical experience.")}${principle("02", "Transparent", "Users can see when information was last checked and where uncertainty remains.")}${principle("03", "Privacy-conscious", "No personal, immigration, or medical information is required to search for services.")}${principle("04", "Community-informed", "Future development should be shaped by communities and the people supporting them.")}${principle("05", "Multilingual", "The platform will progressively expand beyond English to relevant community languages.")}${principle("06", "Human-reviewed", "People should review important service information before it is presented as verified.")}</div></section>
    <section class="future"><div><p class="eyebrow">Looking ahead</p><h2>The future of Gephyra</h2></div><p>The long-term vision is to develop the map into an adaptive, multilingual health-access platform that responds to changing refugee and migrant needs, and over time supports communities in surrounding nations.</p></section>
    <section class="content-section disclaimer"><div class="section-heading"><p class="eyebrow">Disclaimer</p><h2>Important information</h2></div><div><p>The Cyprus Refugee Health Access Map is an informational resource only.</p><p>The website does not provide medical advice, diagnosis, treatment, legal advice, or emergency assistance. Inclusion in the directory does not constitute an endorsement, guarantee of service, or confirmation that a user will be eligible.</p><p>Service availability, opening hours, cost, eligibility, documentation requirements, and contact information may change. Users should confirm details directly with the relevant organization.</p><p>In an emergency, contact the appropriate emergency service immediately.</p></div></section>
  </main>
  <footer><div><a class="brand footer-brand" href="#top"><span class="brand-mark" aria-hidden="true">⌇</span><span>${t("title")}</span></a><p>Service information may change. Confirm important details directly with the listed organization.</p></div><div><p>Last updated: July 2026</p><p>© 2026 Cyprus Refugee Health Access Map. All rights reserved.</p></div></footer>
  <dialog id="details"><div id="details-content"></div></dialog>`;

function principle(number, title, description) {
  return `<article><span>${number}</span><h3>${title}</h3><p>${description}</p></article>`;
}

function select(id, label) {
  return `<label for="${id}">${label}<select id="${id}"><option value="">${t("all")}</option></select></label>`;
}

function setupMap() {
  map = L.map("map", { scrollWheelZoom: false }).setView([35.02, 33.1], 8);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
  markers = L.layerGroup().addTo(map);
}

function markerIcon(selected = false) {
  return L.divIcon({ className: "map-marker", html: `<span class="marker-dot ${selected ? "selected" : ""}"><span class="sr-only">Service location</span></span>`, iconSize: [28, 36], iconAnchor: [14, 34] });
}

function optionValues(key) {
  if (key === "language") return [...new Set(services.flatMap((s) => cleanText(s.languages).split(";")).map((x) => x.replace(/\(.*/, "").trim()).filter(Boolean))].sort();
  if (key === "verification") return [...new Set(services.map((s) => verificationLabel(s.verified_status)))].sort();
  return [...new Set(services.map((s) => cleanText(s[key])).filter(Boolean))].sort();
}

function populateFilters() {
  ["category", "district", "language", "verification"].forEach((key) => {
    const element = /** @type {HTMLSelectElement} */ (document.querySelector(`#${key}`));
    optionValues(key).forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      element.add(option);
    });
  });
}

function applyFilters() {
  const query = /** @type {HTMLInputElement} */ (document.querySelector("#search")).value;
  const category = /** @type {HTMLSelectElement} */ (document.querySelector("#category")).value;
  const district = /** @type {HTMLSelectElement} */ (document.querySelector("#district")).value;
  const language = /** @type {HTMLSelectElement} */ (document.querySelector("#language")).value.toLowerCase();
  const verification = /** @type {HTMLSelectElement} */ (document.querySelector("#verification")).value;
  const free = /** @type {HTMLInputElement} */ (document.querySelector("#free")).checked;
  filtered = services.filter((service) => matchesSearch(service, query)
    && (!category || service.category === category)
    && (!district || service.district === district)
    && (!language || cleanText(service.languages).toLowerCase().includes(language))
    && (!verification || verificationLabel(service.verified_status) === verification)
    && (!free || /free|public co-pay|low.?cost/i.test(`${service.cost_type} ${service.cost_notes}`)));
  render();
}

function render() {
  const results = document.querySelector("#results");
  document.querySelector("#result-count").textContent = `${filtered.length} ${t("results")}`;
  results.setAttribute("aria-busy", "false");
  results.replaceChildren();
  markers.clearLayers();
  markerById.clear();
  if (!filtered.length) results.innerHTML = `<div class="empty"><h3>${t("empty")}</h3><p>${t("emptyHint")}</p></div>`;
  filtered.forEach((service) => {
    results.append(serviceCard(service));
    if (hasValidCoordinates(service)) addMarker(service);
  });
}

function serviceCard(service) {
  const card = document.createElement("article");
  card.className = "service-card";
  card.innerHTML = `<div class="card-top"><span class="category">${escapeText(service.category || "Health support")}</span><span class="status ${statusClass(service)}">${escapeText(verificationLabel(service.verified_status))}</span></div><h3>${escapeText(service.name)}</h3>${service.brief_description ? `<p class="description">${escapeText(service.brief_description)}</p>` : ""}<dl class="quick-facts">${fact("Location", [service.city, service.district].filter(Boolean).join(", "))}${fact("Services", service.services)}${fact("Languages", service.languages)}${fact("Cost", service.cost_type)}</dl><div class="card-actions"><button class="primary" type="button">${t("details")}</button>${hasValidCoordinates(service) ? '<span class="mapped">● On map</span>' : `<span class="directory-only">${t("noMap")}</span>`}</div>`;
  card.querySelector("button").addEventListener("click", () => selectService(service));
  return card;
}

function addMarker(service) {
  const marker = L.marker([Number(service.latitude), Number(service.longitude)], { icon: markerIcon(), title: service.name, keyboard: true });
  marker.bindTooltip(escapeText(service.name));
  marker.on("click", () => openDetails(service));
  marker.addTo(markers);
  markerById.set(service.service_id, marker);
}

function selectService(service) {
  if (hasValidCoordinates(service)) {
    const marker = markerById.get(service.service_id);
    map.setView(marker.getLatLng(), 14);
    marker.setIcon(markerIcon(true));
  }
  openDetails(service);
}

function openDetails(service) {
  const dialog = /** @type {HTMLDialogElement} */ (document.querySelector("#details"));
  const website = safeUrl(service.website);
  const phone = cleanText(service.phone);
  const email = cleanText(service.email);
  document.querySelector("#details-content").innerHTML = `<div class="dialog-head"><div><span class="category">${escapeText(service.category)}</span><h2>${escapeText(service.name)}</h2></div><button class="icon-button" aria-label="${t("close")}" type="button">×</button></div>${service.brief_description ? `<p class="detail-description">${escapeText(service.brief_description)}</p>` : ""}<dl class="detail-list">${fact("Organization", service.organization)}${fact("Services", service.services)}${fact("Address", service.address)}${fact("City / district", [service.city, service.district].filter(Boolean).join(", "))}${factLink("Phone", phone, `tel:${phone.replace(/[^+\d]/g, "")}`)}${factLink("Email", email, `mailto:${email}`)}${fact("Languages", service.languages)}${fact("Eligibility", service.eligibility_simple)}${fact("Documents", service.documents_required)}${fact("Cost", [service.cost_type, service.cost_notes].filter(Boolean).join(" — "))}${fact("Opening hours", service.detailed_hours || service.hours_type)}${fact("Appointment", service.appointment_required)}${fact("Referral", service.referral_required)}${fact(t("status"), verificationLabel(service.verified_status))}${fact(t("updated"), formatDate(service.last_verified))}</dl><div class="dialog-actions">${website ? `<a class="primary" href="${website}" target="_blank" rel="noopener noreferrer">${t("website")}</a>` : ""}${hasValidCoordinates(service) ? `<a class="secondary" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${service.latitude},${service.longitude}`)}" target="_blank" rel="noopener noreferrer">${t("directions")}</a>` : ""}</div><p class="detail-notice">${t("verifyNotice")}</p>`;
  dialog.querySelector(".icon-button").addEventListener("click", () => dialog.close());
  dialog.showModal();
}

function fact(label, value) {
  const text = cleanText(value);
  return text ? `<div><dt>${escapeText(label)}</dt><dd>${escapeText(text)}</dd></div>` : "";
}
function factLink(label, value, href) { return value ? `<div><dt>${label}</dt><dd><a href="${escapeText(href)}">${escapeText(value)}</a></dd></div>` : ""; }
function escapeText(value) { const node = document.createElement("span"); node.textContent = cleanText(value); return node.innerHTML; }
function statusClass(service) { return verificationLabel(service.verified_status).toLowerCase().replaceAll(" ", "-"); }
function formatDate(value) { const date = new Date(`${value}T00:00:00`); return Number.isNaN(date.valueOf()) ? cleanText(value) : new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date); }

document.querySelectorAll("input, select").forEach((control) => control.addEventListener("input", applyFilters));
document.querySelector("#clear").addEventListener("click", () => {
  document.querySelectorAll("select").forEach((element) => { element.value = ""; });
  document.querySelectorAll('input[type="checkbox"]').forEach((element) => { /** @type {HTMLInputElement} */ (element).checked = false; });
  const search = /** @type {HTMLInputElement} */ (document.querySelector("#search"));
  search.value = "";
  applyFilters();
  search.focus();
});
document.querySelectorAll("[data-view]").forEach((element) => {
  const button = /** @type {HTMLElement} */ (element);
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-view]").forEach((control) => control.setAttribute("aria-selected", String(control === button)));
    document.querySelectorAll("[data-pane]").forEach((element) => {
      const pane = /** @type {HTMLElement} */ (element);
      pane.classList.toggle("mobile-active", pane.dataset.pane === button.dataset.view);
    });
    if (button.dataset.view === "map") window.setTimeout(() => map.invalidateSize(), 0);
  });
});

async function init() {
  setupMap();
  document.querySelector('[data-pane="directory"]').classList.add("mobile-active");
  try {
    const response = await fetch("/data/services.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    services = await response.json();
    populateFilters();
    applyFilters();
  } catch (error) {
    console.error(error);
    document.querySelector("#result-count").textContent = "Services unavailable";
    document.querySelector("#results").innerHTML = `<div class="empty"><h3>${t("loadError")}</h3></div>`;
  }
}

init();
