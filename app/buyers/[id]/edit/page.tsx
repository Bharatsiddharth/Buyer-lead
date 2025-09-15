import { createClient } from "@/lib/supabase/server"
import { redirect, notFound } from "next/navigation"
import { BuyerForm } from "@/components/buyer-form"

export default async function EditBuyerPage({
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

  // Check ownership
  if (buyer.owner_id !== user.id) {
    redirect("/buyers")
  }

  // Convert database format to form format
  const formData = {
    id: buyer.id,
    fullName: buyer.full_name,
    email: buyer.email || "",
    phone: buyer.phone,
    city: buyer.city,
    propertyType: buyer.property_type,
    bhk: buyer.bhk || undefined,
    purpose: buyer.purpose,
    budgetMin: buyer.budget_min || undefined,
    budgetMax: buyer.budget_max || undefined,
    timeline: buyer.timeline,
    source: buyer.source,
    status: buyer.status,
    notes: buyer.notes || "",
    tags: buyer.tags || [],
    updatedAt: buyer.updated_at,
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Edit Lead</h1>
          <p className="text-slate-600 mt-1">Update buyer lead information</p>
        </div>

        <BuyerForm initialData={formData} isEditing={true} />
      </div>
    </div>
  )
}
