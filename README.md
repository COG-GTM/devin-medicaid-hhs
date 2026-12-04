# DEVIN//HHS

Full transparency into Medicaid provider spending across the United States.

**Live:** https://devin-hhs.vercel.app

## Overview

DEVIN//HHS provides unprecedented transparency into Medicaid provider spending, transforming 227 million healthcare spending records into accessible, searchable information for researchers, policymakers, and the public.

## Features

### Provider Analysis
- **227M+ Records** - Complete Medicaid provider utilization data (2018-2024)
- **Provider Search** - Look up any provider by NPI
- **HCPCS Analysis** - Procedure code breakdowns with spending trends
- **Outlier Detection** - Statistical identification of unusual spending patterns

### Federal Funding
- **FMAP Rates** - Federal Medical Assistance Percentage for all 51 states/territories
- **Expansion Analysis** - Comparison of expansion vs non-expansion states
- **Congressional Districts** - Spending estimates for 436 districts
- **AI Insights** - Policy implications and economist-grade analysis

### Visualizations
- 15+ interactive charts powered by Recharts
- Geographic distribution analysis
- Time series trends
- Cost efficiency metrics

## Tech Stack

- **Frontend:** Next.js 16, TypeScript, Tailwind CSS
- **Database:** TimescaleDB (PostgreSQL)
- **Deployment:** Vercel
- **Data Source:** [opendata.hhs.gov](https://opendata.hhs.gov)

## Development

Requires Node.js 20.19+, 22.12+ or 24+ (the `engines` range of Vite 7 and jsdom, used by the Vitest tests; Next.js 16 needs 20.9; CI uses the latest Node 20). On older Node, `npm test` fails with `ERR_REQUIRE_ESM`, and on Node 18 (what Ubuntu 24.04's `apt install nodejs` gives) `npm run dev` fails too.

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Run tests
npm test

# Build for production
npm run build
```

## Environment Configuration

All environment variables are configured via Vercel dashboard. Pulling them needs a Vercel account with access to the project; `npx` fetches the Vercel CLI on first use:

```bash
# Connect to Vercel project
npx vercel link

# Pull environment variables for local development
npx vercel env pull .env.local
```

The app reads one variable, `DATABASE_URL`: the project's hosted PostgreSQL, pulled with `npx vercel env pull`. An empty local database is not a substitute, since nothing in the repo creates the `medicaid_provider_spending` table the provider and HCPCS queries read (`scripts/` only adds the federal tables and the analysis views on top of it). Without the database, `npm run dev` and `npm run build` still work and the pre-computed pages load, but the database-backed API routes (`/api/provider/[npi]`, `/api/hcpcs/[code]`, `/api/providers`, `/api/analysis/deep`) return 500. The `/provider/[npi]` and `/hcpcs/[code]` pages show an in-page error, and `/federal/analysis` shows a client-side application error because it reads `/api/analysis/deep`.

**No credentials are stored in this repository.**

## Project Structure

```
src/
├── app/
│   ├── api/           # API routes
│   ├── federal/       # Federal funding pages
│   ├── charts/        # Visualization page
│   ├── explore/       # Data exploration
│   ├── outliers/      # Statistical outliers
│   └── analysis/      # AI-generated insights
├── lib/
│   ├── aggregates.ts  # Pre-computed provider data
│   ├── federal-aggregates.ts  # FMAP and district data
│   └── hcpcs-definitions.ts   # Procedure code definitions
└── components/
    └── ProviderSearch.tsx
```

## Data Sources

- **Provider Spending:** HHS Open Data - Medicaid Provider Utilization
- **FMAP Rates:** CMS Federal Medical Assistance Percentage (FY2022-2024)
- **Congressional Districts:** Census Bureau
- **Provider Registry:** NPPES (National Plan and Provider Enumeration System)

## Built With

This transparency platform was built using **Devin CLI** — demonstrating AI-assisted development for complex, data-intensive applications.

## License

This project provides transparency into public data. The underlying data is from [opendata.hhs.gov](https://opendata.hhs.gov) and is in the public domain.
