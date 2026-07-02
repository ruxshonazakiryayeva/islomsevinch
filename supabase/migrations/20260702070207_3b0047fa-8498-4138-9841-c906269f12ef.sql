
CREATE TABLE public.rsvps (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  guest_name TEXT NOT NULL,
  guests_count INT NOT NULL DEFAULT 1,
  attending BOOLEAN NOT NULL,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.rsvps TO anon, authenticated;
GRANT ALL ON public.rsvps TO service_role;
ALTER TABLE public.rsvps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can insert rsvps" ON public.rsvps FOR INSERT TO anon, authenticated WITH CHECK (
  length(guest_name) BETWEEN 1 AND 100
  AND guests_count BETWEEN 1 AND 10
  AND (comment IS NULL OR length(comment) <= 500)
);
CREATE POLICY "Anyone can view rsvps" ON public.rsvps FOR SELECT TO anon, authenticated USING (true);
ALTER PUBLICATION supabase_realtime ADD TABLE public.rsvps;
