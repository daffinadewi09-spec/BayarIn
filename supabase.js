import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://kzierkxxwytocesycksz.supabase.co";

const SUPABASE_ANON_KEY = "sb_publishable_Eq4tjsCVFMxjJxBG_qO4EQ_UerLLab1";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);
