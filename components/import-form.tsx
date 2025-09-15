"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { csvRowSchema, type CsvRowData } from "@/lib/validations/buyer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Upload, Download, CheckCircle, XCircle, AlertCircle } from "lucide-react"
import Link from "next/link"

interface ValidationError {
  row: number
  field: string
  message: string
}

interface ParsedRow {
  row: number
  data: CsvRowData
  isValid: boolean
  errors: ValidationError[]
}

export function ImportForm() {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [parsedData, setParsedData] = useState<ParsedRow[]>([])
  const [importResults, setImportResults] = useState<{
    success: number
    failed: number
    errors: ValidationError[]
  } | null>(null)

  const downloadTemplate = () => {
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
    ]

    const sampleData = [
      "John Doe",
      "john@example.com",
      "9876543210",
      "Chandigarh",
      "Apartment",
      "2",
      "Buy",
      "5000000",
      "7000000",
      "0-3m",
      "Website",
      "Looking for 2BHK in Sector 22",
      "urgent,verified",
      "New",
    ]

    const csvContent = [headers.join(","), sampleData.join(",")].join("\n")
    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "buyer_leads_template.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  const parseCSV = (csvText: string): ParsedRow[] => {
    const lines = csvText.trim().split("\n")
    if (lines.length < 2) {
      throw new Error("CSV must have at least a header row and one data row")
    }

    const headers = lines[0].split(",").map((h) => h.trim().replace(/"/g, ""))
    const expectedHeaders = [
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
    ]

    // Validate headers
    const missingHeaders = expectedHeaders.filter((h) => !headers.includes(h))
    if (missingHeaders.length > 0) {
      throw new Error(`Missing required headers: ${missingHeaders.join(", ")}`)
    }

    const results: ParsedRow[] = []

    for (let i = 1; i < lines.length && i <= 201; i++) {
      // Max 200 rows + header
      const values = lines[i].split(",").map((v) => v.trim().replace(/"/g, ""))
      const rowData: any = {}

      headers.forEach((header, index) => {
        const value = values[index] || ""

        // Convert values to appropriate types
        if (header === "budgetMin" || header === "budgetMax") {
          rowData[header] = value ? Number(value) : undefined
        } else if (header === "tags") {
          rowData[header] = value ? value.split("|").map((t) => t.trim()) : []
        } else if (header === "email" && !value) {
          rowData[header] = undefined
        } else {
          rowData[header] = value || undefined
        }
      })

      // Validate row data
      const validation = csvRowSchema.safeParse(rowData)
      const errors: ValidationError[] = []

      if (!validation.success) {
        validation.error.errors.forEach((err) => {
          errors.push({
            row: i,
            field: err.path.join("."),
            message: err.message,
          })
        })
      }

      results.push({
        row: i,
        data: rowData,
        isValid: validation.success,
        errors,
      })
    }

    return results
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    if (!selectedFile.name.endsWith(".csv")) {
      alert("Please select a CSV file")
      return
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      // 5MB limit
      alert("File size must be less than 5MB")
      return
    }

    setFile(selectedFile)
    setIsProcessing(true)
    setParsedData([])
    setImportResults(null)

    try {
      const text = await selectedFile.text()
      const parsed = parseCSV(text)
      setParsedData(parsed)
    } catch (error) {
      alert(error instanceof Error ? error.message : "Error parsing CSV")
    } finally {
      setIsProcessing(false)
    }
  }

  const handleImport = async () => {
    if (!parsedData.length) return

    setIsProcessing(true)

    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        throw new Error("Not authenticated")
      }

      const validRows = parsedData.filter((row) => row.isValid)
      const results = { success: 0, failed: 0, errors: [] as ValidationError[] }

      // Process in batches to avoid overwhelming the database
      const batchSize = 10
      for (let i = 0; i < validRows.length; i += batchSize) {
        const batch = validRows.slice(i, i + batchSize)

        const buyersToInsert = batch.map((row) => ({
          full_name: row.data.fullName,
          email: row.data.email || null,
          phone: row.data.phone,
          city: row.data.city,
          property_type: row.data.propertyType,
          bhk: ["Apartment", "Villa"].includes(row.data.propertyType) ? row.data.bhk : null,
          purpose: row.data.purpose,
          budget_min: row.data.budgetMin || null,
          budget_max: row.data.budgetMax || null,
          timeline: row.data.timeline,
          source: row.data.source,
          status: row.data.status || "New",
          notes: row.data.notes || null,
          tags: row.data.tags || [],
          owner_id: user.id,
        }))

        const { data: insertedBuyers, error } = await supabase.from("buyers").insert(buyersToInsert).select()

        if (error) {
          console.error("Batch insert error:", error)
          results.failed += batch.length
          batch.forEach((row) => {
            results.errors.push({
              row: row.row,
              field: "general",
              message: error.message,
            })
          })
        } else {
          results.success += insertedBuyers.length

          // Add history entries for successful imports
          const historyEntries = insertedBuyers.map((buyer) => ({
            buyer_id: buyer.id,
            changed_by: user.id,
            diff: { action: "imported", data: buyer },
          }))

          await supabase.from("buyer_history").insert(historyEntries)
        }
      }

      // Add errors for invalid rows
      parsedData
        .filter((row) => !row.isValid)
        .forEach((row) => {
          results.failed++
          results.errors.push(...row.errors)
        })

      setImportResults(results)

      if (results.success > 0) {
        setTimeout(() => {
          router.push("/buyers")
        }, 3000)
      }
    } catch (error) {
      console.error("Import error:", error)
      alert(error instanceof Error ? error.message : "Import failed")
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            CSV Import Instructions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-slate-600 space-y-2">
            <p>• Maximum 200 rows per import</p>
            <p>• File size limit: 5MB</p>
            <p>• Required fields: fullName, phone, city, propertyType, purpose, timeline, source</p>
            <p>• BHK is required for Apartment and Villa properties</p>
            <p>• Tags should be separated by | (pipe) character</p>
            <p>• Budget values should be in INR (numbers only)</p>
          </div>

          <Button onClick={downloadTemplate} variant="outline" className="flex items-center gap-2 bg-transparent">
            <Download className="w-4 h-4" />
            Download Template
          </Button>
        </CardContent>
      </Card>

      {/* File Upload */}
      <Card>
        <CardHeader>
          <CardTitle>Upload CSV File</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <Label htmlFor="csvFile">Select CSV File</Label>
              <Input id="csvFile" type="file" accept=".csv" onChange={handleFileChange} disabled={isProcessing} />
            </div>

            {isProcessing && <div className="text-sm text-slate-600">Processing file...</div>}
          </div>
        </CardContent>
      </Card>

      {/* Preview Results */}
      {parsedData.length > 0 && !importResults && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Import Preview</CardTitle>
              <div className="flex items-center gap-4 text-sm">
                <span className="flex items-center gap-1 text-green-600">
                  <CheckCircle className="w-4 h-4" />
                  {parsedData.filter((r) => r.isValid).length} Valid
                </span>
                <span className="flex items-center gap-1 text-red-600">
                  <XCircle className="w-4 h-4" />
                  {parsedData.filter((r) => !r.isValid).length} Invalid
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {parsedData.filter((r) => !r.isValid).length > 0 && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    {parsedData.filter((r) => !r.isValid).length} rows have validation errors and will be skipped.
                  </AlertDescription>
                </Alert>
              )}

              <div className="overflow-x-auto max-h-96">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Row</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>City</TableHead>
                      <TableHead>Property</TableHead>
                      <TableHead>Errors</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsedData.slice(0, 20).map((row) => (
                      <TableRow key={row.row}>
                        <TableCell>{row.row}</TableCell>
                        <TableCell>
                          {row.isValid ? (
                            <Badge className="bg-green-100 text-green-800">Valid</Badge>
                          ) : (
                            <Badge className="bg-red-100 text-red-800">Invalid</Badge>
                          )}
                        </TableCell>
                        <TableCell>{row.data.fullName}</TableCell>
                        <TableCell>{row.data.phone}</TableCell>
                        <TableCell>{row.data.city}</TableCell>
                        <TableCell>{row.data.propertyType}</TableCell>
                        <TableCell>
                          {row.errors.length > 0 && (
                            <div className="text-xs text-red-600">
                              {row.errors.map((err, i) => (
                                <div key={i}>
                                  {err.field}: {err.message}
                                </div>
                              ))}
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {parsedData.length > 20 && (
                <p className="text-sm text-slate-600">Showing first 20 rows. Total: {parsedData.length} rows</p>
              )}

              <div className="flex items-center gap-4 pt-4">
                <Button
                  onClick={handleImport}
                  disabled={isProcessing || parsedData.filter((r) => r.isValid).length === 0}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {isProcessing ? "Importing..." : `Import ${parsedData.filter((r) => r.isValid).length} Valid Rows`}
                </Button>
                <Button asChild variant="outline">
                  <Link href="/buyers">Cancel</Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Import Results */}
      {importResults && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              Import Complete
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">{importResults.success}</div>
                  <div className="text-sm text-green-700">Successfully Imported</div>
                </div>
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <div className="text-2xl font-bold text-red-600">{importResults.failed}</div>
                  <div className="text-sm text-red-700">Failed to Import</div>
                </div>
              </div>

              {importResults.errors.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Import Errors:</h4>
                  <div className="max-h-40 overflow-y-auto space-y-1">
                    {importResults.errors.slice(0, 10).map((error, i) => (
                      <div key={i} className="text-sm text-red-600 bg-red-50 p-2 rounded">
                        Row {error.row}: {error.field} - {error.message}
                      </div>
                    ))}
                  </div>
                  {importResults.errors.length > 10 && (
                    <p className="text-sm text-slate-600 mt-2">And {importResults.errors.length - 10} more errors...</p>
                  )}
                </div>
              )}

              <div className="text-sm text-slate-600">Redirecting to leads list in 3 seconds...</div>

              <Button asChild className="w-full">
                <Link href="/buyers">View All Leads</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
