/**
 * Admin Authentication Guard, Logout Confirmation Modal & Storage Upload Helper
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

    // Show notice if redirected back from a public page while logged in
    const params = new URLSearchParams(window.location.search);
    if (params.get('notice') === 'logout_required') {
      window.NP_UTILS?.showToast('You are logged in as Admin. Please log out first to access public pages.', 'warning');
      window.history.replaceState({}, '', window.location.pathname);
    }

    this.setupLogoutModal(client);

    return { client, session, profile };
  },

  setupLogoutModal(client) {
    let modalEl = document.getElementById('adminLogoutConfirmModal');
    if (!modalEl) {
      modalEl = document.createElement('div');
      modalEl.id = 'adminLogoutConfirmModal';
      modalEl.className = 'modal fade';
      modalEl.tabIndex = -1;
      modalEl.setAttribute('aria-hidden', 'true');
      modalEl.innerHTML = `
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content modal-content-luxury">
            <div class="modal-header">
              <h5 class="modal-title text-gold"><i class="bi bi-box-arrow-left me-2"></i>Confirm Logout</h5>
              <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body small text-ivory">
              Are you sure you want to log out of the <strong>Nail Paradise By Darbs</strong> Admin Dashboard?
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline-gold btn-sm" data-bs-dismiss="modal">Stay Logged In</button>
              <button type="button" id="confirm-admin-logout-btn" class="btn btn-danger btn-sm px-3">Yes, Log Out</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(modalEl);
    }

    const logoutModal = new bootstrap.Modal(modalEl);

    document.querySelectorAll('.admin-logout-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        logoutModal.show();
      });
    });

    const confirmBtn = document.getElementById('confirm-admin-logout-btn');
    confirmBtn?.addEventListener('click', async () => {
      window.NP_UTILS?.setButtonLoading(confirmBtn, true, 'Logging out...');
      await client.auth.signOut();
      window.location.href = '/admin/login.html';
    });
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
