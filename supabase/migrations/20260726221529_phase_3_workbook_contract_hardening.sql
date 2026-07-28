-- Phase 3: Workbook Contract Hardening
-- Enforce constraints on spreadsheet columns and document types

ALTER TABLE public.documents
  DROP CONSTRAINT IF EXISTS chk_documents_kind,
  ADD CONSTRAINT chk_documents_kind CHECK (document_kind IN ('native_document', 'spreadsheet', 'uploaded_pdf'));

ALTER TABLE public.documents
  DROP CONSTRAINT IF EXISTS chk_sheet_count_non_negative,
  ADD CONSTRAINT chk_sheet_count_non_negative CHECK (sheet_count >= 0);

ALTER TABLE public.documents
  DROP CONSTRAINT IF EXISTS chk_cell_count_non_negative,
  ADD CONSTRAINT chk_cell_count_non_negative CHECK (cell_count >= 0);

ALTER TABLE public.documents
  DROP CONSTRAINT IF EXISTS chk_formula_count_non_negative,
  ADD CONSTRAINT chk_formula_count_non_negative CHECK (formula_count >= 0);
