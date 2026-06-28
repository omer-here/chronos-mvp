import { createClient } from '@/lib/supabase/server'
import { addAttribute, deleteAttribute } from './actions'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

export default async function AttributesPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    // Fetch Attributes (implicitly for this user's business via RLS if we set it right, but better to join)
    // My RLS policy: "business_id in (select id from businesses where owner_id = auth.uid())"
    // So direct select is safe.
    const { data: attributes } = await supabase.from('business_attributes').select('*').order('key')

    return (
        <div className="p-8 space-y-6">
            <div>
                <h2 className="text-2xl font-bold tracking-tight">Dynamic Attributes</h2>
                <p className="text-muted-foreground">Manage real-time data your AI can access (e.g., &quot;Hours&quot;, &quot;Wifi Pass&quot;, &quot;Status&quot;).</p>
            </div>
            <Separator />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Add New Attribute</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form action={addAttribute} className="space-y-4">
                            <Input name="key" placeholder="Key (e.g., Opening Hours)" required />
                            <Input name="value" placeholder="Value (e.g., 9AM - 5PM)" required />
                            <Button type="submit">Save Attribute</Button>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Current Attributes</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {attributes?.map((attr) => (
                            <div key={attr.id} className="flex justify-between items-center p-2 border rounded">
                                <div>
                                    <p className="font-semibold">{attr.key}</p>
                                    <p className="text-sm text-gray-600">{attr.value}</p>
                                </div>
                                <form action={deleteAttribute.bind(null, attr.id)}>
                                    <Button variant="destructive" size="sm">Delete</Button>
                                </form>
                            </div>
                        ))}
                        {(!attributes || attributes.length === 0) && <p className="text-sm text-gray-500">No attributes defined.</p>}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
