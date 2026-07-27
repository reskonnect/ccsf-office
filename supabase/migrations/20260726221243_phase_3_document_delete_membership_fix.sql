-- Phase 3: Document Delete Membership Fix
-- Ensure RLS allows document deletion only for creators or workspace administrators

DROP POLICY IF EXISTS "Members delete documents" ON public.documents;

CREATE POLICY "Members delete own documents" ON public.documents
  FOR DELETE TO authenticated
  USING (
    created_by = auth.uid()
    OR public.has_workspace_role(workspace_id, 'admin')
  );
