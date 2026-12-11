/**
 * Admin Promotions Management — CRUD + Banner Upload
 */
document.addEventListener('DOMContentLoaded', async () => {
  const auth = await window.NP_ADMIN.requireAdmin();
  if (!auth) return;
  const { client } = auth;
  const { escapeHtml, formatPeso, formatDate, showToast, setButtonLoading } = window.NP_UTILS;

  const tbody = document.getElementById('promotions-table-body');
  const modal = new bootstrap.Modal(document.getElementById('promoModal'));
  const form = document.getElementById('promo-form');
  let promos = [];

  async function loadPromos() {
    const { data, error } = await client.from('promotions').select('*').order('created_at', { ascending: false });
    if (error) return showToast(error.message, 'danger');
    promos = data || [];
    tbody.innerHTML = promos.map((p) => `
      <tr>
        <td class="fw-semibold text-ivory">${escapeHtml(p.title)}</td>
        <td><span class="text-decoration-line-through text-muted-warm me-1">${formatPeso(p.original_price)}</span> <strong class="text-gold">${formatPeso(p.discounted_price)}</strong></td>
        <td class="small">${formatDate(p.start_date)} – ${formatDate(p.end_date)}</td>
        <td>${p.is_active ? '<span class="badge bg-success-subtle text-success">Active</span>' : '<span class="badge bg-secondary">Inactive</span>'}</td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-gold me-1 edit-promo-btn" data-id="${escapeHtml(p.id)}">Edit</button>
          <button class="btn btn-sm btn-outline-danger del-promo-btn" data-id="${escapeHtml(p.id)}">Delete</button>
        </td>
      </tr>
    `).join('') || `<tr><td colspan="5" class="text-center text-muted-warm py-4">No promotions created yet.</td></tr>`;

    tbody.querySelectorAll('.edit-promo-btn').forEach((b) => b.addEventListener('click', () => openModal(b.dataset.id)));
    tbody.querySelectorAll('.del-promo-btn').forEach((b) => b.addEventListener('click', () => deletePromo(b.dataset.id)));
  }

  function openModal(id = null) {
    form.reset();
    document.getElementById('promo-id').value = '';
    document.getElementById('promo-modal-title').textContent = id ? 'Edit Promotion' : 'Create Promotion';
    if (id) {
      const p = promos.find((x) => x.id === id);
      if (!p) return;
      document.getElementById('promo-id').value = p.id;
      document.getElementById('promo-title').value = p.title;
      document.getElementById('promo-desc').value = p.description || '';
      document.getElementById('promo-orig').value = p.original_price;
      document.getElementById('promo-disc').value = p.discounted_price;
      document.getElementById('promo-start').value = p.start_date;
      document.getElementById('promo-end').value = p.end_date;
      document.getElementById('promo-image-url').value = p.image_url || '';
      document.getElementById('promo-active').checked = p.is_active;
    } else {
      document.getElementById('promo-active').checked = true;
    }
    modal.show();
  }

  async function deletePromo(id) {
    if (!confirm('Delete this promotion?')) return;
    const { error } = await client.from('promotions').delete().eq('id', id);
    if (error) return showToast(error.message, 'danger');
    showToast('Promotion deleted.', 'success');
    await loadPromos();
  }

  document.getElementById('add-promo-btn')?.addEventListener('click', () => openModal(null));

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    setButtonLoading(btn, true, 'Saving...');
    try {
      let imageUrl = document.getElementById('promo-image-url').value.trim() || null;
      const file = document.getElementById('promo-image-file').files[0];
      if (file) imageUrl = await window.NP_ADMIN.uploadMedia(file, 'promotions');

      const payload = {
        title: document.getElementById('promo-title').value.trim(),
        description: document.getElementById('promo-desc').value.trim() || null,
        original_price: Number(document.getElementById('promo-orig').value),
        discounted_price: Number(document.getElementById('promo-disc').value),
        start_date: document.getElementById('promo-start').value,
        end_date: document.getElementById('promo-end').value,
        image_url: imageUrl,
        is_active: document.getElementById('promo-active').checked
      };

      const id = document.getElementById('promo-id').value;
      const { error } = id
        ? await client.from('promotions').update(payload).eq('id', id)
        : await client.from('promotions').insert(payload);

      if (error) throw error;
      showToast('Promotion saved.', 'success');
      modal.hide();
      await loadPromos();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setButtonLoading(btn, false);
    }
  });

  await loadPromos();
});
