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

---

## Phase 3 CCSF Sheets spreadsheet workspace

Phase 3 implements a modular, high-fidelity client-side interactive spreadsheet workspace located under `src/features/spreadsheets/`.

### Key architecture choices

1. **Unified JSON Workbook Schema**
   Spreadsheets are serialized as atomic workbooks containing multiple sheets, sheet dimensions, custom styles, column widths, and cell coordinates mapping to sparse formula structures. The JSON is stored in `documents.content` and reconciled on-save using dedicated Supabase RPCs.

2. **Deterministic Formula Evaluation Engine**
   A stateful, non-eval based recursive interpreter is designed to handle mathematical, conditional, and string operators. It supports multi-sheet lookup queries (`Sheet2!A1`), absolute anchors (`$A$1`), ranges (`SUM(A1:B3)`), dependency trees recalculation, and circular dependency checks returning specific deterministic errors.

3. **Multi-Sheet XLSX & CSV Import/Export**
   Features client-side excel workbook rendering using SheetJS (`xlsx`) and Papaparse (`papaparse`), allowing fluid download and import streams while recalculating metrics: `sheet_count`, `cell_count`, and `formula_count`.

4. **Autosave & Concurrency Hardening**
   - **Autosave RPC:** Debounced workspace saves trigger the atomic `public.save_structured_document` database handler.
   - **Concurrency Locks:** Checks of `documents.editor_version` manage simultaneous editing sessions, handling `SQLSTATE 40001` via options to Reload Latest, Save as Duplicate, or Cancel.
   - **Local Recovery:** Automatic fallback preservation inside `localStorage` prevents data loss from connection timeouts.
