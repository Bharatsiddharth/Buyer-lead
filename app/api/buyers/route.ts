import { createClient } from "@/lib/supabase/server"
import { buyerSchema } from "@/lib/validations/buyer"
import { checkRateLimit } from "@/lib/rate-limit"
import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Rate limiting
    const clientIP = request.headers.get("x-forwarded-for") || "unknown"
    const rateLimitKey = `${user.id}:${clientIP}`
    const rateLimit = await checkRateLimit(rateLimitKey, "create_buyer")

    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please try again later." },
        {
          status: 429,
          headers: {
            "X-RateLimit-Remaining": rateLimit.remaining.toString(),
            "X-RateLimit-Reset": rateLimit.resetTime.toString(),
          },
        },
      )
    }

    const body = await request.json()

    // Validate input
    const validation = buyerSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json({ error: "Validation failed", details: validation.error.errors }, { status: 400 })
    }

    const data = validation.data

    // Convert form data to database format
    const buyerData = {
      full_name: data.fullName,
      email: data.email || null,
      phone: data.phone,
      city: data.city,
      property_type: data.propertyType,
      bhk: ["Apartment", "Villa"].includes(data.propertyType) ? data.bhk : null,
      purpose: data.purpose,
      budget_min: data.budgetMin || null,
      budget_max: data.budgetMax || null,
      timeline: data.timeline,
      source: data.source,
      status: data.status,
      notes: data.notes || null,
      tags: data.tags,
      owner_id: user.id,
    }

    const { data: newBuyer, error } = await supabase.from("buyers").insert(buyerData).select().single()

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json({ error: "Failed to create buyer" }, { status: 500 })
    }

    // Add history entry
    await supabase.from("buyer_history").insert({
      buyer_id: newBuyer.id,
      changed_by: user.id,
      diff: { action: "created", data: buyerData },
    })

    return NextResponse.json({ buyer: newBuyer }, { status: 201 })
  } catch (error) {
    console.error("API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
