-- ============================================================
-- Koto Education - Citas incluidas en cada factura
-- ============================================================
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard
--
-- Links an invoice to the appointments it bills, so an appointment can't be
-- charged both from the calendar and through its invoice.
-- An appointment can be in one invoice at most.

CREATE TABLE IF NOT EXISTS public.invoice_appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz DEFAULT now(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  appointment_id uuid NOT NULL UNIQUE REFERENCES public.appointments(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS invoice_appointments_invoice_idx ON public.invoice_appointments (invoice_id);

ALTER TABLE public.invoice_appointments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin only - invoice_appointments" ON public.invoice_appointments;
CREATE POLICY "Admin only - invoice_appointments" ON public.invoice_appointments FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
