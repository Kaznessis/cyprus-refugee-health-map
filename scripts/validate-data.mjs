import { loadServices, validCoordinates, validUrl } from "./data-utils.mjs";

const services = loadServices();
const issues = [];
const add = (record, issue) => issues.push({ id: record.service_id || "(missing ID)", name: record.name || "(missing name)", issue });

for (const record of services) {
  if (!record.name) add(record, "Missing service name");
  if (!record.category) add(record, "Missing category");
  if (![record.phone, record.email, record.website].some(Boolean)) add(record, "Missing contact method");
  if (!validUrl(record.website)) add(record, `Invalid URL: ${record.website}`);
  if (/^https?:\/\//i.test(record.languages)) add(record, "URL appears in languages field");
  if (!validCoordinates(record)) add(record, "Invalid or missing Cyprus coordinates (directory-only record)");
  if (!record.verified_status) add(record, "Missing verification status");
}

const fingerprints = new Map();
for (const record of services) {
  const fingerprint = `${record.name}|${record.address}`.toLowerCase().replace(/\W/g, "");
  if (fingerprints.has(fingerprint)) add(record, `Potential duplicate of ${fingerprints.get(fingerprint)}`);
  else fingerprints.set(fingerprint, record.service_id);
}

console.log(`Validated ${services.length} records: ${issues.length} issue${issues.length === 1 ? "" : "s"}.`);
if (issues.length) console.table(issues);
process.exitCode = issues.some(({ issue }) => /Missing service name|Invalid URL/.test(issue)) ? 1 : 0;
