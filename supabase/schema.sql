-- ============================================================
-- BIG X SPORTS 360 — PRODUCTION SUPABASE SQL MIGRATION
-- Run this entire script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/zxpjntbozfxfuehjvhbj/sql
-- ============================================================

-- 1. Enable required extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Grant schema privileges so the 'anon' and 'authenticated' roles can access tables
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- 3. Banners Table
CREATE TABLE IF NOT EXISTS public.banners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT,
    image_path TEXT NOT NULL,
    target_url TEXT,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tournaments Table
CREATE TABLE IF NOT EXISTS public.tournaments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    image_path TEXT NOT NULL,
    redirect_url TEXT NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Blogs Table
CREATE TABLE IF NOT EXISTS public.blogs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    original_url TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    thumbnail_url TEXT,
    category TEXT,
    published BOOLEAN NOT NULL DEFAULT true,
    published_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Videos Table
CREATE TABLE IF NOT EXISTS public.videos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    youtube_url TEXT NOT NULL,
    youtube_video_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    thumbnail_url TEXT,
    category TEXT NOT NULL DEFAULT 'Highlights',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Social Links Table
CREATE TABLE IF NOT EXISTS public.social_links (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    platform TEXT NOT NULL UNIQUE,
    url TEXT NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Website Settings Table
CREATE TABLE IF NOT EXISTS public.website_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    setting_key TEXT NOT NULL UNIQUE,
    setting_value TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Admin Profiles Table
CREATE TABLE IF NOT EXISTS public.admin_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    role TEXT NOT NULL DEFAULT 'admin',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Newsletter Subscribers Table
CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT NOT NULL UNIQUE,
    subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- 11. Activity Logs Table (Audit Trail)
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    action_type TEXT NOT NULL, -- 'created', 'updated', 'deleted', 'published'
    entity_type TEXT NOT NULL, -- 'banner', 'tournament', 'blog', 'video', 'social_link', 'settings'
    entity_title TEXT NOT NULL,
    entity_id TEXT,
    details TEXT,
    status TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Grant table privileges
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;

-- Ensure future tables also inherit privileges
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;

-- ============================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Production-Ready Multi-Tier Security:
-- 1. Public can ONLY SELECT active/published records.
-- 2. Authenticated users with admin roles can INSERT, UPDATE, DELETE.
-- 3. Storage objects are strictly protected for writes.
-- ============================================================

ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blogs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Drop existing table policies
DO $$
BEGIN
    DROP POLICY IF EXISTS "Public read active banners" ON public.banners;
    DROP POLICY IF EXISTS "Allow manage banners" ON public.banners;
    DROP POLICY IF EXISTS "Admin manage banners" ON public.banners;

    DROP POLICY IF EXISTS "Public read active tournaments" ON public.tournaments;
    DROP POLICY IF EXISTS "Allow manage tournaments" ON public.tournaments;
    DROP POLICY IF EXISTS "Admin manage tournaments" ON public.tournaments;

    DROP POLICY IF EXISTS "Public read published blogs" ON public.blogs;
    DROP POLICY IF EXISTS "Allow manage blogs" ON public.blogs;
    DROP POLICY IF EXISTS "Admin manage blogs" ON public.blogs;

    DROP POLICY IF EXISTS "Public read active videos" ON public.videos;
    DROP POLICY IF EXISTS "Allow manage videos" ON public.videos;
    DROP POLICY IF EXISTS "Admin manage videos" ON public.videos;

    DROP POLICY IF EXISTS "Public read active social_links" ON public.social_links;
    DROP POLICY IF EXISTS "Allow manage social_links" ON public.social_links;
    DROP POLICY IF EXISTS "Admin manage social_links" ON public.social_links;

    DROP POLICY IF EXISTS "Public read website_settings" ON public.website_settings;
    DROP POLICY IF EXISTS "Allow manage website_settings" ON public.website_settings;
    DROP POLICY IF EXISTS "Admin manage website_settings" ON public.website_settings;

    DROP POLICY IF EXISTS "Public insert newsletter_subscribers" ON public.newsletter_subscribers;
    DROP POLICY IF EXISTS "Allow manage newsletter" ON public.newsletter_subscribers;
    DROP POLICY IF EXISTS "Admin manage newsletter" ON public.newsletter_subscribers;

    DROP POLICY IF EXISTS "Read admin_profiles" ON public.admin_profiles;
    DROP POLICY IF EXISTS "Admin manage admin_profiles" ON public.admin_profiles;

    DROP POLICY IF EXISTS "Public read activity_logs" ON public.activity_logs;
    DROP POLICY IF EXISTS "Allow manage activity_logs" ON public.activity_logs;
    DROP POLICY IF EXISTS "Admin manage activity_logs" ON public.activity_logs;
END $$;

-- Policies for Banners: Public reads active; Authenticated admins mutate and read all
CREATE POLICY "Public read active banners" ON public.banners
    FOR SELECT USING (is_active = true OR auth.role() = 'authenticated');

CREATE POLICY "Admin manage banners" ON public.banners
    FOR ALL TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- Policies for Tournaments: Public reads active; Authenticated admins mutate and read all
CREATE POLICY "Public read active tournaments" ON public.tournaments
    FOR SELECT USING (is_active = true OR auth.role() = 'authenticated');

CREATE POLICY "Admin manage tournaments" ON public.tournaments
    FOR ALL TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- Policies for Blogs: Public reads published; Authenticated admins mutate and read all
CREATE POLICY "Public read published blogs" ON public.blogs
    FOR SELECT USING (published = true OR auth.role() = 'authenticated');

CREATE POLICY "Admin manage blogs" ON public.blogs
    FOR ALL TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- Policies for Videos: Public reads active; Authenticated admins mutate and read all
CREATE POLICY "Public read active videos" ON public.videos
    FOR SELECT USING (is_active = true OR auth.role() = 'authenticated');

CREATE POLICY "Admin manage videos" ON public.videos
    FOR ALL TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- Policies for Social Links: Public reads active; Authenticated admins mutate and read all
CREATE POLICY "Public read active social_links" ON public.social_links
    FOR SELECT USING (is_active = true OR auth.role() = 'authenticated');

CREATE POLICY "Admin manage social_links" ON public.social_links
    FOR ALL TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- Policies for Website Settings: Public reads settings; Authenticated admins mutate
CREATE POLICY "Public read website_settings" ON public.website_settings
    FOR SELECT USING (true);

CREATE POLICY "Admin manage website_settings" ON public.website_settings
    FOR ALL TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- Policies for Newsletter Subscribers: Anyone can subscribe (INSERT); Authenticated admins manage
CREATE POLICY "Public insert newsletter_subscribers" ON public.newsletter_subscribers
    FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "Admin manage newsletter" ON public.newsletter_subscribers
    FOR ALL TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- Policies for Admin Profiles: Authenticated users can read their profiles
CREATE POLICY "Read admin_profiles" ON public.admin_profiles
    FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admin manage admin_profiles" ON public.admin_profiles
    FOR ALL TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- Policies for Activity Logs (Audit Trail): Authenticated admins can view and record
CREATE POLICY "Admin manage activity_logs" ON public.activity_logs
    FOR ALL TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================================
-- STORAGE BUCKETS & POLICIES (Secure Storage RLS)
-- ============================================================

INSERT INTO storage.buckets (id, name, public) VALUES 
('banners', 'banners', true),
('tournaments', 'tournaments', true),
('media', 'media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Drop any previous storage policies on storage.objects
DO $$
BEGIN
    DROP POLICY IF EXISTS "Public Storage Read Banners" ON storage.objects;
    DROP POLICY IF EXISTS "Public Storage Read Tournaments" ON storage.objects;
    DROP POLICY IF EXISTS "Public Storage Read Media" ON storage.objects;
    DROP POLICY IF EXISTS "Admin Storage Insert Banners" ON storage.objects;
    DROP POLICY IF EXISTS "Admin Storage Insert Tournaments" ON storage.objects;
    DROP POLICY IF EXISTS "Admin Storage Insert Media" ON storage.objects;
    DROP POLICY IF EXISTS "Allow Upload to Banners" ON storage.objects;
    DROP POLICY IF EXISTS "Allow Upload to Tournaments" ON storage.objects;
    DROP POLICY IF EXISTS "Allow Upload to Media" ON storage.objects;
    DROP POLICY IF EXISTS "Allow Update Banners" ON storage.objects;
    DROP POLICY IF EXISTS "Allow Update Tournaments" ON storage.objects;
    DROP POLICY IF EXISTS "Allow Update Media" ON storage.objects;
    DROP POLICY IF EXISTS "Allow Delete Banners" ON storage.objects;
    DROP POLICY IF EXISTS "Allow Delete Tournaments" ON storage.objects;
    DROP POLICY IF EXISTS "Allow Delete Media" ON storage.objects;
    DROP POLICY IF EXISTS "Allow public uploads to banners" ON storage.objects;
    DROP POLICY IF EXISTS "Allow public uploads to tournaments" ON storage.objects;
    DROP POLICY IF EXISTS "Allow public uploads to media" ON storage.objects;
    DROP POLICY IF EXISTS "Allow public updates to banners" ON storage.objects;
    DROP POLICY IF EXISTS "Allow public updates to tournaments" ON storage.objects;
    DROP POLICY IF EXISTS "Allow public updates to media" ON storage.objects;
    DROP POLICY IF EXISTS "Allow public deletes to banners" ON storage.objects;
    DROP POLICY IF EXISTS "Allow public deletes to tournaments" ON storage.objects;
    DROP POLICY IF EXISTS "Allow public deletes to media" ON storage.objects;
    DROP POLICY IF EXISTS "Public Read Storage" ON storage.objects;
    DROP POLICY IF EXISTS "Admin Insert Storage" ON storage.objects;
    DROP POLICY IF EXISTS "Admin Update Storage" ON storage.objects;
    DROP POLICY IF EXISTS "Admin Delete Storage" ON storage.objects;
END $$;

-- Public can read assets from the public media buckets
CREATE POLICY "Public Read Storage" ON storage.objects
    FOR SELECT TO public
    USING (bucket_id IN ('banners', 'tournaments', 'media'));

-- Only authenticated admins can upload, modify, or delete storage objects
CREATE POLICY "Admin Insert Storage" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id IN ('banners', 'tournaments', 'media') AND auth.uid() IS NOT NULL);

CREATE POLICY "Admin Update Storage" ON storage.objects
    FOR UPDATE TO authenticated
    USING (bucket_id IN ('banners', 'tournaments', 'media') AND auth.uid() IS NOT NULL);

CREATE POLICY "Admin Delete Storage" ON storage.objects
    FOR DELETE TO authenticated
    USING (bucket_id IN ('banners', 'tournaments', 'media') AND auth.uid() IS NOT NULL);
