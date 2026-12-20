# Surface Brief: Main Clustering Workbench

- **Scope:** Primary web application (`/`).
- **Mode:** Operate (interactive analytical workbench for educational Data Mining research).
- **Audience:** University students and lecturers evaluating student academic performance clustering (`student-scores.csv`, 2,000 rows × 7 subject scores).
- **Job:** Upload/validate CSV → select numeric features → configure K-Means & find optimal K (Elbow + Silhouette) → inspect clusters (PCA/axis scatter, Dataiku heatmap & profiles, member table) → export results.

## Direction contract

- **THESIS:** Synthesizes ClustVis's sidebar-plus-staged-tabs layout, Orange Data Mining's K-Means++ parameter & multi-K Silhouette diagnostic rigor, and Dataiku's deviation heatmap & cluster profile interpretation in one cohesive daylight laboratory workbench without generic card-grid clutter.
- **OWN-WORLD:** Crisp archival white work canvases (`#FFFFFF`), laboratory slate-gray sidebar (`#F7F8FA`) separated by `1px solid #DDE3EA` structural hairlines, Prussian-cobalt primary actions (`#1D4ED8`), Dataiku diverging blue-to-terracotta heatmap scale, and colorblind-safe qualitative cluster palette with `Inter` UI type and `JetBrains Mono` tabular figures.
- **STORY:** User uploads or loads `student-scores.csv`, verifies data health and selects the 7 academic score features, explores optimal `K` via synchronized Elbow WCSS + Silhouette curves, runs real K-Means++ clustering, inspects PCA/feature scatter + heatmap + cluster profiles (with inline cluster naming), filters individual student members, and downloads annotated CSV/JSON exports.
- **FIRST VIEWPORT:** Fixed top workbench header (product title, active dataset pill, 4-stage pipeline tabs, ID/EN toggle, Export trigger) over a persistent ClustVis-style left sidebar (conditional controls per stage + Orange K-Means config) and clean full-height analytical stage on the right.
- **FORM:** Pinned user reference synthesis — `seed: none (pinned)` — `"Layout website dan upload CSV: ClustVis; Pengaturan dan proses K-Means: Orange; Dashboard hasil dan interpretasi: Dataiku"`.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
