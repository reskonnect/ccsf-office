-- Phase 3: Spreadsheet Foundation
-- Add spreadsheet metadata columns to the documents table

ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS document_kind TEXT DEFAULT 'native_document',
  ADD COLUMN IF NOT EXISTS editor_version INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS sheet_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cell_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS formula_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS calculation_version INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS last_calculated_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS last_saved_by UUID REFERENCES auth.users(id);

-- Create index on document_kind for faster listing
CREATE INDEX IF NOT EXISTS idx_documents_kind ON public.documents(document_kind);
