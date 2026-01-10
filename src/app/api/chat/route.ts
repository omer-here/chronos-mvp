import { google } from '@ai-sdk/google'
import { streamText, convertToCoreMessages } from 'ai'
import { getTools } from '@/lib/ai/tools'

export async function POST(req: Request) {
    try {
        const { messages, businessId } = await req.json()
        const coreMessages = convertToCoreMessages(messages)

        if (!businessId) {
            return new Response('Missing Business ID', { status: 400 })
        }

        const result = await streamText({
            model: google('gemini-flash-latest'),
            system: `You are a helpful AI assistant for a business (ID: ${businessId}). 
    You have access to the business's internal Knowledge Base (PDFs) and Dynamic Attributes (Status, Hours, etc).
    
    CRITICAL RULES:
    1. YOUR PRIMARY JOB is to check the business tools.
    2. ALWAYS search the knowledge base or attributes BEFORE answering any question about the business.
    3. THE ONLY WAY to know opening hours, status, or wifi is via 'getBusinessAttributes'.
    4. THE ONLY WAY to know about business policies or documents is via 'searchKnowledgeBase'.
    5. If you call a tool and it returns an error, explain the error to the user.
    6. NEVER make up information. If it's not in the tools, say you don't know but suggest what you CAN help with.
    7. Be polite, professional, and concise.`,
            messages: coreMessages,
            tools: getTools(businessId),
            maxSteps: 5,
        })

        return result.toDataStreamResponse()
    } catch (err: any) {
        console.error('API Error:', err)
        return new Response(JSON.stringify({ error: err.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        })
    }
}



