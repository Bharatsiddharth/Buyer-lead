-- Create rate limiting table
CREATE TABLE IF NOT EXISTS public.rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for efficient cleanup and counting
CREATE INDEX IF NOT EXISTS idx_rate_limits_key_created_at ON public.rate_limits(key, created_at);

-- Enable RLS (though this table doesn't need user-specific policies)
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to manage rate limit entries
CREATE POLICY "rate_limits_all_auth" ON public.rate_limits FOR ALL USING (auth.uid() IS NOT NULL);
