-- CANDIDATE HOLD. Apply only to an isolated reconstructed candidate database.
-- No grants, no access policies, no production application. Named tables only.
ALTER TABLE public.review_item ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_item FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.review_item FROM PUBLIC;
