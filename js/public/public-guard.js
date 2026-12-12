/**
 * Public Page Guard — Prevents logged-in Admins from accessing public pages
 * until they explicitly log out from the Admin Dashboard.
 */
(async function () {
  const { client, isConfigured } = window.NP_SUPABASE || {};
  if (!isConfigured || !client) return;

  try {
    const { data: { session } } = await client.auth.getSession();
    if (!session) return;

    const { data: profile } = await client
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .maybeSingle();

    if (profile?.role === 'admin') {
      window.location.replace('/admin/index.html?notice=logout_required');
    }
  } catch (err) {
    // Allow public view if session check fails
  }
})();
