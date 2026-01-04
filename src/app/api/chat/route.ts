import { google } from '@ai-sdk/google'
import { streamText } from 'ai'
import { getTools } from '@/lib/ai/tools'

export async function POST(req: Request) {
    const { messages, businessId } = await req.json()

    if (!businessId) {
        return new Response('Missing Business ID', { status: 400 })
    }

    const result = await streamText({
        model: google('gemini-flash-latest'),
        system: `You are a helpful AI assistant for a business. 
    You have access to the business's internal Knowledge Base (PDFs) and Dynamic Attributes (Status, Hours, etc).
    
    1. ALWAYS try to use tools to answer questions. Do not make up facts.
    2. If the user asks about availability or status, use 'getBusinessAttributes'.
    3. If the user asks about general info, documents, or policies, use 'searchKnowledgeBase'.
    4. If you cannot find the answer in the tools, apologize and say you don't know.
    5. Be polite, professional, and concise.`,
        messages,
        tools: getTools(businessId),
        maxSteps: 5,
    })

    return result.toDataStreamResponse()
}



