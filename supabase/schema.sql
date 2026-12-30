-- Run this SQL in your Supabase Dashboard -> SQL Editor

-- 1. Create the wishes table
create table if not exists public.wishes (
  id text primary key,
  name text not null,
  message text not null,
  photo_url text not null,
  created_at timestamptz not null default now()
);

-- 2. Enable Row Level Security (RLS)
alter table public.wishes enable row level security;

-- Allow anyone (User 1) to create a new wish without login
create policy "Anyone can create wishes"
on public.wishes
for insert
to anon
with check (true);

-- Allow anyone with the link ID (User 2) to read a wish
create policy "Anyone can read wishes"
on public.wishes
for select
to anon
using (true);

-- 3. Create public Storage bucket for uploaded photos
insert into storage.buckets (id, name, public)
values ('wish-photos', 'wish-photos', true)
on conflict (id) do nothing;

-- Allow anyone to upload a photo to the wish-photos bucket
create policy "Anyone can upload wish photos"
on storage.objects
for insert
to anon
with check (bucket_id = 'wish-photos');

-- Allow anyone to view wish photos
create policy "Public read access for wish photos"
on storage.objects
for select
to anon
using (bucket_id = 'wish-photos');
