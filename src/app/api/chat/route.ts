import { streamText, convertToCoreMessages } from 'ai'
import { getTools } from '@/lib/ai/tools'
import { getChatModel, getChatProviderName } from '@/lib/ai/models'

const getErrorMessage = (error: unknown) => {
    const message = error instanceof Error ? error.message : 'Unknown chat stream error'
    console.error('Chat stream error:', error)
    return message
}

export async function POST(req: Request) {
    try {
        const { messages, businessId } = await req.json()
        const coreMessages = convertToCoreMessages(messages)

        if (!businessId) {
            return new Response('Missing Business ID', { status: 400 })
        }

        const result = await streamText({
            model: getChatModel(),
            system: `You are a helpful AI assistant for a business (ID: ${businessId}). 
    You have access to the business's internal Knowledge Base (PDFs) and Dynamic Attributes (Status, Hours, etc).
    Current model provider: ${getChatProviderName()}.
    
    CRITICAL RULES:
    1. YOUR PRIMARY JOB is to check the business tools.
    2. ALWAYS search the knowledge base or attributes BEFORE answering any question about the business.
    3. THE ONLY WAY to know opening hours, status, or wifi is via 'getBusinessAttributes'.
    4. THE ONLY WAY to know about business policies or documents is via 'searchKnowledgeBase'.
    5. If the knowledge tool says no relevant information was found, say the knowledge base does not contain that answer.
    6. If an attribute is missing, say it has not been set for this business.
    7. If retrieved evidence is weak or ambiguous, ask a short clarifying question instead of guessing.
    8. If you call a tool and it returns an error, explain the error to the user.
    9. NEVER make up information. If it's not in the tools, say you don't know but suggest what you CAN help with.
    10. Be polite, professional, and concise.`,
            messages: coreMessages,
            tools: getTools(businessId),
            maxSteps: 5,
        })

        return result.toDataStreamResponse({
            getErrorMessage,
        })
    } catch (err: unknown) {
        console.error('API Error:', err)
        const message = err instanceof Error ? err.message : 'Unknown chat error'
        return new Response(JSON.stringify({ error: message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        })
    }
}



