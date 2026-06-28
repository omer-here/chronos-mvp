import { z } from 'zod'
import { tool } from 'ai'
import { createClient } from '@/lib/supabase/server'
import { generateEmbedding, getEmbeddingProviderName } from './embeddings'

type KnowledgeChunk = {
    content: string
    filename?: string | null
    page_number?: number | null
    section_title?: string | null
    similarity: number
}

export const getTools = (businessId: string) => {
    console.log('--- getTools Factory Called ---')
    console.log('Business ID in Factory:', businessId)
    return {
        searchKnowledgeBase: tool({
            description: 'Search the business knowledge base (PDFs/Docs) for specific information. Use this to answer questions about policies, history, or detailed content.',
            parameters: z.object({
                query: z.string().describe('The search query to find relevant information.'),
            }),
            execute: async ({ query }: { query: string }) => {
                const supabase = await createClient()

                // 1. Generate Embedding
                const embedding = await generateEmbedding(query)

                // 2. Search Vectors
                const { data: chunks, error } = await supabase.rpc('match_document_sections', {
                    query_embedding: embedding,
                    match_threshold: Number(process.env.KNOWLEDGE_MATCH_THRESHOLD || 0.45),
                    match_count: Number(process.env.KNOWLEDGE_MATCH_COUNT || 8),
                    filter_business_id: businessId
                })

                if (error) {
                    console.error('Vector Search Error:', error)
                    return "Error searching knowledge base."
                }

                if (!chunks || chunks.length === 0) {
                    return `No relevant information found in the knowledge base using ${getEmbeddingProviderName()} embeddings.`
                }

                // 3. Return Context
                return (chunks as KnowledgeChunk[]).map((c, index) => {
                    const source = [
                        c.filename,
                        c.page_number ? `page ${c.page_number}` : null,
                        c.section_title
                    ].filter(Boolean).join(', ')

                    return `Result ${index + 1}${source ? ` (${source})` : ''} [similarity: ${Number(c.similarity).toFixed(3)}]\n${c.content}`
                }).join('\n\n')
            },
        }),

        getBusinessAttributes: tool({
            description: 'Get real-time dynamic attributes about the business, such as opening hours, wifi passwords, availability, or status.',
            parameters: z.object({
                key: z.string().describe('The attribute key to search for (e.g., "Hours", "Wifi", "Status"). Partial matches work.'),
            }),
            execute: async ({ key }: { key: string }) => {
                const supabase = await createClient()

                // Simple ilike search for MVP
                const { data: attrs } = await supabase
                    .from('business_attributes')
                    .select('key, value')
                    .eq('business_id', businessId)
                    .ilike('key', `%${key}%`)
                    .limit(5)

                if (!attrs || attrs.length === 0) {
                    // Fallback: Get all attributes if specific search fails to give context
                    const { data: allAttrs } = await supabase.from('business_attributes').select('key, value').eq('business_id', businessId).limit(20)
                    const known = allAttrs?.map(a => `${a.key}: ${a.value}`).join('\n')
                    return known
                        ? `The "${key}" attribute is not set. Other known attributes:\n${known}`
                        : `The "${key}" attribute is not set, and this business has no known attributes.`
                }

                return attrs.map(a => `${a.key}: ${a.value}`).join('\n')
            }
        })
    }
}
