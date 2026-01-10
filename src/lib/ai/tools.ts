import { z } from 'zod'
import { tool } from 'ai'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { createClient } from '@/lib/supabase/server'

// Initialize Gemini for Embeddings
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY || '')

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
                const model = genAI.getGenerativeModel({ model: "text-embedding-004" });

                // 1. Generate Embedding
                const result = await model.embedContent(query)
                const embedding = result.embedding.values

                // 2. Search Vectors
                const { data: chunks, error } = await supabase.rpc('match_document_sections', {
                    query_embedding: embedding,
                    match_threshold: 0.5, // 50% similarity
                    match_count: 5,
                    filter_business_id: businessId
                })

                if (error) {
                    console.error('Vector Search Error:', error)
                    return "Error searching knowledge base."
                }

                if (!chunks || chunks.length === 0) {
                    return "No relevant information found in the knowledge base."
                }

                // 3. Return Context
                return chunks.map((c: any) => c.content).join('\n\n')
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
                    return `No exact match for "${key}". Here are all known attributes:\n` + (allAttrs?.map(a => `${a.key}: ${a.value}`).join('\n') || 'None found.')
                }

                return attrs.map(a => `${a.key}: ${a.value}`).join('\n')
            }
        })
    }
}
