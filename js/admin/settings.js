/**
 * Admin Business Settings, Operating Hours & Unavailable Dates Management
 */
document.addEventListener('DOMContentLoaded', async () => {
  const auth = await window.NP_ADMIN.requireAdmin();
  if (!auth) return;
  const { client } = auth;
  const { escapeHtml, formatDate, showToast, setButtonLoading } = window.NP_UTILS;

  const settingsForm = document.getElementById('settings-form');
  const hoursContainer = document.getElementById('hours-container');
  const unavailList = document.getElementById('unavailable-dates-list');

  async function loadSettings() {
    const [setRes, hrsRes, unavRes] = await Promise.all([
      client.from('business_settings').select('*').eq('id', 1).maybeSingle(),
      client.from('business_hours').select('*').order('day_of_week'),
      client.from('unavailable_dates').select('*').order('unavailable_date')
    ]);

    if (setRes.data) {
      const s = setRes.data;
      document.getElementById('set-name').value = s.business_name || '';
      document.getElementById('set-tagline').value = s.tagline || '';
      document.getElementById('set-desc').value = s.description || '';
      document.getElementById('set-phone').value = s.phone || '';
      document.getElementById('set-email').value = s.email || '';
      document.getElementById('set-address').value = s.address || '';
      document.getElementById('set-fb').value = s.facebook_url || '';
      document.getElementById('set-ig').value = s.instagram_url || '';
      document.getElementById('set-logo-url').value = s.logo_url || '';
      document.getElementById('set-max-daily').value = s.max_daily_bookings ?? 5;
      document.getElementById('set-late-mins').value = s.max_late_minutes ?? 15;
      document.getElementById('set-late-fee').value = s.late_fee ?? 50;
      document.getElementById('set-home-fee').value = s.home_service_fee ?? 100;
      document.getElementById('set-rules').value = s.booking_rules || '';
    }

    if (hrsRes.data && hoursContainer) {
      hoursContainer.innerHTML = hrsRes.data.map((h) => `
        <div class="row g-2 align-items-center mb-2 pb-2 border-bottom border-secondary-subtle hours-row" data-id="${h.id}">
          <div class="col-md-2 fw-semibold text-ivory">${escapeHtml(h.day_name)}</div>
          <div class="col-md-2">
            <label class="form-check-label small">
              <input type="checkbox" class="form-check-input hrs-open me-1" ${h.is_open ? 'checked' : ''}> Open
            </label>
          </div>
          <div class="col-md-8">
            <input type="text" class="form-control form-control-luxury form-control-sm hrs-slots" value="${escapeHtml((h.time_slots || []).join(', '))}" placeholder="09:00, 12:00, 15:00, 18:00">
          </div>
        </div>
      `).join('');
    }

    if (unavRes.data && unavailList) {
      unavailList.innerHTML = unavRes.data.length
        ? unavRes.data.map((u) => `
          <div class="d-flex justify-content-between align-items-center p-2 rounded bg-dark border border-secondary-subtle mb-2">
            <div>
              <strong class="text-gold small">${formatDate(u.unavailable_date)}</strong>
              <span class="small text-muted-warm ms-2">${escapeHtml(u.reason || 'Closed')}</span>
            </div>
            <button type="button" class="btn btn-sm btn-outline-danger del-unav-btn" data-id="${escapeHtml(u.id)}">Remove</button>
          </div>
        `).join('')
        : `<div class="small text-muted-warm">No blocked dates scheduled.</div>`;

      unavailList.querySelectorAll('.del-unav-btn').forEach((b) => {
        b.addEventListener('click', async () => {
          const { error } = await client.from('unavailable_dates').delete().eq('id', b.dataset.id);
          if (error) return showToast(error.message, 'danger');
          showToast('Date unblocked.', 'success');
          await loadSettings();
        });
      });
    }
  }

  settingsForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = settingsForm.querySelector('button[type="submit"]');
    setButtonLoading(btn, true, 'Saving...');
    try {
      let logoUrl = document.getElementById('set-logo-url').value.trim();
      const file = document.getElementById('set-logo-file').files[0];
      if (file) logoUrl = await window.NP_ADMIN.uploadMedia(file, 'brand');

      const { error } = await client.from('business_settings').update({
        business_name: document.getElementById('set-name').value.trim(),
        tagline: document.getElementById('set-tagline').value.trim(),
        description: document.getElementById('set-desc').value.trim(),
        phone: document.getElementById('set-phone').value.trim(),
        email: document.getElementById('set-email').value.trim(),
        address: document.getElementById('set-address').value.trim(),
        facebook_url: document.getElementById('set-fb').value.trim(),
        instagram_url: document.getElementById('set-ig').value.trim(),
        logo_url: logoUrl,
        max_daily_bookings: parseInt(document.getElementById('set-max-daily').value, 10) || 5,
        max_late_minutes: parseInt(document.getElementById('set-late-mins').value, 10) || 15,
        late_fee: Number(document.getElementById('set-late-fee').value) || 50,
        home_service_fee: Number(document.getElementById('set-home-fee').value) || 100,
        booking_rules: document.getElementById('set-rules').value.trim()
      }).eq('id', 1);

      if (error) throw error;
      showToast('Business settings saved.', 'success');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setButtonLoading(btn, false);
    }
  });

  document.getElementById('save-hours-btn')?.addEventListener('click', async function () {
    setButtonLoading(this, true, 'Saving...');
    try {
      const rows = document.querySelectorAll('.hours-row');
      for (const row of rows) {
        const id = parseInt(row.dataset.id, 10);
        const is_open = row.querySelector('.hrs-open').checked;
        const time_slots = row.querySelector('.hrs-slots').value
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const { error } = await client.from('business_hours').update({ is_open, time_slots }).eq('id', id);
        if (error) throw error;
      }
      showToast('Operating hours & time slots updated.', 'success');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setButtonLoading(this, false);
    }
  });

  document.getElementById('add-unavailable-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dateVal = document.getElementById('unav-date').value;
    const reason = document.getElementById('unav-reason').value.trim();
    if (!dateVal) return;
    const { error } = await client.from('unavailable_dates').insert({ unavailable_date: dateVal, reason: reason || 'Closed' });
    if (error) return showToast(error.message, 'danger');
    document.getElementById('unav-date').value = '';
    document.getElementById('unav-reason').value = '';
    showToast('Blocked date added.', 'success');
    await loadSettings();
  });

  await loadSettings();
});
