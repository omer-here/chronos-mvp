'use client'

import { useChat } from '@ai-sdk/react'
import { useParams } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'

type ToolInvocation = {
    toolName: string
    toolCallId: string
    state: string
}

type ChatMessage = {
    id: string
    role: string
    content: string
    toolInvocations?: ToolInvocation[]
}

export default function ChatPage() {
    const { businessId } = useParams()
    const scrollRef = useRef<HTMLDivElement>(null)

    const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
        api: '/api/chat',
        body: { businessId },
        onError: (err: Error) => console.error(err)
    })
    const chatMessages = messages as ChatMessage[]

    // Auto-scroll
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight
        }
    }, [messages])

    return (
        <div className="flex flex-col h-screen bg-transparent">
            <div className="flex-1 flex flex-col h-full bg-white shadow-xl rounded-lg overflow-hidden border">
                <div className="bg-slate-900 text-white p-4 flex items-center gap-2">
                    <Avatar>
                        <AvatarImage src="/bot-avatar.png" />
                        <AvatarFallback>AI</AvatarFallback>
                    </Avatar>
                    <div>
                        <h1 className="font-semibold text-sm">Business Assistant</h1>
                        <p className="text-xs text-slate-300">Analysis & Retrieval Active</p>
                    </div>
                </div>

                <ScrollArea className="flex-1 p-4">
                    <div className="flex flex-col gap-4">
                        {chatMessages.length === 0 && (
                            <div className="text-center text-sm text-gray-500 mt-10">
                                <p>👋 Hi! How can I help you today?</p>
                            </div>
                        )}

                        {chatMessages.map((m) => (
                            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${m.role === 'user'
                                    ? 'bg-blue-600 text-white rounded-br-none'
                                    : 'bg-gray-100 text-gray-800 rounded-bl-none'
                                    }`}>
                                    {/* Basic Markdown rendering could go here, for now just text */}
                                    {m.content}

                                    {/* Render Tool Invocations (Visual Feedback) */}
                                    {m.toolInvocations?.map((toolInvocation) => {
                                        const { toolName, toolCallId, state } = toolInvocation

                                        if (state === 'result') {
                                            return (
                                                <div key={toolCallId} className="mt-2 text-xs bg-white/50 p-1 rounded border border-black/5">
                                                    ✓ Checked {toolName === 'searchKnowledgeBase' ? 'Knowledge Base' : 'Availability'}
                                                </div>
                                            )
                                        }
                                        return (
                                            <div key={toolCallId} className="mt-2 text-xs animate-pulse">
                                                ⟳ Checking {toolName === 'searchKnowledgeBase' ? 'Knowledge Base' : 'availability'}...
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        ))}

                        {isLoading && chatMessages[chatMessages.length - 1]?.role === 'user' && (
                            <div className="flex justify-start">
                                <div className="bg-gray-100 rounded-2xl px-4 py-2 rounded-bl-none w-16">
                                    <Skeleton className="h-2 w-full bg-gray-300" />
                                </div>
                            </div>
                        )}
                        <div ref={scrollRef} />
                    </div>
                </ScrollArea>

                <div className="p-4 border-t bg-gray-50">
                    <form onSubmit={handleSubmit} className="flex gap-2">
                        <Input
                            value={input}
                            onChange={handleInputChange}
                            placeholder="Ask something..."
                            className="bg-white"
                        />
                        <Button type="submit" disabled={isLoading} size="icon">
                            ➤
                        </Button>
                    </form>
                </div>
            </div>
        </div>
    )
}
