-- DriveLog Multi-School (Multi-Tenant) Schema Migration

CREATE TABLE IF NOT EXISTS public.schools (
  id UUID PRIMARY KEY,
  school_name TEXT NOT NULL,
  school_slug TEXT NOT NULL UNIQUE,
  owner_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  address TEXT NOT NULL,
  city_area TEXT NOT NULL,
  district TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  rto_registration_no TEXT NOT NULL,
  gstin TEXT,
  documents JSONB NOT NULL DEFAULT '{}'::jsonb,
  office_username TEXT,
  office_password_hash TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PENDING_REVIEW')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_schools_slug ON public.schools(school_slug);
CREATE INDEX IF NOT EXISTS idx_schools_state ON public.schools(state);
CREATE INDEX IF NOT EXISTS idx_schools_city_area ON public.schools(city_area);

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id),
  ADD COLUMN IF NOT EXISTS school_name TEXT;

CREATE INDEX IF NOT EXISTS idx_users_school_id ON public.users(school_id);

ALTER TABLE public.driveflow_app_state
  ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id);
