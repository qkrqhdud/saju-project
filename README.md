This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Solar Terms Generation (KASI)

This repository includes a generator script that builds solar-term tables from KASI OpenAPI data.

1. Put your API key in `.env.local` (do not commit):

```bash
DATA_GO_KR_SERVICE_KEY=your_decoded_service_key
# Optional fallback only:
# KASI_SERVICE_KEY=your_decoded_service_key
```

Notes:
- Store decoded key by default (often ends with `==`).
- Script normalizes key once for `serviceKey` query param.
- If key already contains `%` (already encoded), it is used as-is to avoid double encoding.

2. Generate tables for the default range `1990~2035`:

```bash
npm run generate:solar-terms
```

3. Run smoke check for year/month pillar:

```bash
npm run smoke:solar-terms
```

## Solar Terms Standard (Operational)

- We define 24 solar terms by apparent solar ecliptic longitude crossings at 15-degree intervals.
- Table generation is offline and deterministic via `scripts/generateSolarTermsAlgorithmic.mjs`.
- Assumptions are fixed in table meta: `algoVersion`, `deltaTModelName`, and `timeScaleNotes`.
- Current model uses an approximation path and does not explicitly model TT-UTC deltaT conversion.
- Near strict boundaries (within a few minutes), small differences vs. institution datasets can occur.
- Project policy prioritizes deterministic reproducibility over runtime external API dependency.
- Before release, run `npm run verify:solar-terms` to ensure generated checksum matches committed table.
