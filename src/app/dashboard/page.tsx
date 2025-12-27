import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function DashboardPage() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    return (
        <div className="p-8">
            <h1 className="text-3xl font-bold">Welcome, {user.email}</h1>
            <p className="text-muted-foreground mt-2">Manage your AI Assistant from here.</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                <div className="p-6 border rounded-lg shadow-sm">
                    <h3 className="font-semibold text-lg">Knowledge Base</h3>
                    <p className="text-sm text-gray-500 mb-4">Upload PDFs and train your AI.</p>
                    <a href="/dashboard/knowledge" className="text-blue-600 hover:underline">Manage Knowledge &rarr;</a>
                </div>
                <div className="p-6 border rounded-lg shadow-sm">
                    <h3 className="font-semibold text-lg">Dynamic Data</h3>
                    <p className="text-sm text-gray-500 mb-4">Set operational status and services.</p>
                    <a href="/dashboard/attributes" className="text-blue-600 hover:underline">Manage Attributes &rarr;</a>
                </div>
                <div className="p-6 border rounded-lg shadow-sm">
                    <h3 className="font-semibold text-lg">Integration</h3>
                    <p className="text-sm text-gray-500 mb-4">Get your widget code.</p>
                    <a href="/dashboard/integrate" className="text-blue-600 hover:underline">Setup Widget &rarr;</a>
                </div>
            </div>
        </div>
    )
}
