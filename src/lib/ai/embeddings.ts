import crypto from 'crypto'

type EmbeddingProvider = 'google' | 'openai'
type GoogleEmbeddingTaskType = 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY'

type OpenAIEmbeddingResponse = {
    data: Array<{
        index: number
        embedding: number[]
    }>
}

type GoogleEmbeddingResponse = {
    embedding?: {
        values?: number[]
    }
}

export const EMBEDDING_DIMENSIONS = 768

const getEmbeddingProvider = (): EmbeddingProvider => {
    const provider = process.env.AI_EMBEDDING_PROVIDER?.toLowerCase()
    return provider === 'openai' ? 'openai' : 'google'
}

const getGoogleApiKey = () => {
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
        throw new Error('GOOGLE_GENERATIVE_AI_API_KEY is required when AI_EMBEDDING_PROVIDER=google')
    }

    return process.env.GOOGLE_GENERATIVE_AI_API_KEY
}

const normalizeEmbedding = (embedding: number[]) => {
    const magnitude = Math.sqrt(embedding.reduce((sum, value) => sum + value * value, 0))
    if (!magnitude) return embedding
    return embedding.map((value) => value / magnitude)
}

const embedWithGoogle = async (texts: string[], taskType: GoogleEmbeddingTaskType) => {
    const apiKey = getGoogleApiKey()
    const modelName = process.env.GOOGLE_EMBEDDING_MODEL || 'gemini-embedding-001'
    const embeddings: number[][] = []

    for (const text of texts) {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:embedContent`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey,
            },
            body: JSON.stringify({
                taskType,
                content: {
                    parts: [{ text }],
                },
                output_dimensionality: EMBEDDING_DIMENSIONS,
            }),
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Google embedding request failed for ${modelName}: ${response.status} ${errorText}`)
        }

        const payload = await response.json() as GoogleEmbeddingResponse
        const values = payload.embedding?.values
        if (!values) {
            throw new Error(`Google embedding response did not include embedding values for ${modelName}.`)
        }

        embeddings.push(modelName === 'gemini-embedding-001' ? normalizeEmbedding(values) : values)
    }

    return embeddings
}

const embedWithOpenAI = async (texts: string[]) => {
    if (!process.env.OPENAI_API_KEY) {
        throw new Error('OPENAI_API_KEY is required when AI_EMBEDDING_PROVIDER=openai')
    }

    const response = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small',
            input: texts,
            dimensions: Number(process.env.OPENAI_EMBEDDING_DIMENSIONS || EMBEDDING_DIMENSIONS),
        }),
    })

    if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`OpenAI embedding request failed: ${response.status} ${errorText}`)
    }

    const payload = await response.json() as OpenAIEmbeddingResponse
    return payload.data
        .sort((a, b) => a.index - b.index)
        .map((item) => item.embedding)
}

export const generateEmbeddings = async (
    texts: string[],
    taskType: GoogleEmbeddingTaskType = 'RETRIEVAL_DOCUMENT'
) => {
    const cleanTexts = texts.map((text) => text.trim()).filter(Boolean)
    if (cleanTexts.length === 0) return []

    const provider = getEmbeddingProvider()
    let embeddings: number[][]

    try {
        embeddings = provider === 'openai'
            ? await embedWithOpenAI(cleanTexts)
            : await embedWithGoogle(cleanTexts, taskType)
    } catch (error) {
        const canFallbackToGoogle = provider === 'openai' && process.env.GOOGLE_GENERATIVE_AI_API_KEY
        if (!canFallbackToGoogle) throw error

        console.warn('OpenAI embeddings failed; falling back to Google embeddings.', error)
        embeddings = await embedWithGoogle(cleanTexts, taskType)
    }

    return embeddings.map((embedding: number[]) => {
        if (embedding.length !== EMBEDDING_DIMENSIONS) {
            throw new Error(`Embedding dimension mismatch. Expected ${EMBEDDING_DIMENSIONS}, got ${embedding.length}.`)
        }

        return embedding
    })
}

export const generateEmbedding = async (text: string) => {
    const [embedding] = await generateEmbeddings([text], 'RETRIEVAL_QUERY')
    return embedding
}

export const getEmbeddingProviderName = () => getEmbeddingProvider()

export const hashContent = (content: string) =>
    crypto.createHash('sha256').update(content.trim().replace(/\s+/g, ' ')).digest('hex')
