-- ============================================================
-- Koto Education - Copias de seguridad guardadas en el panel
-- ============================================================
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard
--
-- Manual and nightly copies are stored as JSON files in a private bucket
-- ("copias") and listed in public.backups. They can be restored from the
-- panel with public.restore_backup_tables(), all at once or by sections.

-- Private bucket: only the server (service role) reads and writes it
INSERT INTO storage.buckets (id, name, public)
VALUES ('copias', 'copias', false)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.backups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  kind text NOT NULL CHECK (kind IN ('auto', 'manual', 'pre_restore')),
  note text,
  path text NOT NULL UNIQUE,
  size integer NOT NULL DEFAULT 0,
  counts jsonb NOT NULL DEFAULT '{}',   -- { "clients": 45, "invoices": 12, ... }
  created_by text
);

CREATE INDEX IF NOT EXISTS backups_created_at_idx ON public.backups (created_at DESC);

ALTER TABLE public.backups ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin only - backups" ON public.backups;
CREATE POLICY "Admin only - backups" ON public.backups FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Restores the given tables from a backup in ONE transaction: if anything fails, nothing changes.
-- Rows are inserted or updated by id; rows created after the backup are left alone.
-- `tables` must come parents first, so foreign keys are satisfied.
CREATE OR REPLACE FUNCTION public.restore_backup_tables(payload jsonb, tables text[])
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  t text;
  src_rows jsonb;
  cols text;
  upd text;
  has_identity boolean;
  done jsonb := '{}';
BEGIN
  FOREACH t IN ARRAY tables LOOP
    IF t = 'backups' THEN CONTINUE; END IF;
    src_rows := payload -> t;
    IF src_rows IS NULL OR jsonb_typeof(src_rows) <> 'array' OR jsonb_array_length(src_rows) = 0 THEN CONTINUE; END IF;

    -- Columns that exist now and are in the backup (generated ones can't be written)
    SELECT
      string_agg(quote_ident(c.column_name), ', ' ORDER BY c.ordinal_position),
      string_agg(format('%1$I = excluded.%1$I', c.column_name), ', ' ORDER BY c.ordinal_position)
        FILTER (WHERE c.column_name <> 'id' AND c.is_identity = 'NO'),
      bool_or(c.is_identity = 'YES')
    INTO cols, upd, has_identity
    FROM information_schema.columns c
    WHERE c.table_schema = 'public'
      AND c.table_name = t
      AND c.is_generated = 'NEVER'
      AND c.column_name IN (SELECT jsonb_object_keys(src_rows -> 0));

    IF cols IS NULL THEN CONTINUE; END IF;

    EXECUTE format(
      'INSERT INTO public.%1$I (%2$s) %3$s SELECT %2$s FROM jsonb_populate_recordset(null::public.%1$I, $1) ON CONFLICT (id) DO %4$s',
      t,
      cols,
      CASE WHEN has_identity THEN 'OVERRIDING SYSTEM VALUE' ELSE '' END,
      CASE WHEN upd IS NULL THEN 'NOTHING' ELSE 'UPDATE SET ' || upd END
    ) USING src_rows;

    done := done || jsonb_build_object(t, jsonb_array_length(src_rows));
  END LOOP;
  RETURN done;
END;
$$;

-- Only the server may run it
REVOKE ALL ON FUNCTION public.restore_backup_tables(jsonb, text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.restore_backup_tables(jsonb, text[]) TO service_role;
