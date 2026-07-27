-- Phase 3: Spreadsheet Backend Reconciliation
-- Support 'document' and 'spreadsheet' kinds inside templates

ALTER TABLE public.document_templates
  ADD COLUMN IF NOT EXISTS template_kind TEXT DEFAULT 'document';

CREATE INDEX IF NOT EXISTS idx_document_templates_kind ON public.document_templates(template_kind);
