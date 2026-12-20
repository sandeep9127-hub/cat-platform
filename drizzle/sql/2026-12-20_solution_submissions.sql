-- Contributed solutions: submissions queue + photos on fact sheets.
-- The app also creates these on first use (CREATE ... IF NOT EXISTS), so applying this by hand is optional.
CREATE TABLE IF NOT EXISTS "cat".solution_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status text NOT NULL DEFAULT 'pending',
  payload jsonb NOT NULL,
  contributor jsonb NOT NULL,
  verification jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  decided_by text,
  fact_sheet_slug text,
  reject_reason text
);
ALTER TABLE "cat".solution_factsheets ADD COLUMN IF NOT EXISTS images jsonb NOT NULL DEFAULT '[]'::jsonb;
