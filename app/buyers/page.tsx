import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { BuyersList } from "@/components/buyers-list"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Plus } from "lucide-react"

interface SearchParams {
  page?: string
  search?: string
  city?: string
  propertyType?: string
  status?: string
  timeline?: string
  sort?: string
}

export default async function BuyersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const supabase = await createClient()
  const params = await searchParams

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    redirect("/auth/login")
  }

  const page = Number.parseInt(params.page || "1")
  const pageSize = 10
  const offset = (page - 1) * pageSize

  // Build query with filters
  let query = supabase.from("buyers").select("*", { count: "exact" })

  // Apply search filter
  if (params.search) {
    query = query.or(`full_name.ilike.%${params.search}%,phone.ilike.%${params.search}%,email.ilike.%${params.search}%`)
  }

  // Apply other filters
  if (params.city) {
    query = query.eq("city", params.city)
  }
  if (params.propertyType) {
    query = query.eq("property_type", params.propertyType)
  }
  if (params.status) {
    query = query.eq("status", params.status)
  }
  if (params.timeline) {
    query = query.eq("timeline", params.timeline)
  }

  // Apply sorting
  const sortField = params.sort || "updated_at"
  query = query.order(sortField, { ascending: false })

  // Apply pagination
  query = query.range(offset, offset + pageSize - 1)

  const { data: buyers, error, count } = await query

  if (error) {
    console.error("Error fetching buyers:", error)
    return <div>Error loading buyers</div>
  }

  const totalPages = Math.ceil((count || 0) / pageSize)

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto p-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Buyer Leads</h1>
            <p className="text-slate-600 mt-1">Manage and track your real estate buyer leads</p>
          </div>
          <Button asChild className="bg-blue-600 hover:bg-blue-700">
            <Link href="/buyers/new">
              <Plus className="w-4 h-4 mr-2" />
              Add New Lead
            </Link>
          </Button>
        </div>

        <BuyersList
          buyers={buyers || []}
          currentPage={page}
          totalPages={totalPages}
          totalCount={count || 0}
          searchParams={params}
        />
      </div>
    </div>
  )
}
