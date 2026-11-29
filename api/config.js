// Public settings the browser needs. The Supabase URL and publishable (anon) key are safe to expose:
// access is controlled by the row-level security policies in supabase/schema.sql.
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    supabaseUrl: process.env.SUPABASE_URL || null,
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || null,
    aiEnabled: Boolean(process.env.GEMINI_API_KEY),
  });
}
