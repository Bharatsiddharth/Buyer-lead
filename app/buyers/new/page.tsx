import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { BuyerForm } from "@/components/buyer-form"

export default async function NewBuyerPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    redirect("/auth/login")
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Add New Lead</h1>
          <p className="text-slate-600 mt-1">Create a new buyer lead record</p>
        </div>

        <BuyerForm />
      </div>
    </div>
  )
}
