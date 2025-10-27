"use client"
import { useSession } from "next-auth/react"
import { useState } from "react"

export default function Dashboard() {
  const { data: session, status } = useSession()
  const [loading, setLoading] = useState(false)

  if (status === "loading") return <p>Loading...</p>
  if (!session) return null

  const generatePortalLink = async (portalUrl: string, portalName: string) => {
    setLoading(true)
    
    const res = await fetch("/api/auth/link", { method: "POST" })
    const { code } = await res.json()
    
    const link = `${portalUrl}?authCode=${code}`
    window.open(link, "_blank")
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Welcome, {session.user?.name}!
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Role: <span className="font-semibold">{session.user?.role}</span>
          </p>
          <p className="text-xl text-gray-600 mb-8">
            Email: <span className="font-semibold">{session.user?.email}</span>
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <button
            onClick={() => generatePortalLink("https://portal1.example.com", "Portal 1")}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white py-4 px-6 rounded-lg font-medium shadow-lg transform hover:-translate-y-1 transition-all duration-200 disabled:opacity-50"
          >
            {loading ? "Opening..." : "→ Open Portal 1"}
          </button>
          <button
            onClick={() => generatePortalLink("https://portal2.example.com", "Portal 2")}
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 text-white py-4 px-6 rounded-lg font-medium shadow-lg transform hover:-translate-y-1 transition-all duration-200 disabled:opacity-50"
          >
            {loading ? "Opening..." : "→ Open Portal 2"}
          </button>
        </div>

        <div className="mt-12 flex justify-center">
          <button
            onClick={() => window.location.href = "/"}
            className="bg-gray-600 hover:bg-gray-700 text-white py-2 px-8 rounded-lg font-medium"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  )
}