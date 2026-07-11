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
  <header class="site-header"><div class="brand"><span class="brand-mark" aria-hidden="true">+</span><div><p class="eyebrow">Public service directory</p><h1>${t("title")}</h1></div></div></header>
  <main>
    <section class="hero" aria-labelledby="welcome-title"><div><p class="eyebrow">Healthcare support across Cyprus</p><h2 id="welcome-title">Find the right support, closer to you.</h2><p>${t("intro")}</p></div><div class="notice"><strong>Before you visit</strong><p>${t("verifyNotice")}</p></div></section>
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
    <section class="safety"><div><h2>Use this information safely</h2><p>${t("disclaimer")}</p></div><div><h2>About verification</h2><p>“Verified” means the listing has supporting evidence recorded in the dataset. It does not guarantee that every detail is current.</p></div></section>
  </main>
  <footer><p>Cyprus Refugee Health Access Map · No personal or medical information is collected.</p></footer>
  <dialog id="details"><div id="details-content"></div></dialog>`;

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
