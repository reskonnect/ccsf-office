-- Phase 3: Index Deduplication
-- Optimise workspace and document query plans

CREATE INDEX IF NOT EXISTS idx_documents_workspace_kind
  ON public.documents(workspace_id, document_kind);

CREATE INDEX IF NOT EXISTS idx_document_versions_lookup
  ON public.document_versions(document_id, version_number DESC);
