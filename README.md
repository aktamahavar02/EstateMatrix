# EstateMatrix

**Property intelligence for smarter real-estate decisions.**

EstateMatrix is a real-estate discovery and due-diligence platform, initially focused on Ahmedabad. It helps buyers and investors find nearby properties and evaluate them using verified project, developer, sales, legal, and RERA information—not just listing advertisements.

> **Know the project. Check the facts. Invest with confidence.**

## What EstateMatrix aims to solve

Property information is usually fragmented across listing portals, government records, developer websites, brochures, and offline agents. EstateMatrix brings that information into one structured property profile so users can answer questions such as:

- Which residential projects are available near me?
- Is the project registered with RERA?
- Who is the developer, and what is their delivery history?
- How many units are registered, booked, sold, or available?
- Are there complaints, legal cases, delays, or other warning signs?
- How has the project's price changed over time?
- What schools, hospitals, roads, transit options, and essential services are nearby?

## Features

### Available now

- Search by project, area, developer, or RERA number, with filters for type, budget, size, possession year, and status
- Map of Gujarat RERA projects
- Project pages with booking status, construction progress, deadlines and extensions, quarterly filings, documents, and nearby places
- Project health checks
- Developer profiles, delivery records, and developer comparison
- Saved projects and project comparison
- Cost calculator
- Web app and Expo mobile app

Search, the map, and basic project facts are public. Full RERA records require a free login.

### Planned

- Price history and locality-level price comparisons
- Legal case and complaint tracking
- Alerts for saved projects
- Notes and site-visit checklists
- Downloadable property due-diligence reports

## Tech stack

| Area            | Technology                                  |
| --------------- | ------------------------------------------- |
| Web             | Next.js 16, React 19, Tailwind CSS 4        |
| Mobile          | Expo (React Native), Expo Router, NativeWind |
| API server      | Express 5 on Node.js                        |
| End-to-end API  | tRPC                                        |
| Authentication  | Better Auth                                 |
| Database        | PostgreSQL (Prisma Postgres in production)  |
| ORM             | Drizzle ORM                                 |
| Maps            | Google Maps, or OpenStreetMap via Leaflet   |
| Monorepo        | Turborepo                                   |
| Package manager | pnpm                                        |
| Deployment      | Vercel                                      |

The project was bootstrapped with [Better-T-Stack](https://better-t-stack.dev/).

## Getting started

### Prerequisites

- Node.js 22.13 or newer in the 22.x line, or 24.3 or newer
- pnpm 10
- PostgreSQL, through Docker Compose or a Prisma Postgres database

Enable pnpm through Corepack if it is not already installed:

```bash
corepack enable
```

### Installation

```bash
git clone https://github.com/aktamahavar02/EstateMatrix.git
cd EstateMatrix
pnpm install
```

### Environment variables

```bash
cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env
cp apps/native/.env.example apps/native/.env
```

Set `DATABASE_URL`, a new `BETTER_AUTH_SECRET` (`openssl rand -base64 32`), `BETTER_AUTH_URL`, and `CORS_ORIGIN` in `apps/server/.env`. For local development, `CORS_ORIGIN` is `http://localhost:3001`. The Google Maps key is optional.

Never commit `.env` files or production credentials.

### Database setup

To use a local database, start it with Docker:

```bash
docker compose up -d
```

Then set `DATABASE_URL=postgresql://niveshghar:niveshghar@localhost:5432/niveshghar` and apply the migrations:

```bash
pnpm db:migrate
pnpm db:studio
```

### Load GujRERA data

A new database is empty. Review the header comments in `scripts/` before fetching:

```bash
pnpm fetch:gujrera
pnpm fetch:gujrera:inventory
pnpm fetch:gujrera:detail
```

### Run locally

```bash
pnpm dev          # all apps
pnpm dev:web      # http://localhost:3001
pnpm dev:server   # http://localhost:3000
pnpm dev:native   # Expo dev server
```

On a physical phone, set `EXPO_PUBLIC_SERVER_URL` to your computer's LAN IP address.

## Project structure

```text
EstateMatrix/
├── apps/
│   ├── web/          # Next.js application
│   ├── native/       # Expo application
│   └── server/       # Express API server
├── packages/         # api, auth, config, db, env, ui
├── scripts/          # Data fetching and maintenance
├── docs/             # Feature plans and reference notes
├── turbo.json
├── vercel.json
└── package.json
```

## Useful commands

| Command            | Purpose                                |
| ------------------ | -------------------------------------- |
| `pnpm dev`         | Start the development workspace        |
| `pnpm build`       | Build the apps                         |
| `pnpm check-types` | Run type checks                        |
| `pnpm db:generate` | Generate a migration                   |
| `pnpm db:migrate`  | Apply pending migrations               |
| `pnpm db:studio`   | Open the database management UI        |
| `pnpm deploy:prod` | Deploy to Vercel production            |

## Data model

The Drizzle schema in `packages/db/src/schema/` covers promoters and their track records, projects, blocks, units, amenities, inventory snapshots, construction progress, filings, documents, places, saved projects, user preferences, and authentication.

Every imported fact should retain its source URL, retrieval time, and effective date. This is essential for auditability because RERA and project data can change.

## Product roadmap

### Phase 1 — Ahmedabad MVP

- Search projects by name and locality
- Map-based discovery
- Project and developer profiles
- Gujarat RERA data ingestion
- Source-backed project facts
- Save and compare projects

### Phase 2 — Property intelligence

- Developer delivery history
- Legal and complaint tracking
- Inventory and price snapshots
- Construction progress
- Explainable project risk indicators
- Due-diligence reports

### Phase 3 — Expansion

- Deeper coverage across Gujarat cities
- Alerts for price, inventory, and RERA changes
- Broader public-record integrations
- Verified owner, broker, and developer workflows

## Data and legal considerations

EstateMatrix should clearly distinguish between official records, third-party information, user submissions, and inferred insights. Before collecting or republishing data:

- Review the applicable RERA portal's terms and access restrictions.
- Prefer official APIs, public datasets, or permitted exports over fragile scraping.
- Preserve citations and timestamps for every material claim.
- Avoid presenting estimates as verified government facts.
- Provide correction and dispute mechanisms for developers and users.
- Review privacy, data-protection, mapping, and real-estate advertising requirements before production launch.

EstateMatrix is intended to support research and due diligence. It should not claim to replace legal, financial, or property-title advice.

## Deployment

The web and server targets are configured for Vercel by the selected Better-T-Stack options. Before deployment:

1. Provision the production PostgreSQL database.
2. Configure production environment variables in Vercel.
3. Apply pending migrations with `pnpm db:migrate`.
4. Configure trusted authentication origins and callback URLs.
5. Build and test the complete monorepo.

```bash
pnpm build
```

## Contributing

1. Create a branch from the main development branch.
2. Keep changes focused and add tests where appropriate.
3. Run the repository's checks before opening a pull request.
4. Document database and environment-variable changes in the PR.

## License

This project is private and proprietary unless a license is added to the repository.

```mermaid
pie title July 2026 Time Allocation
    "Feature Development" : 48
    "Bug Fixes & Stability" : 27
    "Integrations & APIs" : 15
    "Planning & Technical Leadership" : 5
    "Code Reviews & Collaboration" : 5
```
