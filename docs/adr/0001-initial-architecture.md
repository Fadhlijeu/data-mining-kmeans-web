# ADR-0001: Initial Architecture & Tech Stack

- **Date**: 2026-12-20
- **Status**: Accepted

## Context

Web-based K-Means Clustering analysis platform for educational data mining research (student academic performance profiling)

## Decision

Adopt **React 19, TypeScript, Vite, Tailwind CSS, Web Workers** as the primary stack for **data-mining-kmeans-web** with clear separation between UI, domain logic, and persistence/external adapters.

## Consequences

- **Positive**: Fast local iteration, testable domain seams, minimal external lock-in.
- **Trade-offs**: Requires explicit boundary validation and documented verification commands in [`AGENTS.md`](../../AGENTS.md).
