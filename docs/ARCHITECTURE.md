# CCSF Office architecture

## System overview

CCSF Office is a server-rendered React application built with TanStack Start,
TanStack Router, TanStack Query, Vite, and TypeScript. Vercel builds and hosts
the application. Supabase provides Postgres, Auth, Storage, and row-level
security.

```text
Browser
  |
  v
Vercel / TanStack Start
  |-- application routes and SSR
  |-- server functions
  |-- public job and webhook endpoints
  |
  v
Supabase
  |-- Postgres + RLS (PostgreSQL tables, JSONB content)
  |-- Auth
  `-- Storage (Images, signature assets, PDFs)
```

## Phase 2 premium native document-design engine

Phase 2 implements a premium, deterministic, and client-side native document-design engine located under `src/features/documents/design-engine/`.

### Key architecture choices

1. **Structured JSONB Content**
   Native documents are stored directly inside PostgreSQL using the `documents.content` JSONB column. This ensures atomic updates, direct Row-Level Security, non-blocking autosaves, and full support for version restoration snapshots inside `document_versions`.

2. **Three-Panel Layout Workspace**
   - **Left Panel:** Document outline (thumbnails, reordering pages, duplicate, and insert block).
   - **Center Canvas:** Print-accurate vertical scroll layout supporting Portrait/Landscape A4 pages, headers, repeated logos, safe-margin limits, and high-fidelity blocks (RACI matrix, workflow nodes, maps, grids).
   - **Right Panel:** Context-sensitive inspector allowing granular editing of block text, matrix values, coordinates, and images.

3. **Browser Vector-Print Export**
   PDF generation is handled deterministically via strict browser print rules (`window.print()`). This ensures perfect vector texts, border styles, maps, legends, high-DPI graphics, and direct compatibility across Chrome/Safari/Edge without bloat.

### Block Schema model

Stored blocks adhere to the strict `DocumentBlock` schema:
```ts
export interface DocumentBlock {
  id: string;
  type: BlockType;
  content?: string;
  properties?: Record<string, any>;
  style?: {
    marginTop?: number;
    marginBottom?: number;
    textColor?: string;
    bgColor?: string;
    borderColor?: string;
    alignment?: "left" | "center" | "right" | "justify";
  };
}
```

### Autosave & Versioning Model

- **Autosave:** Updates the current `documents.content` using a debounced timer (3 seconds) to prevent keystroke congestion.
- **Milestone Snapshot:** Explicitly saved in `document_versions` containing label, change description, and a JSONB clone of the schema.
- **Version Restoration:** Non-destructive restore. Creates a protective snapshot of the current state before replacing it with the historical version's JSONB block payload.

### Permissions

- **Viewer:** Read-only viewing mode on both A4 workspace and document lists. Cannot trigger saves, edits, or deletes.
- **Member:** Can create, edit own documents, and list workspace content. Cannot delete another user's document.
- **Admin/Owner:** Has full management capabilities, including restoring historical versions and deleting/archiving.

### Rollback Process

In the event of a client crash or broken layout, the user can:
1. Open the "Version Snapshot" log in the Properties tab.
2. Select any previous working milestone version and click "Restore".
3. The engine automatically creates a backup snapshot of the current state, and reverts the canvas back to the clean history.
