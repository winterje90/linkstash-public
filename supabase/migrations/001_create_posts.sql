-- Enable required extensions
create extension if not exists vector;
create extension if not exists pg_trgm;

-- Create posts table
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  linkedin_url text unique not null,
  author_name text not null default '',
  post_text text not null default '',
  links text[] default '{}',
  summary text default '',
  tags text[] default '{}',
  category text default '',
  notes text default '',
  is_starred boolean default false,
  embedding vector(1536),
  created_at timestamptz default now()
);

-- GIN index on tags for @> containment queries
create index if not exists idx_posts_tags on posts using gin (tags);

-- GIN index on post_text with pg_trgm for full-text search
create index if not exists idx_posts_text_trgm on posts using gin (post_text gin_trgm_ops);

-- GIN index on summary with pg_trgm
create index if not exists idx_posts_summary_trgm on posts using gin (summary gin_trgm_ops);

-- HNSW index on embedding for vector similarity search
create index if not exists idx_posts_embedding on posts using hnsw (embedding vector_cosine_ops);

-- RLS: disable for now (single-user app, using service role key)
alter table posts enable row level security;

create policy "Allow all access" on posts
  for all
  using (true)
  with check (true);

-- Function for vector similarity search
create or replace function match_posts(
  query_embedding text,
  match_threshold float default 0.3,
  match_count int default 10
)
returns table (
  id uuid,
  linkedin_url text,
  author_name text,
  post_text text,
  summary text,
  tags text[],
  similarity float
)
language plpgsql
as $$
begin
  return query
  select
    p.id,
    p.linkedin_url,
    p.author_name,
    p.post_text,
    p.summary,
    p.tags,
    1 - (p.embedding <=> query_embedding::vector) as similarity
  from posts p
  where p.embedding is not null
    and 1 - (p.embedding <=> query_embedding::vector) > match_threshold
  order by p.embedding <=> query_embedding::vector
  limit match_count;
end;
$$;
