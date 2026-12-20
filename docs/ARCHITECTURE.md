# System Architecture — data-mining-kmeans-web

- **Type**: web
- **Tech Stack**: React 19, TypeScript, Vite, Tailwind CSS, Web Workers

---

## 1. High-Level Topology

```mermaid
flowchart LR
  UI["Client / UI Layer"] --> App["Application / Service Layer"]
  App --> Store["Local / DB Storage"]
  App --> Ext["External APIs (Optional)"]
```

## 2. Module Boundaries & Seams

| Module | Responsibility | Allowed Dependencies |
| :--- | :--- | :--- |
| `ui / presentation` | Rendering, user input, accessibility | `application` |
| `application / domain` | Business rules, validation, orchestration | `data` interfaces |
| `data / infra` | Persistence, network/LLM clients, OS adapters | External SDKs only |

## 3. Key Technical Constraints

- Keep side-effect adapters behind clean interfaces/seams so core logic is unit-testable without live network or UI dependencies.
- Keep secrets strictly in environment variables or OS/platform secure storage.
- See [`DATA_MODEL.md`](DATA_MODEL.md) for persistence schema and [`adr/`](adr/) for architecture decision records.
