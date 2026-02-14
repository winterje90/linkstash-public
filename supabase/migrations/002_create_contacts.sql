-- Create contacts table
create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  linkedin_url text unique not null,
  name text not null default '',
  headline text default '',
  profile_photo_url text default '',
  company text default '',
  role text default '',
  location text default '',
  about text default '',
  notes text default '',
  tags text[] default '{}',
  category text default '',
  is_starred boolean default false,
  embedding vector(1536),
  created_at timestamptz default now()
);

-- Create work_history table
create table if not exists work_history (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references contacts(id) on delete cascade,
  company_name text default '',
  role_title text default '',
  date_range text default '',
  company_type text default '',
  company_size text,
  "order" int default 0
);

-- Indexes for contacts
create index if not exists idx_contacts_tags on contacts using gin (tags);
create index if not exists idx_contacts_name_trgm on contacts using gin (name gin_trgm_ops);
create index if not exists idx_contacts_headline_trgm on contacts using gin (headline gin_trgm_ops);
create index if not exists idx_contacts_about_trgm on contacts using gin (about gin_trgm_ops);
create index if not exists idx_contacts_embedding on contacts using hnsw (embedding vector_cosine_ops);

-- Index for work_history lookups
create index if not exists idx_work_history_contact_id on work_history (contact_id);

-- RLS: same single-user policy as posts
alter table contacts enable row level security;
create policy "Allow all access" on contacts
  for all
  using (true)
  with check (true);

alter table work_history enable row level security;
create policy "Allow all access" on work_history
  for all
  using (true)
  with check (true);

-- Vector similarity search for contacts
create or replace function match_contacts(
  query_embedding text,
  match_threshold float default 0.3,
  match_count int default 10
)
returns table (
  id uuid,
  linkedin_url text,
  name text,
  headline text,
  company text,
  role text,
  about text,
  notes text,
  tags text[],
  similarity float
)
language plpgsql
as $$
begin
  return query
  select
    c.id,
    c.linkedin_url,
    c.name,
    c.headline,
    c.company,
    c.role,
    c.about,
    c.notes,
    c.tags,
    1 - (c.embedding <=> query_embedding::vector) as similarity
  from contacts c
  where c.embedding is not null
    and 1 - (c.embedding <=> query_embedding::vector) > match_threshold
  order by c.embedding <=> query_embedding::vector
  limit match_count;
end;
$$;
