/* =====================================================================
   YarnBuddy – Supabase configuration
   =====================================================================
   >>> THIS IS THE ONLY FILE YOU NEED TO EDIT <<<

   Where to find the two values:
   Supabase Dashboard → your project → Project Settings → API (or "API Keys")
     • Project URL                  → "https://rtbdyjptgnexxaogctim.supabase.co";
     • anon / publishable key       → "sb_publishable_7ZYfqfoS7FoHFJ5AqaSF2w_vqpDQiYU";

   The anon/publishable key is DESIGNED to be public – it is safe in website code
   because Row Level Security (see sql/supabase-setup.sql) controls what it can do.

   NEVER paste the "service_role" / "secret" key here. It bypasses all security.
   ===================================================================== */

const SUPABASE_URL      = "https://rtbdyjptgnexxaogctim.supabase.co";        // e.g. https://abcdefghijkl.supabase.co
const SUPABASE_ANON_KEY = "sb_publishable_7ZYfqfoS7FoHFJ5AqaSF2w_vqpDQiYU";

// Name of the storage bucket created by the SQL script. Leave as is.
const SUPABASE_BUCKET = "product-images";

/* ---------------------- no need to edit below this line ---------------------- */
const supabaseConfigured =
  /^https:\/\/.+\.supabase\.(co|in)\/?$/i.test(SUPABASE_URL) &&
  SUPABASE_ANON_KEY.length > 20 &&
  !/^YOUR_/.test(SUPABASE_ANON_KEY);

// (not named "supabase" – that name is used by the library itself)
let sb = null;
if (supabaseConfigured && window.supabase && typeof window.supabase.createClient === "function") {
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
} else if (supabaseConfigured) {
  console.error("[YarnBuddy] The Supabase library failed to load (check your internet connection).");
} else {
  console.warn("[YarnBuddy] Supabase is not configured yet – edit js/supabase.js. Showing sample products.");
}
