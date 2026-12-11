/**
 * Admin Services Management — CRUD + Optional Image Upload
 */
document.addEventListener('DOMContentLoaded', async () => {
  const auth = await window.NP_ADMIN.requireAdmin();
  if (!auth) return;
  const { client } = auth;
  const { escapeHtml, formatPeso, showToast, setButtonLoading } = window.NP_UTILS;

  const tbody = document.getElementById('services-table-body');
  const modal = new bootstrap.Modal(document.getElementById('serviceModal'));
  const form = document.getElementById('service-form');
  let services = [];

  async function loadServices() {
    const { data, error } = await client.from('services').select('*').order('sort_order').order('name');
    if (error) return showToast(error.message, 'danger');
    services = data || [];
    tbody.innerHTML = services.map((s) => `
      <tr>
        <td>
          <div class="fw-semibold text-ivory">${escapeHtml(s.name)}</div>
          <div class="small text-muted-warm">${s.is_addon ? 'Add-on' : 'Primary Service'}</div>
        </td>
        <td>${escapeHtml(s.category)}</td>
        <td class="text-gold fw-semibold">${formatPeso(s.price)}</td>
        <td>${s.duration_minutes} mins</td>
        <td>${s.is_active ? '<span class="badge bg-success-subtle text-success">Active</span>' : '<span class="badge bg-secondary">Disabled</span>'}</td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-gold me-1 edit-srv-btn" data-id="${escapeHtml(s.id)}">Edit</button>
          <button class="btn btn-sm btn-outline-danger del-srv-btn" data-id="${escapeHtml(s.id)}">Delete</button>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('.edit-srv-btn').forEach((b) => b.addEventListener('click', () => openModal(b.dataset.id)));
    tbody.querySelectorAll('.del-srv-btn').forEach((b) => b.addEventListener('click', () => deleteService(b.dataset.id)));
  }

  function openModal(id = null) {
    form.reset();
    document.getElementById('srv-id').value = '';
    document.getElementById('srv-modal-title').textContent = id ? 'Edit Service' : 'Add Service';
    if (id) {
      const s = services.find((x) => x.id === id);
      if (!s) return;
      document.getElementById('srv-id').value = s.id;
      document.getElementById('srv-name').value = s.name;
      document.getElementById('srv-category').value = s.category;
      document.getElementById('srv-price').value = s.price;
      document.getElementById('srv-duration').value = s.duration_minutes;
      document.getElementById('srv-sort').value = s.sort_order;
      document.getElementById('srv-desc').value = s.description || '';
      document.getElementById('srv-image-url').value = s.image_url || '';
      document.getElementById('srv-addon').checked = s.is_addon;
      document.getElementById('srv-active').checked = s.is_active;
    } else {
      document.getElementById('srv-active').checked = true;
    }
    modal.show();
  }

  async function deleteService(id) {
    if (!confirm('Delete this service? (If linked to existing bookings, consider disabling it instead.)')) return;
    const { error } = await client.from('services').delete().eq('id', id);
    if (error) return showToast(error.message, 'danger');
    showToast('Service deleted.', 'success');
    await loadServices();
  }

  document.getElementById('add-service-btn')?.addEventListener('click', () => openModal(null));

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    setButtonLoading(btn, true, 'Saving...');
    try {
      let imageUrl = document.getElementById('srv-image-url').value.trim() || null;
      const file = document.getElementById('srv-image-file').files[0];
      if (file) imageUrl = await window.NP_ADMIN.uploadMedia(file, 'services');

      const payload = {
        name: document.getElementById('srv-name').value.trim(),
        category: document.getElementById('srv-category').value.trim(),
        price: Number(document.getElementById('srv-price').value),
        duration_minutes: parseInt(document.getElementById('srv-duration').value, 10) || 60,
        sort_order: parseInt(document.getElementById('srv-sort').value, 10) || 0,
        description: document.getElementById('srv-desc').value.trim() || null,
        image_url: imageUrl,
        is_addon: document.getElementById('srv-addon').checked,
        is_active: document.getElementById('srv-active').checked
      };

      const id = document.getElementById('srv-id').value;
      const { error } = id
        ? await client.from('services').update(payload).eq('id', id)
        : await client.from('services').insert(payload);

      if (error) throw error;
      showToast('Service saved.', 'success');
      modal.hide();
      await loadServices();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setButtonLoading(btn, false);
    }
  });

  await loadServices();
});
