-- Phase 3: Spreadsheet Foundation (Part 2)
-- Add spreadsheet metadata columns to the document_versions table

ALTER TABLE public.document_versions
  ADD COLUMN IF NOT EXISTS sheet_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cell_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS formula_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS calculation_version INTEGER DEFAULT 1;
