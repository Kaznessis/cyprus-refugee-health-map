import fs from "node:fs";
import path from "node:path";
import { loadServices, root, validCoordinates, validUrl } from "./data-utils.mjs";

const output = path.join(root, "public", "data", "services.json");
const services = loadServices().map((record, index) => ({
  ...record,
  service_id: record.service_id || `directory-${index + 1}`,
  languages: /^https?:\/\//i.test(record.languages) ? "" : record.languages,
  latitude: validCoordinates(record) ? Number(record.latitude) : null,
  longitude: validCoordinates(record) ? Number(record.longitude) : null,
  website: validUrl(record.website) ? record.website : ""
}));

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, `${JSON.stringify(services, null, 2)}\n`);
console.log(`Built ${services.length} service records at ${path.relative(root, output)}.`);
