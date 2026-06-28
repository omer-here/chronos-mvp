import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createDocumentChunks } from '@/lib/ai/chunking'
import { generateEmbeddings, getEmbeddingProviderName, hashContent } from '@/lib/ai/embeddings'

export async function POST(request: NextRequest) {
    const supabase = await createClient()

    // 1. Auth Check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 2. Get Business ID for this User
    const { data: business, error: businessError } = await supabase
        .from('businesses')
        .select('id')
        .eq('owner_id', user.id)
        .single()

    // Ignore error if business doesn't exist (we'll create it below)
    if (businessError && businessError.code !== 'PGRST116') {
        return NextResponse.json({ error: businessError.message }, { status: 500 })
    }

    // Auto-create business if not exists (Onboarding logic inline)
    let businessId = business?.id
    if (!businessId) {
        const { data: newBusiness, error: createError } = await supabase.from('businesses').insert({
            name: 'My Business', // Default name, user can change later
            owner_id: user.id
        }).select().single()

        if (createError) return NextResponse.json({ error: createError.message }, { status: 500 })
        businessId = newBusiness.id
    }

    // 3. Process File
    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
        return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
    }

    // Validate file type
    if (!file.name.toLowerCase().endsWith('.pdf')) {
        return NextResponse.json({ error: 'Only PDF files are supported' }, { status: 400 })
    }

    try {
        const arrayBuffer = await file.arrayBuffer()
        const fileHash = hashContent(`${file.name}:${arrayBuffer.byteLength}:${Buffer.from(arrayBuffer).toString('base64')}`)

        // Use unpdf for serverless-friendly PDF parsing
        // unpdf requires Uint8Array, not Buffer
        const { extractText } = await import('unpdf')
        const { text } = await extractText(new Uint8Array(arrayBuffer), { mergePages: false })
        const pages = Array.isArray(text)
            ? text.map((pageText: string, index: number) => ({ pageNumber: index + 1, text: pageText }))
            : [{ pageNumber: 1, text }]

        console.log('Extracted pages:', pages.length)
        console.log('Business ID:', businessId)

        const existingDocument = await supabase
            .from('documents')
            .select('id, status')
            .eq('business_id', businessId)
            .eq('filename', file.name)
            .eq('file_hash', fileHash)
            .maybeSingle()

        if (!existingDocument.error && existingDocument.data?.status === 'active') {
            return NextResponse.json({
                success: true,
                skipped: true,
                reason: 'Document content is unchanged.',
            })
        }

        // 4. Create Document Record
        let { data: doc, error: docError } = await supabase.from('documents').insert({
            business_id: businessId,
            filename: file.name,
            status: 'indexing',
            file_hash: fileHash,
            embedding_provider: getEmbeddingProviderName(),
        }).select().single()

        if (docError) {
            const fallback = await supabase.from('documents').insert({
                business_id: businessId,
                filename: file.name,
                status: 'indexing'
            }).select().single()

            doc = fallback.data
            docError = fallback.error
        }

        if (docError) throw docError

        // 5. Chunk by page, headings, and bounded character windows.
        const chunks = createDocumentChunks(pages)
        console.log('Number of chunks created:', chunks.length)

        if (chunks.length === 0) {
            await supabase.from('documents').update({ status: 'error' }).eq('id', doc.id)
            return NextResponse.json({ error: 'No usable text found in PDF.' }, { status: 400 })
        }

        // 6. Generate Embeddings & Store
        const embeddings = await generateEmbeddings(chunks.map((chunk) => chunk.content))

        const sectionsToInsert = chunks.map((chunk, index) => ({
            document_id: doc.id,
            business_id: businessId,
            content: chunk.content,
            embedding: embeddings[index],
            content_hash: chunk.contentHash,
            page_number: chunk.pageNumber,
            section_title: chunk.sectionTitle,
            chunk_index: chunk.chunkIndex,
            embedding_provider: getEmbeddingProviderName(),
        }))

        const legacySectionsToInsert = sectionsToInsert.map((section) => ({
            document_id: section.document_id,
            content: section.content,
            embedding: section.embedding,
        }))

        if (sectionsToInsert.length > 0) {
            const { error: vecError } = await supabase.from('document_sections').insert(sectionsToInsert)
            if (vecError) {
                const { error: legacyVecError } = await supabase.from('document_sections').insert(legacySectionsToInsert)
                if (legacyVecError) throw legacyVecError
            }
        }

        // Update Status
        const { error: updateError } = await supabase
            .from('documents')
            .update({ status: 'active' })
            .eq('id', doc.id)

        if (updateError) throw updateError

        return NextResponse.json({ success: true, chunks: sectionsToInsert.length })

    } catch (error: unknown) {
        console.error('Ingest Error:', error)
        const message = error instanceof Error ? error.message : 'Unknown ingest error'
        return NextResponse.json({ error: message }, { status: 500 })
    }
}
