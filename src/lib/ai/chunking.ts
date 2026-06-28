import { hashContent } from './embeddings'

type PdfPage = {
    pageNumber: number
    text: string
}

export type DocumentChunk = {
    content: string
    contentHash: string
    pageNumber: number
    sectionTitle: string | null
    chunkIndex: number
}

const MAX_CHARS = 1800
const OVERLAP_CHARS = 220
const MIN_CHARS = 80

const normalizeText = (text: string) =>
    text
        .replace(/\r/g, '')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim()

const isLikelyHeading = (text: string) => {
    const line = text.trim()
    if (line.length < 4 || line.length > 90) return false
    if (/[.!?]$/.test(line)) return false
    return /^[A-Z0-9][A-Za-z0-9\s:,&()/-]+$/.test(line)
}

const splitOversizedBlock = (block: string) => {
    const pieces: string[] = []
    let cursor = 0

    while (cursor < block.length) {
        const end = Math.min(cursor + MAX_CHARS, block.length)
        pieces.push(block.slice(cursor, end).trim())
        cursor = end === block.length ? end : Math.max(end - OVERLAP_CHARS, cursor + 1)
    }

    return pieces.filter((piece) => piece.length >= MIN_CHARS)
}

export const createDocumentChunks = (pages: PdfPage[]): DocumentChunk[] => {
    const chunks: DocumentChunk[] = []

    for (const page of pages) {
        const text = normalizeText(page.text)
        if (!text) continue

        const blocks = text.split(/\n\s*\n/).map((block) => normalizeText(block)).filter(Boolean)
        let sectionTitle: string | null = null
        let current = ''

        const flush = () => {
            const content = normalizeText(current)
            current = ''
            if (content.length < MIN_CHARS) return

            const chunkIndex = chunks.length
            chunks.push({
                content,
                contentHash: hashContent(`${page.pageNumber}:${sectionTitle || ''}:${content}`),
                pageNumber: page.pageNumber,
                sectionTitle,
                chunkIndex,
            })
        }

        for (const block of blocks) {
            if (isLikelyHeading(block)) {
                flush()
                sectionTitle = block
                continue
            }

            if (block.length > MAX_CHARS) {
                flush()
                for (const piece of splitOversizedBlock(block)) {
                    const chunkIndex = chunks.length
                    chunks.push({
                        content: piece,
                        contentHash: hashContent(`${page.pageNumber}:${sectionTitle || ''}:${piece}`),
                        pageNumber: page.pageNumber,
                        sectionTitle,
                        chunkIndex,
                    })
                }
                continue
            }

            const next = current ? `${current}\n\n${block}` : block
            if (next.length > MAX_CHARS) {
                const overlap = current.slice(-OVERLAP_CHARS)
                flush()
                current = overlap ? `${overlap}\n\n${block}` : block
            } else {
                current = next
            }
        }

        flush()
    }

    return chunks
}
