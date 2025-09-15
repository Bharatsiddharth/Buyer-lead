"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Edit,
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  Home,
  Calendar,
  DollarSign,
  User,
  Clock,
  Tag,
  FileText,
  History,
  CheckCircle,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

interface Buyer {
  id: string
  full_name: string
  email?: string
  phone: string
  city: string
  property_type: string
  bhk?: string
  purpose: string
  budget_min?: number
  budget_max?: number
  timeline: string
  source: string
  status: string
  notes?: string
  tags: string[]
  owner_id: string
  created_at: string
  updated_at: string
}

interface HistoryEntry {
  id: string
  changed_at: string
  diff: any
  profiles: {
    full_name: string
    email: string
  }
}

interface BuyerDetailsProps {
  buyer: Buyer
  history: HistoryEntry[]
  currentUser: { id: string }
}

const statusColors = {
  New: "bg-blue-100 text-blue-800",
  Qualified: "bg-green-100 text-green-800",
  Contacted: "bg-yellow-100 text-yellow-800",
  Visited: "bg-purple-100 text-purple-800",
  Negotiation: "bg-orange-100 text-orange-800",
  Converted: "bg-emerald-100 text-emerald-800",
  Dropped: "bg-red-100 text-red-800",
}

export function BuyerDetails({ buyer, history, currentUser }: BuyerDetailsProps) {
  const router = useRouter()
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)
  const [statusUpdateError, setStatusUpdateError] = useState<string | null>(null)

  const canEdit = buyer.owner_id === currentUser.id

  const formatBudget = (min?: number, max?: number) => {
    if (!min && !max) return "Not specified"
    if (min && max) return `₹${min.toLocaleString()} - ₹${max.toLocaleString()}`
    if (min) return `₹${min.toLocaleString()}+`
    if (max) return `Up to ₹${max.toLocaleString()}`
    return "Not specified"
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const handleStatusUpdate = async (newStatus: string) => {
    if (!canEdit || newStatus === buyer.status) return

    setIsUpdatingStatus(true)
    setStatusUpdateError(null)

    try {
      const supabase = createClient()

      const { error } = await supabase.from("buyers").update({ status: newStatus }).eq("id", buyer.id)

      if (error) throw error

      // Add history entry
      await supabase.from("buyer_history").insert({
        buyer_id: buyer.id,
        changed_by: currentUser.id,
        diff: {
          action: "status_updated",
          old_status: buyer.status,
          new_status: newStatus,
        },
      })

      // Refresh the page to show updated data
      router.refresh()
    } catch (error) {
      console.error("Status update error:", error)
      setStatusUpdateError(error instanceof Error ? error.message : "Failed to update status")
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const renderHistoryEntry = (entry: HistoryEntry) => {
    const { diff } = entry

    if (diff.action === "created") {
      return (
        <div className="flex items-start gap-3 p-4 bg-green-50 rounded-lg">
          <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
          <div>
            <div className="font-medium text-green-800">Lead Created</div>
            <div className="text-sm text-green-700">Created by {entry.profiles.full_name}</div>
            <div className="text-xs text-green-600 mt-1">{formatDate(entry.changed_at)}</div>
          </div>
        </div>
      )
    }

    if (diff.action === "updated") {
      return (
        <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-lg">
          <Edit className="w-5 h-5 text-blue-600 mt-0.5" />
          <div>
            <div className="font-medium text-blue-800">Lead Updated</div>
            <div className="text-sm text-blue-700">Updated by {entry.profiles.full_name}</div>
            <div className="text-xs text-blue-600 mt-1">{formatDate(entry.changed_at)}</div>
          </div>
        </div>
      )
    }

    if (diff.action === "status_updated") {
      return (
        <div className="flex items-start gap-3 p-4 bg-yellow-50 rounded-lg">
          <Tag className="w-5 h-5 text-yellow-600 mt-0.5" />
          <div>
            <div className="font-medium text-yellow-800">Status Changed</div>
            <div className="text-sm text-yellow-700">
              From{" "}
              <Badge variant="outline" className="mx-1">
                {diff.old_status}
              </Badge>
              to{" "}
              <Badge variant="outline" className="mx-1">
                {diff.new_status}
              </Badge>
            </div>
            <div className="text-sm text-yellow-700">Changed by {entry.profiles.full_name}</div>
            <div className="text-xs text-yellow-600 mt-1">{formatDate(entry.changed_at)}</div>
          </div>
        </div>
      )
    }

    if (diff.action === "imported") {
      return (
        <div className="flex items-start gap-3 p-4 bg-purple-50 rounded-lg">
          <FileText className="w-5 h-5 text-purple-600 mt-0.5" />
          <div>
            <div className="font-medium text-purple-800">Imported from CSV</div>
            <div className="text-sm text-purple-700">Imported by {entry.profiles.full_name}</div>
            <div className="text-xs text-purple-600 mt-1">{formatDate(entry.changed_at)}</div>
          </div>
        </div>
      )
    }

    return (
      <div className="flex items-start gap-3 p-4 bg-slate-50 rounded-lg">
        <History className="w-5 h-5 text-slate-600 mt-0.5" />
        <div>
          <div className="font-medium text-slate-800">Activity</div>
          <div className="text-sm text-slate-700">By {entry.profiles.full_name}</div>
          <div className="text-xs text-slate-600 mt-1">{formatDate(entry.changed_at)}</div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button asChild variant="ghost" size="sm">
            <Link href="/buyers">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Leads
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-slate-900">{buyer.full_name}</h1>
            <p className="text-slate-600">Lead Details</p>
          </div>
        </div>
        {canEdit && (
          <Button asChild className="bg-blue-600 hover:bg-blue-700">
            <Link href={`/buyers/${buyer.id}/edit`}>
              <Edit className="w-4 h-4 mr-2" />
              Edit Lead
            </Link>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Contact Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-slate-500" />
                  <div>
                    <div className="text-sm text-slate-500">Phone</div>
                    <div className="font-medium">{buyer.phone}</div>
                  </div>
                </div>
                {buyer.email && (
                  <div className="flex items-center gap-3">
                    <Mail className="w-4 h-4 text-slate-500" />
                    <div>
                      <div className="text-sm text-slate-500">Email</div>
                      <div className="font-medium">{buyer.email}</div>
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-slate-500" />
                  <div>
                    <div className="text-sm text-slate-500">City</div>
                    <div className="font-medium">{buyer.city}</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Property Requirements */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Home className="w-5 h-5" />
                Property Requirements
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <div className="text-sm text-slate-500">Property Type</div>
                  <div className="font-medium">{buyer.property_type}</div>
                </div>
                {buyer.bhk && (
                  <div>
                    <div className="text-sm text-slate-500">BHK</div>
                    <div className="font-medium">{buyer.bhk}</div>
                  </div>
                )}
                <div>
                  <div className="text-sm text-slate-500">Purpose</div>
                  <div className="font-medium">{buyer.purpose}</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <DollarSign className="w-4 h-4 text-slate-500" />
                <div>
                  <div className="text-sm text-slate-500">Budget</div>
                  <div className="font-medium">{formatBudget(buyer.budget_min, buyer.budget_max)}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Additional Information */}
          <Card>
            <CardHeader>
              <CardTitle>Additional Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-slate-500" />
                  <div>
                    <div className="text-sm text-slate-500">Timeline</div>
                    <div className="font-medium">{buyer.timeline}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-slate-500" />
                  <div>
                    <div className="text-sm text-slate-500">Source</div>
                    <div className="font-medium">{buyer.source}</div>
                  </div>
                </div>
              </div>

              {buyer.tags && buyer.tags.length > 0 && (
                <div>
                  <div className="text-sm text-slate-500 mb-2">Tags</div>
                  <div className="flex flex-wrap gap-2">
                    {buyer.tags.map((tag) => (
                      <Badge key={tag} variant="secondary">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {buyer.notes && (
                <div>
                  <div className="text-sm text-slate-500 mb-2">Notes</div>
                  <div className="text-sm bg-slate-50 p-3 rounded-md">{buyer.notes}</div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status & Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Status & Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-sm text-slate-500 mb-2">Current Status</div>
                <Badge className={statusColors[buyer.status as keyof typeof statusColors]}>{buyer.status}</Badge>
              </div>

              {canEdit && (
                <div>
                  <div className="text-sm text-slate-500 mb-2">Quick Status Update</div>
                  <Select value={buyer.status} onValueChange={handleStatusUpdate} disabled={isUpdatingStatus}>
                    <SelectTrigger>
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
                  {statusUpdateError && (
                    <Alert className="mt-2">
                      <AlertDescription className="text-red-600">{statusUpdateError}</AlertDescription>
                    </Alert>
                  )}
                </div>
              )}

              <div className="pt-2 border-t">
                <div className="text-sm text-slate-500 space-y-1">
                  <div>Created: {formatDate(buyer.created_at)}</div>
                  <div>Updated: {formatDate(buyer.updated_at)}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent History */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {history.length > 0 ? (
                  history.slice(0, 5).map((entry) => <div key={entry.id}>{renderHistoryEntry(entry)}</div>)
                ) : (
                  <div className="text-sm text-slate-500 text-center py-4">No activity history available</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
