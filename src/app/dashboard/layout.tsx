import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <div className="flex min-h-screen flex-col md:flex-row">
            <div className="w-full md:w-64 bg-gray-900 text-white flex flex-col p-4">
                <div className="mb-8">
                    <h1 className="text-xl font-bold tracking-tight">Chronos AI</h1>
                </div>
                <nav className="flex-1 space-y-2">
                    <Link href="/dashboard" className="block px-3 py-2 rounded hover:bg-gray-800">
                        Overview
                    </Link>
                    <Link href="/dashboard/knowledge" className="block px-3 py-2 rounded hover:bg-gray-800">
                        Knowledge Base
                    </Link>
                    <Link href="/dashboard/attributes" className="block px-3 py-2 rounded hover:bg-gray-800">
                        Attributes (Dynamic)
                    </Link>
                    <Link href="/dashboard/integrate" className="block px-3 py-2 rounded hover:bg-gray-800">
                        Integration
                    </Link>
                </nav>
                <div>
                    <form action="/auth/signout" method="post">
                        <Button variant="ghost" className="w-full justify-start text-white hover:text-white hover:bg-gray-800">
                            Sign Out
                        </Button>
                    </form>
                </div>
            </div>
            <main className="flex-1 bg-gray-50">
                {children}
            </main>
        </div>
    )
}
