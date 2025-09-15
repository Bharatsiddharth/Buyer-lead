import { createClient } from "@/lib/supabase/server"

interface RateLimitConfig {
  windowMs: number // Time window in milliseconds
  maxRequests: number // Maximum requests per window
}

const defaultConfig: RateLimitConfig = {
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 10, // 10 requests per minute
}

export async function checkRateLimit(
  identifier: string,
  action: string,
  config: RateLimitConfig = defaultConfig,
): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
  try {
    const supabase = await createClient()
    const now = Date.now()
    const windowStart = now - config.windowMs
    const key = `${identifier}:${action}`

    // Clean up old entries (optional, for performance)
    await supabase.from("rate_limits").delete().lt("created_at", new Date(windowStart).toISOString())

    // Count recent requests
    const { count } = await supabase
      .from("rate_limits")
      .select("*", { count: "exact", head: true })
      .eq("key", key)
      .gte("created_at", new Date(windowStart).toISOString())

    const requestCount = count || 0
    const remaining = Math.max(0, config.maxRequests - requestCount - 1)
    const resetTime = now + config.windowMs

    if (requestCount >= config.maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetTime,
      }
    }

    // Record this request
    await supabase.from("rate_limits").insert({
      key,
      created_at: new Date(now).toISOString(),
    })

    return {
      allowed: true,
      remaining,
      resetTime,
    }
  } catch (error) {
    console.error("Rate limit check failed:", error)
    // Fail open - allow the request if rate limiting fails
    return {
      allowed: true,
      remaining: config.maxRequests - 1,
      resetTime: Date.now() + config.windowMs,
    }
  }
}
