import { createClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)

    // Build query with same filters as the main list
    let query = supabase.from("buyers").select("*")

    // Apply filters from search params
    if (searchParams.get("search")) {
      const search = searchParams.get("search")!
      query = query.or(`full_name.ilike.%${search}%,phone.ilike.%${search}%,email.ilike.%${search}%`)
    }

    if (searchParams.get("city")) {
      query = query.eq("city", searchParams.get("city")!)
    }
    if (searchParams.get("propertyType")) {
      query = query.eq("property_type", searchParams.get("propertyType")!)
    }
    if (searchParams.get("status")) {
      query = query.eq("status", searchParams.get("status")!)
    }
    if (searchParams.get("timeline")) {
      query = query.eq("timeline", searchParams.get("timeline")!)
    }

    // Apply sorting
    const sortField = searchParams.get("sort") || "updated_at"
    query = query.order(sortField, { ascending: false })

    const { data: buyers, error } = await query

    if (error) {
      console.error("Export error:", error)
      return NextResponse.json({ error: "Failed to fetch data" }, { status: 500 })
    }

    // Convert to CSV format
    const headers = [
      "fullName",
      "email",
      "phone",
      "city",
      "propertyType",
      "bhk",
      "purpose",
      "budgetMin",
      "budgetMax",
      "timeline",
      "source",
      "notes",
      "tags",
      "status",
      "createdAt",
      "updatedAt",
    ]

    const csvRows = [
      headers.join(","),
      ...buyers.map((buyer) =>
        [
          `"${buyer.full_name}"`,
          `"${buyer.email || ""}"`,
          `"${buyer.phone}"`,
          `"${buyer.city}"`,
          `"${buyer.property_type}"`,
          `"${buyer.bhk || ""}"`,
          `"${buyer.purpose}"`,
          buyer.budget_min || "",
          buyer.budget_max || "",
          `"${buyer.timeline}"`,
          `"${buyer.source}"`,
          `"${(buyer.notes || "").replace(/"/g, '""')}"`,
          `"${(buyer.tags || []).join("|")}"`,
          `"${buyer.status}"`,
          `"${new Date(buyer.created_at).toISOString()}"`,
          `"${new Date(buyer.updated_at).toISOString()}"`,
        ].join(","),
      ),
    ]

    const csvContent = csvRows.join("\n")
    const timestamp = new Date().toISOString().split("T")[0]
    const filename = `buyer_leads_${timestamp}.csv`

    return new NextResponse(csvContent, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    })
  } catch (error) {
    console.error("Export error:", error)
    return NextResponse.json({ error: "Export failed" }, { status: 500 })
  }
}
