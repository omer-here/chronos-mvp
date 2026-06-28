import { google } from '@ai-sdk/google'
import { openai } from '@ai-sdk/openai'

type ChatProvider = 'google' | 'openai'

const getChatProvider = (): ChatProvider => {
    const provider = process.env.AI_CHAT_PROVIDER?.toLowerCase()
    return provider === 'openai' ? 'openai' : 'google'
}

export const getChatModel = () => {
    const provider = getChatProvider()

    if (provider === 'openai') {
        if (!process.env.OPENAI_API_KEY) {
            throw new Error('OPENAI_API_KEY is required when AI_CHAT_PROVIDER=openai')
        }

        return openai(process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini')
    }

    return google(process.env.GOOGLE_CHAT_MODEL || 'gemini-flash-latest')
}

export const getChatProviderName = () => getChatProvider()
