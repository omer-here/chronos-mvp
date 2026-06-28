import { createClient } from '@/lib/supabase/server'
import { UploadCard } from './UploadCard'
import { Separator } from "@/components/ui/separator"

type DocumentRow = {
    id: string
    filename: string
    created_at: string
    status: string
}

export default async function KnowledgePage() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    // Fetch Documents
    // We need to join businesses to ensure we get docs for this user's business
    // But due to RLS, selecting from 'documents' is enough if the policy is correct.
    // My policy: "business_id in (select id from businesses where owner_id = auth.uid())"
    // So a simple select * should work.

    const { data: documents } = await supabase.from('documents').select('*').order('created_at', { ascending: false })

    return (
        <div className="p-8 space-y-6">
            <div>
                <h2 className="text-2xl font-bold tracking-tight">Knowledge Base</h2>
                <p className="text-muted-foreground">Upload PDFs to train your AI Assistant.</p>
            </div>
            <Separator />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                    <h3 className="text-lg font-medium">Upload New Document</h3>
                    <UploadCard />
                </div>

                <div className="space-y-4">
                    <h3 className="text-lg font-medium">Your Documents</h3>
                    {documents && documents.length > 0 ? (
                        <div className="border rounded-md divide-y bg-white">
                            {(documents as DocumentRow[]).map((doc) => (
                                <div key={doc.id} className="p-4 flex justify-between items-center">
                                    <div>
                                        <p className="font-medium">{doc.filename}</p>
                                        <p className="text-xs text-muted-foreground">{new Date(doc.created_at).toLocaleDateString()}</p>
                                    </div>
                                    <div className="text-sm">
                                        <span className={`px-2 py-1 rounded-full text-xs ${doc.status === 'active' ? 'bg-green-100 text-green-700' :
                                            doc.status === 'indexing' ? 'bg-yellow-100 text-yellow-700' :
                                                'bg-gray-100 text-gray-700'
                                            }`}>
                                            {doc.status}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-gray-500">No documents uploaded yet.</p>
                    )}
                </div>
            </div>
        </div>
    )
}
