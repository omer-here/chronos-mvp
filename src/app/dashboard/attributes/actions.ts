'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function addAttribute(formData: FormData) {
    const supabase = await createClient()

    // 1. Get User Business
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return // Should handle error better

    const { data: business } = await supabase.from('businesses').select('id').eq('owner_id', user.id).single()
    // Ensure business exists (create if not - generic logic, maybe move to utils)
    let businessId = business?.id
    if (!businessId) {
        const { data: newBus } = await supabase.from('businesses').insert({ name: 'My Business', owner_id: user.id }).select().single()
        businessId = newBus.id
    }

    const key = formData.get('key') as string
    const value = formData.get('value') as string

    if (!key || !value) return

    await supabase.from('business_attributes').upsert({
        business_id: businessId,
        key,
        value
    }, { onConflict: 'business_id,key' })

    revalidatePath('/dashboard/attributes')
}

export async function deleteAttribute(id: string) {
    const supabase = await createClient()
    await supabase.from('business_attributes').delete().eq('id', id)
    revalidatePath('/dashboard/attributes')
}
