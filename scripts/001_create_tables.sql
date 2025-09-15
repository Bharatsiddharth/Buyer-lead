-- Create users profile table for user management
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Create buyers table
CREATE TABLE IF NOT EXISTS public.buyers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL CHECK (length(full_name) >= 2 AND length(full_name) <= 80),
  email TEXT CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  phone TEXT NOT NULL CHECK (phone ~ '^[0-9]{10,15}$'),
  city TEXT NOT NULL CHECK (city IN ('Chandigarh', 'Mohali', 'Zirakpur', 'Panchkula', 'Other')),
  property_type TEXT NOT NULL CHECK (property_type IN ('Apartment', 'Villa', 'Plot', 'Office', 'Retail')),
  bhk TEXT CHECK (bhk IN ('1', '2', '3', '4', 'Studio')),
  purpose TEXT NOT NULL CHECK (purpose IN ('Buy', 'Rent')),
  budget_min INTEGER CHECK (budget_min > 0),
  budget_max INTEGER CHECK (budget_max > 0),
  timeline TEXT NOT NULL CHECK (timeline IN ('0-3m', '3-6m', '>6m', 'Exploring')),
  source TEXT NOT NULL CHECK (source IN ('Website', 'Referral', 'Walk-in', 'Call', 'Other')),
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Qualified', 'Contacted', 'Visited', 'Negotiation', 'Converted', 'Dropped')),
  notes TEXT CHECK (length(notes) <= 1000),
  tags TEXT[] DEFAULT '{}',
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add constraint for budget_max >= budget_min when both are present
ALTER TABLE public.buyers ADD CONSTRAINT budget_max_gte_min 
  CHECK (budget_max IS NULL OR budget_min IS NULL OR budget_max >= budget_min);

-- Add constraint for bhk required for Apartment/Villa
ALTER TABLE public.buyers ADD CONSTRAINT bhk_required_for_residential
  CHECK (
    (property_type IN ('Apartment', 'Villa') AND bhk IS NOT NULL) OR
    (property_type NOT IN ('Apartment', 'Villa'))
  );

-- Enable RLS on buyers
ALTER TABLE public.buyers ENABLE ROW LEVEL SECURITY;

-- Buyers policies - anyone can read, only owner can modify
CREATE POLICY "buyers_select_all" ON public.buyers FOR SELECT USING (true);
CREATE POLICY "buyers_insert_own" ON public.buyers FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "buyers_update_own" ON public.buyers FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "buyers_delete_own" ON public.buyers FOR DELETE USING (auth.uid() = owner_id);

-- Create buyer_history table for tracking changes
CREATE TABLE IF NOT EXISTS public.buyer_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id UUID NOT NULL REFERENCES public.buyers(id) ON DELETE CASCADE,
  changed_by UUID NOT NULL REFERENCES auth.users(id),
  changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  diff JSONB NOT NULL
);

-- Enable RLS on buyer_history
ALTER TABLE public.buyer_history ENABLE ROW LEVEL SECURITY;

-- History policies - anyone can read, only authenticated users can insert
CREATE POLICY "history_select_all" ON public.buyer_history FOR SELECT USING (true);
CREATE POLICY "history_insert_auth" ON public.buyer_history FOR INSERT WITH CHECK (auth.uid() = changed_by);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_buyers_owner_id ON public.buyers(owner_id);
CREATE INDEX IF NOT EXISTS idx_buyers_status ON public.buyers(status);
CREATE INDEX IF NOT EXISTS idx_buyers_city ON public.buyers(city);
CREATE INDEX IF NOT EXISTS idx_buyers_property_type ON public.buyers(property_type);
CREATE INDEX IF NOT EXISTS idx_buyers_timeline ON public.buyers(timeline);
CREATE INDEX IF NOT EXISTS idx_buyers_updated_at ON public.buyers(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_buyer_history_buyer_id ON public.buyer_history(buyer_id);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_buyers_updated_at BEFORE UPDATE ON public.buyers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
