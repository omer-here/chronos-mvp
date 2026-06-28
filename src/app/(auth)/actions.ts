'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const authSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
})

const loginErrorUrl = (message: string) =>
    '/login?error=' + encodeURIComponent(message)

const loginMessageUrl = (message: string) =>
    '/login?message=' + encodeURIComponent(message)

export async function login(formData: FormData) {
    const supabase = await createClient()

    const parsed = authSchema.safeParse({
        email: formData.get('email'),
        password: formData.get('password'),
    })

    if (!parsed.success) {
        redirect(loginErrorUrl('Email must be valid and password must be at least 6 characters.'))
    }

    const { email, password } = parsed.data

    const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
    })

    if (error) {
        redirect(loginErrorUrl(error.message))
    }

    revalidatePath('/', 'layout')
    redirect('/dashboard')
}

export async function signup(formData: FormData) {
    const supabase = await createClient()

    const parsed = authSchema.safeParse({
        email: formData.get('email'),
        password: formData.get('password'),
    })

    if (!parsed.success) {
        redirect('/login?error=' + encodeURIComponent('Email must be valid and password must be at least 6 characters.'))
    }

    const { email, password } = parsed.data

    const { data, error } = await supabase.auth.signUp({
        email,
        password,
    })

    if (error) {
        redirect(loginErrorUrl(error.message))
    }

    if (!data.session) {
        redirect(loginMessageUrl('Signup worked. Check your email to confirm the account before logging in.'))
    }

    revalidatePath('/', 'layout')
    redirect('/dashboard')
}
