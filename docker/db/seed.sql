-- Lab seed: only a small sample table, so the Dynamic Secret's temporary user has something to read.
-- Run (optional, safe twice): docker/db/seed.sh
CREATE TABLE IF NOT EXISTS public.lab_items (id serial PRIMARY KEY, name text NOT NULL);
INSERT INTO public.lab_items (name) SELECT 'sample-' || g FROM generate_series(1,3) g
  WHERE NOT EXISTS (SELECT 1 FROM public.lab_items);
