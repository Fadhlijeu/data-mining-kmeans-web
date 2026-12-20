# Data Model & Schema — data-mining-kmeans-web

## 1. Persistence Strategy

- **Engine**: Local-first relational store (SQLite WAL / Room / PostgreSQL) or typed JSON/state store.
- **Integrity**: Wrap multi-step mutations in atomic transactions; enforce foreign keys and schema constraints.

## 2. Core Entities

```sql
CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    metadata_json TEXT NOT NULL DEFAULT '{}',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_items_status ON items(status);
```

## 3. Contracts / DTOs

Define validated boundary schemas (TypeScript Zod, Pydantic, Kotlin `@Serializable`, or Rust `serde`) at every external input/persistence seam.
