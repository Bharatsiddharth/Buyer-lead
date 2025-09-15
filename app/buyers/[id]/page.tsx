import { createClient } from "@/lib/supabase/server"
import { redirect, notFound } from "next/navigation"
import { BuyerDetails } from "@/components/buyer-details"

export default async function BuyerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    redirect("/auth/login")
  }

  // Fetch buyer details
  const { data: buyer, error } = await supabase.from("buyers").select("*").eq("id", id).single()

  if (error || !buyer) {
    notFound()
  }

  // Fetch buyer history (last 10 entries)
  const { data: history } = await supabase
    .from("buyer_history")
    .select(`
      *,
      profiles!buyer_history_changed_by_fkey(full_name, email)
    `)
    .eq("buyer_id", id)
    .order("changed_at", { ascending: false })
    .limit(10)

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-6xl mx-auto p-6">
        <BuyerDetails buyer={buyer} history={history || []} currentUser={user} />
      </div>
    </div>
  )
}
