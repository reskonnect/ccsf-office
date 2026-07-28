-- Phase 3: RPC Schema Isolation
-- Harden security definer functions by isolating search path to prevent hijacking

ALTER FUNCTION public.save_structured_document(
  UUID, INTEGER, JSONB, INTEGER, INTEGER, INTEGER, INTEGER, BOOLEAN, TEXT, TEXT
) SET search_path = public;

ALTER FUNCTION public.restore_structured_document_version(
  UUID, UUID, INTEGER
) SET search_path = public;
