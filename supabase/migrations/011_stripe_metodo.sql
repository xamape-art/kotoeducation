-- ============================================================
-- Koto Education - Stripe como forma de pago
-- ============================================================
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard

ALTER TABLE public.income DROP CONSTRAINT IF EXISTS income_payment_method_check;
ALTER TABLE public.income ADD CONSTRAINT income_payment_method_check
  CHECK (payment_method IN ('cash', 'transfer', 'card', 'bizum', 'stripe'));

ALTER TABLE public.invoices DROP CONSTRAINT IF EXISTS invoices_payment_method_check;
ALTER TABLE public.invoices ADD CONSTRAINT invoices_payment_method_check
  CHECK (payment_method IN ('cash', 'transfer', 'card', 'bizum', 'stripe'));
