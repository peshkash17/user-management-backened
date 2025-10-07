-- Supabase Vector Store Setup for LangChain
-- Run this in your Supabase SQL Editor

-- Enable the vector extension
create extension if not exists vector;

-- Create the documents table for vector storage
create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  embedding vector(1536) not null -- OpenAI embeddings are 1536 dimensions
);

-- Create an index for faster similarity search
create index if not exists documents_embedding_idx 
on documents using ivfflat (embedding vector_cosine_ops)
with (lists = 100);

-- Create the match_documents function for similarity search
create or replace function match_documents (
  query_embedding vector(1536),
  match_threshold float default 0.78,
  match_count int default 10
) returns table (
  id uuid,
  content text,
  metadata jsonb,
  similarity float
)
language sql stable
as $$
  select
    documents.id,
    documents.content,
    documents.metadata,
    1 - (documents.embedding <=> query_embedding) as similarity
  from documents
  where 1 - (documents.embedding <=> query_embedding) > match_threshold
  order by documents.embedding <=> query_embedding
  limit match_count;
$$;

-- Grant necessary permissions (adjust based on your RLS policies)
grant usage on schema public to anon, authenticated;
grant all on table documents to anon, authenticated;
grant execute on function match_documents to anon, authenticated;