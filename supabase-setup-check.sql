-- Quick Supabase Setup Check
-- Run this in Supabase SQL Editor to verify your setup

-- Check if vector extension is enabled
SELECT * FROM pg_extension WHERE extname = 'vector';

-- Check if documents table exists
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' AND table_name = 'documents';

-- Check if match_documents function exists
SELECT routine_name FROM information_schema.routines 
WHERE routine_schema = 'public' AND routine_name = 'match_documents';

-- Count documents in the table
SELECT COUNT(*) as document_count FROM documents;

-- Sample documents with metadata
SELECT id, LEFT(content, 100) as content_preview, metadata 
FROM documents 
LIMIT 3;