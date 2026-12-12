// Supabase Edge Function entry point: `api`.
// Keep the implementation in /api/edge/index.ts so the REST router has one source of truth.
// This wrapper is the conventional Supabase path used by `supabase functions deploy api`.
import "../../../api/edge/index.ts";
