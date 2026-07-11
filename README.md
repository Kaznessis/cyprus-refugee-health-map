# Cyprus Refugee Health Access Map

A public-facing map and directory for finding healthcare and health-support services in Cyprus. It is designed for refugees, asylum seekers, migrants, volunteers, and service providers who need a clear way to find and contact relevant organizations.

This is an independent directory. The repository contains no evidence of official affiliation with the Government of Cyprus, UNHCR, or any listed organization.

## Problem

Health and support information is spread across many websites and can change quickly. This MVP makes the project dataset searchable without collecting personal or medical information, while keeping data limitations visible.

## MVP features

- Interactive Cyprus map with keyboard-accessible markers
- Complete directory, including records that cannot be mapped
- Case-insensitive multi-keyword search across meaningful fields
- Category, district, language, cost, and verification filters
- Service details with safe website links and clickable phone/email contacts
- Responsive map/directory tabs on small screens
- Visible verification status and last-verified dates
- Loading, error, and empty states
- Central English interface dictionary ready for additional languages
- Data validation and normalization during the production build

## Screenshots

Add desktop and mobile screenshots here after the first public deployment.

## Technology stack

- Vite and standards-based JavaScript
- Leaflet with OpenStreetMap tiles
- HTML and CSS (no backend, database, accounts, or analytics)
- Node.js scripts and built-in test runner
- Source data maintained as CSV, built to public JSON

## Repository structure

```text
data/processed/       Canonical CSV used by the web build
data/raw/             Working source spreadsheets (not loaded by the public site)
public/               Static assets and generated public data
scripts/              Data build, validation, and legacy Python scripts
src/                  Web application, styles, translations, and utilities
tests/                Utility tests
outputs/              Legacy generated Folium pages
```

## Local setup

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. No environment variables are required. `.env.example` documents that state.

For a fresh production check:

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm run preview
```

## Data format

The build reads `data/processed/service_master_cleaned.csv`. Supported fields include:

- Identity: `service_id`, `name`, `organization`, `category`, `subcategory`
- Description: `brief_description`, `services`
- Location: `address`, `city`, `district`, `latitude`, `longitude`
- Contact: `phone`, `email`, `website`
- Access: `languages`, `eligibility_simple`, `documents_required`, `cost_type`, `cost_notes`
- Visits: `appointment_required`, `referral_required`, `hours_type`, `detailed_hours`
- Service flags: emergency, mental health, pediatric, women's health, and related support fields
- Trust: `verified_status`, `data_source`, `last_verified`

Empty values stay empty and are not displayed. Invalid coordinates produce a directory-only record. Invalid URLs are removed from the public build rather than rendered. Missing facts are never inferred.

## Validate and build data

```bash
npm run data:validate
npm run data:build
```

Validation reports missing names, categories, contact methods, invalid URLs or coordinates, potential duplicates, and missing verification statuses. Informational coordinate issues do not fail the command; missing names and invalid URLs do. The normal production build regenerates `public/data/services.json` from the canonical CSV.

## Deployment

### Vercel (recommended)

1. Import the GitHub repository in Vercel.
2. Vercel will detect Vite; `vercel.json` sets `npm run build` and `dist`.
3. No environment variables are required.
4. Deploy, then test search, filters, detail links, and map tiles on the production URL.

CLI alternative after installing and authenticating the Vercel CLI:

```bash
vercel --prod
```

### Netlify

Import the repository and deploy. `netlify.toml` provides the build command, publish directory, and single-page fallback.

## Accessibility and privacy

The directory is the primary accessible alternative to the visual map. Controls have labels, visible focus states, large touch targets, semantic structure, and text labels in addition to status color. Reduced-motion preferences are respected.

The MVP has no accounts, intake forms, analytics, background geolocation, or storage of personal data. It renders service data as text and never injects dataset-provided HTML.

## Verification limitations

The interface translates dataset evidence into four consistent labels: Verified, Partially verified, Not yet verified, or Verification status unavailable. “Verified” only means the source record contains verification evidence; it does not guarantee that details remain current. Users should confirm hours, eligibility, cost, and access directly with organizations.

This site does not provide medical advice. In an emergency in Cyprus, call 112 or 199.

## Adding translations

Interface strings live in `src/i18n.js`. Add dictionaries for `el` (Greek), `tr` (Turkish), `ar` (Arabic), and `fr` (French), then update `t()` to use the selected locale. Do not expose a language selector until each public language has been reviewed by a fluent speaker.

## Planned next steps

1. Have service owners review and correct listing details.
2. Add professionally reviewed Greek, Turkish, Arabic, and French translations.
3. Establish a documented, moderated schedule for data updates.

## Contributing

Open an issue before large changes. Keep pull requests focused, run all checks, do not add personal or medical data, and include evidence for listing changes. Never mark a record verified without a recorded source.

## License

No license has been declared. All rights remain with the repository owner until a license is added. Confirm reuse rights for the dataset separately before redistribution.
