'use client'

import { useState } from 'react'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useRouter } from 'next/navigation'

type IngestResponse = {
    chunks?: number
    skipped?: boolean
    reason?: string
    error?: string
}

export function UploadCard() {
    const [file, setFile] = useState<File | null>(null)
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState('')
    const router = useRouter()

    const handleUpload = async () => {
        if (!file) return
        setLoading(true)
        setMessage('')

        const formData = new FormData()
        formData.append('file', file)

        try {
            const res = await fetch('/api/ingest', {
                method: 'POST',
                body: formData
            })
            const data = await res.json() as IngestResponse

            if (res.ok) {
                setMessage(data.skipped ? data.reason || 'Document unchanged.' : `Success! Indexed ${data.chunks} chunks.`)
                setFile(null)
                router.refresh()
            } else {
                setMessage(`Error: ${data.error}`)
            }
        } catch (e: unknown) {
            const message = e instanceof Error ? e.message : 'Unknown upload error'
            setMessage(`Error: ${message}`)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-sm font-medium">Select PDF</CardTitle>
            </CardHeader>
            <CardContent>
                <Input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
                {message && <p className="text-xs mt-2 text-blue-600">{message}</p>}
            </CardContent>
            <CardFooter>
                <Button
                    onClick={handleUpload}
                    disabled={!file || loading}
                    className="w-full"
                >
                    {loading ? 'Processing...' : 'Upload & Train'}
                </Button>
            </CardFooter>
        </Card>
    )
}
