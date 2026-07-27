-- Phase 3: RPC ACL Hardening and Optimistic Concurrency Functions
-- Define RPC methods for atomic saving and non-destructive version restoration

CREATE OR REPLACE FUNCTION public.save_structured_document(
  p_document_id UUID,
  p_expected_editor_version INTEGER,
  p_content JSONB,
  p_word_count INTEGER,
  p_sheet_count INTEGER,
  p_cell_count INTEGER,
  p_formula_count INTEGER,
  p_create_version BOOLEAN,
  p_version_title TEXT DEFAULT NULL,
  p_change_summary TEXT DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_version INTEGER;
  v_workspace_id UUID;
  v_next_version INTEGER;
BEGIN
  -- 1. Get current editor version and workspace id
  SELECT editor_version, workspace_id INTO v_current_version, v_workspace_id
  FROM public.documents
  WHERE id = p_document_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Document not found' USING ERRCODE = 'P0002';
  END IF;

  -- 2. Verify workspace permission (Must be at least 'member' to write)
  IF NOT public.has_workspace_role(v_workspace_id, 'member') THEN
    RAISE EXCEPTION 'Insufficient workspace permissions' USING ERRCODE = '42501';
  END IF;

  -- 3. Perform optimistic concurrency lock checks
  IF v_current_version != p_expected_editor_version THEN
    RAISE EXCEPTION 'Edit conflict: The document was modified by another editor. Please reload.' USING ERRCODE = '40001';
  END IF;

  -- 4. Increment the editor version
  v_next_version := v_current_version + 1;

  -- 5. Perform the document update
  UPDATE public.documents
  SET
    content = p_content,
    editor_version = v_next_version,
    word_count = p_word_count,
    sheet_count = p_sheet_count,
    cell_count = p_cell_count,
    formula_count = p_formula_count,
    last_saved_by = auth.uid(),
    updated_at = NOW()
  WHERE id = p_document_id;

  -- 6. Create historical milestone version snapshot if requested
  IF p_create_version THEN
    -- Fetch the next version number for snapshots
    SELECT COALESCE(MAX(version_number), 0) + 1 INTO v_next_version
    FROM public.document_versions
    WHERE document_id = p_document_id;

    INSERT INTO public.document_versions (
      document_id,
      version_number,
      file_url,
      content,
      sheet_count,
      cell_count,
      formula_count,
      label,
      change_summary,
      created_by
    ) VALUES (
      p_document_id,
      v_next_version,
      '', -- Required string column
      p_content,
      p_sheet_count,
      p_cell_count,
      p_formula_count,
      COALESCE(p_version_title, 'Milestone Snapshot'),
      p_change_summary,
      auth.uid()
    );
  END IF;

  RETURN v_next_version;
END;
$$;


CREATE OR REPLACE FUNCTION public.restore_structured_document_version(
  p_document_id UUID,
  p_version_id UUID,
  p_expected_editor_version INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_version INTEGER;
  v_workspace_id UUID;
  v_next_version INTEGER;
  v_snapshot_content JSONB;
  v_sheet_count INTEGER;
  v_cell_count INTEGER;
  v_formula_count INTEGER;
  v_word_count INTEGER;
BEGIN
  -- 1. Fetch current document details
  SELECT editor_version, workspace_id INTO v_current_version, v_workspace_id
  FROM public.documents
  WHERE id = p_document_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Document not found' USING ERRCODE = 'P0002';
  END IF;

  -- 2. Check permission: must be workspace administrator or document creator
  IF NOT public.has_workspace_role(v_workspace_id, 'admin') THEN
    RAISE EXCEPTION 'Only administrators can restore historical snapshots' USING ERRCODE = '42501';
  END IF;

  -- 3. Optimistic edit check
  IF v_current_version != p_expected_editor_version THEN
    RAISE EXCEPTION 'Edit conflict during restore.' USING ERRCODE = '40001';
  END IF;

  -- 4. Load snapshot contents
  SELECT content, sheet_count, cell_count, formula_count, COALESCE(word_count, 0)
  INTO v_snapshot_content, v_sheet_count, v_cell_count, v_formula_count, v_word_count
  FROM public.document_versions
  WHERE id = p_version_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Historical snapshot not found' USING ERRCODE = 'P0002';
  END IF;

  -- 5. Overwrite current document state securely using the existing save RPC logic (with increment version)
  v_next_version := v_current_version + 1;

  UPDATE public.documents
  SET
    content = v_snapshot_content,
    editor_version = v_next_version,
    sheet_count = v_sheet_count,
    cell_count = v_cell_count,
    formula_count = v_formula_count,
    word_count = v_word_count,
    last_saved_by = auth.uid(),
    updated_at = NOW()
  WHERE id = p_document_id;

  RETURN v_next_version;
END;
$$;
