-- Reach per cost line (households, hectares, animals in Phase 1 and Phase 2) from the ten
-- per-landscape "Live Google Sheets", matched on S. No and checked against the Phase 1 sheet
-- when the snapshot is read. Snapshots taken before this column existed have none.
ALTER TABLE "cat".phase1_snapshots ADD COLUMN IF NOT EXISTS reach jsonb;
