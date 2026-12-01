/* Wallzz cloud config - values from Supabase > Project Settings > API Keys.
   The publishable key (sb_publishable_...) is PUBLIC by design: it is safe in the browser,
   Row Level Security protects the data. It replaces the old "anon" key.
   NEVER put the secret key (sb_secret_...) or the service_role key here or anywhere in this folder.
   Leave both empty to keep running from the static files. */
self.WALLS_CLOUD = {
  url: 'https://ntmhlnugwbjjoobaemjd.supabase.co',
  anonKey: 'sb_publishable_mM7fd_hiaj5g9zMTK8w9zQ_uDXQruDX'   // publishable key (same role as the old anon key)
};
