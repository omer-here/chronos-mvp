import { login, signup } from '../actions'
import { Button } from "@/components/ui/button"
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default async function LoginPage({
    searchParams,
}: {
    searchParams?: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const params = await searchParams
    return (
        <Card className="w-full max-w-sm">
            <CardHeader>
                <CardTitle className="text-2xl">Login</CardTitle>
                <CardDescription>
                    Enter your email below to login to your account.
                </CardDescription>
            </CardHeader>
            <form>
                <CardContent className="grid gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" name="email" type="email" placeholder="m@example.com" required />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="password">Password</Label>
                        <Input id="password" name="password" type="password" required />
                    </div>
                    {params?.error && (
                        <p className="text-sm text-red-500">{params.error}</p>
                    )}
                    {params?.message && (
                        <p className="text-sm text-green-600">{params.message}</p>
                    )}
                </CardContent>
                <CardFooter className="flex flex-col gap-2">
                    <Button formAction={login} className="w-full">Sign in</Button>
                    <Button formAction={signup} variant="outline" className="w-full">Sign up</Button>
                </CardFooter>
            </form>
        </Card>
    )
}
