-- Phase 2: Native Document Design Engine Additive Migration
-- This migration is completely additive and backward-compatible.
-- It is designed for review and MUST NOT be executed manually against production by the agent.

-- 1. Add additive columns to public.documents for native JSONB structures
ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS content JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS word_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS letterhead_id UUID REFERENCES public.letterheads(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS template_id TEXT;

-- Index the letterhead link for fast joins
CREATE INDEX IF NOT EXISTS idx_documents_letterhead_id ON public.documents(letterhead_id);

-- 2. Add table for custom/workspace-specific templates
CREATE TABLE IF NOT EXISTS public.document_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_system BOOLEAN DEFAULT false,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for document templates
ALTER TABLE public.document_templates ENABLE ROW LEVEL SECURITY;

-- Workspace member read policy
CREATE POLICY "Members read templates" ON public.document_templates
  FOR SELECT TO authenticated
  USING (public.is_workspace_member(workspace_id) OR is_system = true);

-- Workspace admin write policy
CREATE POLICY "Admins manage templates" ON public.document_templates
  FOR ALL TO authenticated
  USING (public.has_workspace_role(workspace_id, 'admin'));

-- Index workspace queries on templates
CREATE INDEX IF NOT EXISTS idx_document_templates_workspace ON public.document_templates(workspace_id);

-- 3. Add column to document_versions to support JSONB snapshots
ALTER TABLE public.document_versions
  ADD COLUMN IF NOT EXISTS content JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS word_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS letterhead_id UUID,
  ADD COLUMN IF NOT EXISTS label TEXT,
  ADD COLUMN IF NOT EXISTS change_summary TEXT;
