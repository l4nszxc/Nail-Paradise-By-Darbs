/**
 * Shared Supabase Client Initialization
 * Requires @supabase/supabase-js v2 loaded via CDN before this script.
 */
(function () {
  const cfg = window.NP_CONFIG || {};
  const isConfigured =
    cfg.SUPABASE_URL &&
    cfg.SUPABASE_ANON_KEY &&
    !cfg.SUPABASE_URL.includes('YOUR_SUPABASE_URL') &&
    !cfg.SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_PUBLISHABLE_ANON_KEY');

  let client = null;
  if (isConfigured && window.supabase && typeof window.supabase.createClient === 'function') {
    client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
  }

  window.NP_SUPABASE = {
    client,
    isConfigured,
    requireClient() {
      if (!this.client) {
        throw new Error(
          'Supabase is not configured yet. Please set SUPABASE_URL and SUPABASE_ANON_KEY in js/config.js.'
        );
      }
      return this.client;
    }
  };
})();
