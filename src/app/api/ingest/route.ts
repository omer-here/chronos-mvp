import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY || '')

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
        const buffer = Buffer.from(arrayBuffer)
        // pdf-parse is a CommonJS module, use require
        const pdf = require('pdf-parse')
        let data;
        try {
            // Disable rendering to avoid canvas dependency
            data = await pdf(buffer, {
                max: 0, // Parse all pages
                version: 'v1.10.100' // Try a more compatible version string if default fails
            })
        } catch (pdfError: any) {
            console.error('PDF Parse Specific Error:', pdfError)
            throw new Error(`PDF Parsing Failed: ${pdfError.message}`)
        }
        const text = data.text
        console.log('Extracted text length:', text.length)
        console.log('Business ID:', businessId)

        // 4. Create Document Record
        const { data: doc, error: docError } = await supabase.from('documents').insert({
            business_id: businessId,
            filename: file.name,
            status: 'indexing'
        }).select().single()

        if (docError) throw docError

        // 5. Chunking (Simple Split by Paragraphs for MVP)
        // In prod, use RecursiveCharacterTextSplitter from Langchain
        const chunks = text.split(/\n\s*\n/).filter((c: string) => c.length > 50)
        console.log('Number of chunks created:', chunks.length)

        // 6. Generate Embeddings & Store
        const model = genAI.getGenerativeModel({ model: "text-embedding-004" });

        const sectionsToInsert: Array<{
            document_id: string
            content: string
            embedding: number[]
        }> = []

        // Batch processing could be added here
        for (const chunk of chunks) {
            const result = await model.embedContent(chunk)
            const embedding = result.embedding.values as number[]

            sectionsToInsert.push({
                document_id: doc.id,
                content: chunk,
                embedding: embedding
            })
        }

        if (sectionsToInsert.length > 0) {
            const { error: vecError } = await supabase.from('document_sections').insert(sectionsToInsert)
            if (vecError) throw vecError
        }

        // Update Status
        const { error: updateError } = await supabase
            .from('documents')
            .update({ status: 'active' })
            .eq('id', doc.id)

        if (updateError) throw updateError

        return NextResponse.json({ success: true, chunks: sectionsToInsert.length })

    } catch (error: any) {
        console.error('Ingest Error:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
