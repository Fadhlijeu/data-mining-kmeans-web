# data-mining-kmeans-web — Agent Guidelines

> Web-based K-Means Clustering analysis platform for educational data mining research (student academic performance profiling)

---

## Session Startup & Compass

1. Read this file (`AGENTS.md`) and [`HANDOFF.md`](HANDOFF.md) to understand current status, blockers, and next steps.
2. Check [`CHANGELOG.md`](CHANGELOG.md) and relevant docs in [`docs/`](docs/) (`PRD.md`, `ARCHITECTURE.md`, `DATA_MODEL.md`, `ROADMAP.md`, `adr/`) plus [`DESIGN.md`](DESIGN.md) when modifying UI.
3. Update `HANDOFF.md` and `CHANGELOG.md` after meaningful changes.

---

## Project Identity

| Field | Value |
| :--- | :--- |
| **Project** | data-mining-kmeans-web |
| **Type** | web |
| **Stack** | React 19, TypeScript, Vite, Tailwind CSS v4, Web Workers, Vitest |
| **Repository** | GitHub (private) — `https://github.com/Fadhlijeu/data-mining-kmeans-web` |

---

## Non-Negotiable Guardrails

- **Secrets Hygiene**: Never commit `.env`, `cookies.json`, `*.jks`, `keystore.properties`, API keys, or credentials. Redact secrets (`<REDACTED>`) in logs and reports.
- **No Unverified Claims**: Run the repository's actual build, typecheck, and test commands after the final edit; report only observed results.
- **No Silent Architecture Drift**: Document non-obvious, hard-to-reverse technical decisions as ADRs in `docs/adr/`.
- **Non-Interactive Shell**: Always use non-interactive CLI flags and quote paths with spaces.
- **Real Computation Only**: Never simulate or hardcode clustering outputs; all K-Means++, Elbow WCSS, Silhouette, DBI, and PCA metrics run on actual CSV rows.

---

## Verification Commands

- **Build / Typecheck**: `npm run build` (`tsc -b && vite build`)
- **Tests**: `npm test` (`vitest run`)
- **E2E Browser Walkthrough**: `npm run e2e` (`node scripts/e2e.mjs`)
- **Dev Server**: `npm run dev`
- **Production Preview**: `npm run preview`
