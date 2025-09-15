"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { createClient } from "@/lib/supabase/client"
import { buyerSchema, type BuyerFormData } from "@/lib/validations/buyer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { X, Plus } from "lucide-react"
import Link from "next/link"

interface BuyerFormProps {
  initialData?: Partial<BuyerFormData> & { id?: string; updatedAt?: string }
  isEditing?: boolean
}

export function BuyerForm({ initialData, isEditing = false }: BuyerFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newTag, setNewTag] = useState("")

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<BuyerFormData>({
    resolver: zodResolver(buyerSchema),
    defaultValues: {
      fullName: initialData?.fullName || "",
      email: initialData?.email || "",
      phone: initialData?.phone || "",
      city: initialData?.city || "Chandigarh",
      propertyType: initialData?.propertyType || "Apartment",
      bhk: initialData?.bhk || "2",
      purpose: initialData?.purpose || "Buy",
      budgetMin: initialData?.budgetMin || undefined,
      budgetMax: initialData?.budgetMax || undefined,
      timeline: initialData?.timeline || "0-3m",
      source: initialData?.source || "Website",
      status: initialData?.status || "New",
      notes: initialData?.notes || "",
      tags: initialData?.tags || [],
    },
  })

  const watchedPropertyType = watch("propertyType")
  const watchedTags = watch("tags")

  const addTag = () => {
    if (newTag.trim() && !watchedTags.includes(newTag.trim())) {
      setValue("tags", [...watchedTags, newTag.trim()])
      setNewTag("")
    }
  }

  const removeTag = (tagToRemove: string) => {
    setValue(
      "tags",
      watchedTags.filter((tag) => tag !== tagToRemove),
    )
  }

  const onSubmit = async (data: BuyerFormData) => {
    setIsLoading(true)
    setError(null)

    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        throw new Error("Not authenticated")
      }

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

      if (isEditing && initialData?.id) {
        // Update existing buyer
        const { error: updateError } = await supabase.from("buyers").update(buyerData).eq("id", initialData.id)

        if (updateError) throw updateError

        // Add history entry
        await supabase.from("buyer_history").insert({
          buyer_id: initialData.id,
          changed_by: user.id,
          diff: { action: "updated", changes: buyerData },
        })

        router.push(`/buyers/${initialData.id}`)
      } else {
        // Create new buyer
        const { data: newBuyer, error: insertError } = await supabase.from("buyers").insert(buyerData).select().single()

        if (insertError) throw insertError

        // Add history entry
        await supabase.from("buyer_history").insert({
          buyer_id: newBuyer.id,
          changed_by: user.id,
          diff: { action: "created", data: buyerData },
        })

        router.push(`/buyers/${newBuyer.id}`)
      }
    } catch (err) {
      console.error("Error saving buyer:", err)
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isEditing ? "Edit Lead" : "New Lead Information"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {error && <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md border border-red-200">{error}</div>}

          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name *</Label>
              <Input id="fullName" {...register("fullName")} className={errors.fullName ? "border-red-500" : ""} />
              {errors.fullName && <p className="text-sm text-red-600">{errors.fullName.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" {...register("email")} className={errors.email ? "border-red-500" : ""} />
              {errors.email && <p className="text-sm text-red-600">{errors.email.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone *</Label>
              <Input
                id="phone"
                {...register("phone")}
                placeholder="10-15 digits"
                className={errors.phone ? "border-red-500" : ""}
              />
              {errors.phone && <p className="text-sm text-red-600">{errors.phone.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="city">City *</Label>
              <Select value={watch("city")} onValueChange={(value) => setValue("city", value as any)}>
                <SelectTrigger className={errors.city ? "border-red-500" : ""}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Chandigarh">Chandigarh</SelectItem>
                  <SelectItem value="Mohali">Mohali</SelectItem>
                  <SelectItem value="Zirakpur">Zirakpur</SelectItem>
                  <SelectItem value="Panchkula">Panchkula</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
              {errors.city && <p className="text-sm text-red-600">{errors.city.message}</p>}
            </div>
          </div>

          {/* Property Information */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="propertyType">Property Type *</Label>
              <Select value={watch("propertyType")} onValueChange={(value) => setValue("propertyType", value as any)}>
                <SelectTrigger className={errors.propertyType ? "border-red-500" : ""}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Apartment">Apartment</SelectItem>
                  <SelectItem value="Villa">Villa</SelectItem>
                  <SelectItem value="Plot">Plot</SelectItem>
                  <SelectItem value="Office">Office</SelectItem>
                  <SelectItem value="Retail">Retail</SelectItem>
                </SelectContent>
              </Select>
              {errors.propertyType && <p className="text-sm text-red-600">{errors.propertyType.message}</p>}
            </div>

            {["Apartment", "Villa"].includes(watchedPropertyType) && (
              <div className="space-y-2">
                <Label htmlFor="bhk">BHK *</Label>
                <Select value={watch("bhk")} onValueChange={(value) => setValue("bhk", value as any)}>
                  <SelectTrigger className={errors.bhk ? "border-red-500" : ""}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Studio">Studio</SelectItem>
                    <SelectItem value="1">1 BHK</SelectItem>
                    <SelectItem value="2">2 BHK</SelectItem>
                    <SelectItem value="3">3 BHK</SelectItem>
                    <SelectItem value="4">4 BHK</SelectItem>
                  </SelectContent>
                </Select>
                {errors.bhk && <p className="text-sm text-red-600">{errors.bhk.message}</p>}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="purpose">Purpose *</Label>
              <Select value={watch("purpose")} onValueChange={(value) => setValue("purpose", value as any)}>
                <SelectTrigger className={errors.purpose ? "border-red-500" : ""}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Buy">Buy</SelectItem>
                  <SelectItem value="Rent">Rent</SelectItem>
                </SelectContent>
              </Select>
              {errors.purpose && <p className="text-sm text-red-600">{errors.purpose.message}</p>}
            </div>
          </div>

          {/* Budget Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="budgetMin">Minimum Budget (₹)</Label>
              <Input
                id="budgetMin"
                type="number"
                {...register("budgetMin", { valueAsNumber: true })}
                className={errors.budgetMin ? "border-red-500" : ""}
              />
              {errors.budgetMin && <p className="text-sm text-red-600">{errors.budgetMin.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="budgetMax">Maximum Budget (₹)</Label>
              <Input
                id="budgetMax"
                type="number"
                {...register("budgetMax", { valueAsNumber: true })}
                className={errors.budgetMax ? "border-red-500" : ""}
              />
              {errors.budgetMax && <p className="text-sm text-red-600">{errors.budgetMax.message}</p>}
            </div>
          </div>

          {/* Timeline and Source */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="timeline">Timeline *</Label>
              <Select value={watch("timeline")} onValueChange={(value) => setValue("timeline", value as any)}>
                <SelectTrigger className={errors.timeline ? "border-red-500" : ""}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0-3m">0-3 months</SelectItem>
                  <SelectItem value="3-6m">3-6 months</SelectItem>
                  <SelectItem value=">6m">&gt;6 months</SelectItem>
                  <SelectItem value="Exploring">Exploring</SelectItem>
                </SelectContent>
              </Select>
              {errors.timeline && <p className="text-sm text-red-600">{errors.timeline.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="source">Source *</Label>
              <Select value={watch("source")} onValueChange={(value) => setValue("source", value as any)}>
                <SelectTrigger className={errors.source ? "border-red-500" : ""}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Website">Website</SelectItem>
                  <SelectItem value="Referral">Referral</SelectItem>
                  <SelectItem value="Walk-in">Walk-in</SelectItem>
                  <SelectItem value="Call">Call</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
              {errors.source && <p className="text-sm text-red-600">{errors.source.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status *</Label>
              <Select value={watch("status")} onValueChange={(value) => setValue("status", value as any)}>
                <SelectTrigger className={errors.status ? "border-red-500" : ""}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="New">New</SelectItem>
                  <SelectItem value="Qualified">Qualified</SelectItem>
                  <SelectItem value="Contacted">Contacted</SelectItem>
                  <SelectItem value="Visited">Visited</SelectItem>
                  <SelectItem value="Negotiation">Negotiation</SelectItem>
                  <SelectItem value="Converted">Converted</SelectItem>
                  <SelectItem value="Dropped">Dropped</SelectItem>
                </SelectContent>
              </Select>
              {errors.status && <p className="text-sm text-red-600">{errors.status.message}</p>}
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label>Tags</Label>
            <div className="flex flex-wrap gap-2 mb-2">
              {watchedTags.map((tag) => (
                <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                  {tag}
                  <button type="button" onClick={() => removeTag(tag)} className="ml-1 hover:text-red-600">
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Add a tag..."
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
              />
              <Button type="button" onClick={addTag} variant="outline" size="sm">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              {...register("notes")}
              placeholder="Additional notes about the lead..."
              className={errors.notes ? "border-red-500" : ""}
              rows={4}
            />
            {errors.notes && <p className="text-sm text-red-600">{errors.notes.message}</p>}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-4 pt-4">
            <Button type="submit" disabled={isLoading} className="bg-blue-600 hover:bg-blue-700">
              {isLoading ? "Saving..." : isEditing ? "Update Lead" : "Create Lead"}
            </Button>
            <Button asChild variant="outline">
              <Link href="/buyers">Cancel</Link>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
