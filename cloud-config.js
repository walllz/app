/* Walls cloud config - paste the two values from Supabase > Project Settings > API.
   The anon key is PUBLIC by design (safe in the browser; Row Level Security protects the data).
   NEVER put the service_role key here. Leave both empty to keep running from the static files. */
self.WALLS_CLOUD = {
  url: '',      // e.g. 'https://abcdxyz.supabase.co'
  anonKey: ''   // the "anon / public" key (starts with eyJ... or sb_publishable_...)
};
