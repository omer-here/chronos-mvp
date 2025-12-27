import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

export default async function IntegratePage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    const { data: business } = await supabase.from('businesses').select('id, api_key').eq('owner_id', user.id).single()

    if (!business) return <div>Loading...</div>

    const scriptTag = `<script 
  src="${process.env.NEXT_PUBLIC_APP_URL}/embed.js" 
  data-business-id="${business.id}"
  defer
></script>`

    return (
        <div className="p-8 space-y-6">
            <div>
                <h2 className="text-2xl font-bold tracking-tight">Integration</h2>
                <p className="text-muted-foreground">Add the AI Assistant to your website.</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Embed Code</CardTitle>
                    <CardDescription>Copy and paste this code into the &lt;body&gt; of your website.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="p-4 bg-gray-100 rounded-md overflow-x-auto font-mono text-sm">
                        {scriptTag}
                    </div>
                    <p className="text-sm text-muted-foreground">
                        Your Public Business ID: <span className="font-mono text-black">{business.id}</span>
                    </p>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>API Key</CardTitle>
                    <CardDescription>Use this key for backend-to-backend integration.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Input readOnly value={business.api_key || 'No API Key Generated'} />
                    <Button variant="outline" className="mt-2" disabled>Regenerate Key (Coming Soon)</Button>
                </CardContent>
            </Card>
        </div>
    )
}
