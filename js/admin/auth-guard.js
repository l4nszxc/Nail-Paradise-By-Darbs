/**
 * Admin Authentication Guard & Shared Storage Upload Helper
 */
window.NP_ADMIN = {
  async requireAdmin() {
    const { client, isConfigured } = window.NP_SUPABASE;
    if (!isConfigured || !client) {
      window.location.href = '/admin/login.html?reason=unconfigured';
      return null;
    }

    const { data: { session }, error } = await client.auth.getSession();
    if (error || !session) {
      window.location.href = '/admin/login.html';
      return null;
    }

    const { data: profile, error: profErr } = await client
      .from('profiles')
      .select('id, full_name, email, role')
      .eq('id', session.user.id)
      .maybeSingle();

    if (profErr || !profile || profile.role !== 'admin') {
      await client.auth.signOut();
      window.location.href = '/admin/login.html?reason=unauthorized';
      return null;
    }

    const adminNameEl = document.getElementById('admin-user-name');
    if (adminNameEl) adminNameEl.textContent = profile.full_name || profile.email;

    document.querySelectorAll('.admin-logout-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await client.auth.signOut();
        window.location.href = '/admin/login.html';
      });
    });

    return { client, session, profile };
  },

  async uploadMedia(file, folder = 'general') {
    const { client } = window.NP_SUPABASE;
    const bucket = window.NP_CONFIG.STORAGE_BUCKET || 'salon-media';
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error: uploadErr } = await client.storage.from(bucket).upload(fileName, file, {
      cacheControl: '3600',
      upsert: false
    });
    if (uploadErr) throw uploadErr;

    const { data } = client.storage.from(bucket).getPublicUrl(fileName);
    return data.publicUrl;
  }
};
