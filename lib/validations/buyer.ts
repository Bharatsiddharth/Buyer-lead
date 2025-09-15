import { z } from "zod"

// Base schema (pure ZodObject, extendable)
const buyerBaseSchema = z.object({
  fullName: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name must not exceed 80 characters"),
  email: z.string().email("Invalid email format").optional().or(z.literal("")),
  phone: z.string().regex(/^[0-9]{10,15}$/, "Phone must be 10-15 digits"),
  city: z.enum(["Chandigarh", "Mohali", "Zirakpur", "Panchkula", "Other"]),
  propertyType: z.enum(["Apartment", "Villa", "Plot", "Office", "Retail"]),
  bhk: z.enum(["1", "2", "3", "4", "Studio"]).optional(),
  purpose: z.enum(["Buy", "Rent"]),
  budgetMin: z.number().positive("Budget minimum must be positive").optional(),
  budgetMax: z.number().positive("Budget maximum must be positive").optional(),
  timeline: z.enum(["0-3m", "3-6m", ">6m", "Exploring"]),
  source: z.enum(["Website", "Referral", "Walk-in", "Call", "Other"]),
  status: z
    .enum(["New", "Qualified", "Contacted", "Visited", "Negotiation", "Converted", "Dropped"])
    .default("New"),
  notes: z.string().max(1000, "Notes must not exceed 1000 characters").optional(),
  tags: z.array(z.string()).default([]),
})

// Add refinements (this returns ZodEffects, not extendable anymore)
export const buyerSchema = buyerBaseSchema
  .refine(
    (data) => {
      if (["Apartment", "Villa"].includes(data.propertyType) && !data.bhk) {
        return false
      }
      return true
    },
    {
      message: "BHK is required for Apartment and Villa properties",
      path: ["bhk"],
    },
  )
  .refine(
    (data) => {
      if (data.budgetMin && data.budgetMax && data.budgetMax < data.budgetMin) {
        return false
      }
      return true
    },
    {
      message: "Maximum budget must be greater than or equal to minimum budget",
      path: ["budgetMax"],
    },
  )

export type BuyerFormData = z.infer<typeof buyerSchema>

// ✅ Now extend from the base schema
export const csvRowSchema = buyerBaseSchema.extend({
  status: z
    .enum(["New", "Qualified", "Contacted", "Visited", "Negotiation", "Converted", "Dropped"])
    .optional()
    .default("New"),
})

export type CsvRowData = z.infer<typeof csvRowSchema>
