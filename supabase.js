const SUPABASE_URL = "https://kzierkxxwytocesycksz.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_Eq4tjsCVFMxjJxBG_qO4EQ_UerLLab1";

window.bayarInSupabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
