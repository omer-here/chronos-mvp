-- Enable pgvector extension for embeddings
create extension if not exists vector;

-- Businesses (Tenants)
create table businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid references auth.users not null,
  api_key text unique default gen_random_uuid(), -- For external integration
  created_at timestamptz default now()
);

-- Enable RLS for Businesses
alter table businesses enable row level security;

-- Policy: Owners can only see their own business
create policy "Owners can view own business"
  on businesses for select
  using (auth.uid() = owner_id);

create policy "Owners can update own business"
  on businesses for update
  using (auth.uid() = owner_id);
  
create policy "Owners can insert own business"
  on businesses for insert
  with check (auth.uid() = owner_id);

-- Dynamic Data: Flexible Key-Value Store
create table business_attributes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references businesses on delete cascade not null,
  key text not null, -- e.g. "Opening Hours", "Is Manager In?"
  value text, -- e.g. "9AM - 5PM", "Yes"
  data_type text default 'text', -- 'text', 'list', 'boolean'
  last_updated timestamptz default now(),
  unique(business_id, key)
);

-- RLS for Attributes
alter table business_attributes enable row level security;

create policy "Owners can manage attributes"
  on business_attributes for all
  using (business_id in (select id from businesses where owner_id = auth.uid()));

-- Public read access for Attributes (needed for Chat/Widget)
-- Note: You might want to restrict this to 'public' keys only in V2
create policy "Public can read attributes"
  on business_attributes for select
  using (true);

-- Static Data: Knowledge Base (PDFs/Docs)
create table documents (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references businesses on delete cascade not null,
  filename text not null,
  file_hash text,
  embedding_provider text default 'google',
  status text default 'pending', -- pending, indexing, active, error
  created_at timestamptz default now()
);

create index documents_business_file_hash_idx
  on documents (business_id, filename, file_hash);

-- RLS for Documents
alter table documents enable row level security;

create policy "Owners can manage documents"
  on documents for all
  using (business_id in (select id from businesses where owner_id = auth.uid()));

-- Vectors (Document Sections)
create table document_sections (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references documents on delete cascade not null,
  business_id uuid references businesses on delete cascade,
  content text not null,
  content_hash text,
  page_number int,
  section_title text,
  chunk_index int,
  embedding_provider text default 'google',
  embedding vector(768) -- Gemini Dimension
);

create index document_sections_business_idx
  on document_sections (business_id);

create index document_sections_content_hash_idx
  on document_sections (document_id, content_hash);

-- RLS for Sections
alter table document_sections enable row level security;

create policy "Owners can manage sections"
  on document_sections for all
  using (document_id in (select id from documents where business_id in (select id from businesses where owner_id = auth.uid())));

-- Function to search documents
create or replace function match_document_sections (
  query_embedding vector(768),
  match_threshold float,
  match_count int,
  filter_business_id uuid
)
returns table (
  id uuid,
  content text,
  filename text,
  page_number int,
  section_title text,
  similarity float
)
language plpgsql
as $$
begin
  return query(
    select
      document_sections.id,
      document_sections.content,
      documents.filename,
      document_sections.page_number,
      document_sections.section_title,
      1 - (document_sections.embedding <=> query_embedding) as similarity
    from document_sections
    join documents on documents.id = document_sections.document_id
    where 1 - (document_sections.embedding <=> query_embedding) > match_threshold
    and documents.business_id = filter_business_id
    order by document_sections.embedding <=> query_embedding
    limit match_count
  );
end;
$$;
