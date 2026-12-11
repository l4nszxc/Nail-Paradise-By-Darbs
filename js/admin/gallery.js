/**
 * Admin Gallery & Categories Management (Supabase Storage Upload)
 */
document.addEventListener('DOMContentLoaded', async () => {
  const auth = await window.NP_ADMIN.requireAdmin();
  if (!auth) return;
  const { client } = auth;
  const { escapeHtml, showToast, setButtonLoading } = window.NP_UTILS;

  const grid = document.getElementById('admin-gallery-grid');
  const catList = document.getElementById('categories-list');
  const modal = new bootstrap.Modal(document.getElementById('galleryModal'));
  const form = document.getElementById('gallery-form');

  let categories = [];
  let items = [];

  async function loadAll() {
    const [catRes, galRes] = await Promise.all([
      client.from('gallery_categories').select('*').order('sort_order'),
      client.from('gallery').select('*, gallery_categories(name)').order('created_at', { ascending: false })
    ]);
    categories = catRes.data || [];
    items = galRes.data || [];

    // Category select in modal
    const catSelect = document.getElementById('gal-category');
    catSelect.innerHTML = `<option value="">-- Select Category --</option>` +
      categories.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('');

    // Categories chips
    catList.innerHTML = categories.map((c) => `
      <span class="badge bg-dark border border-warning-subtle text-ivory p-2 d-inline-flex align-items-center gap-2">
        ${escapeHtml(c.name)}
        <button type="button" class="btn-close btn-close-white del-cat-btn" style="font-size:0.6rem;" data-id="${escapeHtml(c.id)}"></button>
      </span>
    `).join('');
    catList.querySelectorAll('.del-cat-btn').forEach((b) => b.addEventListener('click', () => deleteCategory(b.dataset.id)));

    // Gallery grid
    grid.innerHTML = items.map((g) => `
      <div class="col-6 col-md-4 col-lg-3">
        <div class="admin-panel p-2 h-100 d-flex flex-column justify-content-between">
          <div>
            <img src="${escapeHtml(g.image_url.startsWith('http') ? g.image_url : '../' + g.image_url)}" alt="${escapeHtml(g.title)}" class="w-100 rounded-3 object-fit-cover mb-2" style="height:180px;">
            <div class="small text-gold">${escapeHtml(g.gallery_categories?.name || 'Uncategorized')}</div>
            <div class="fw-semibold text-ivory small">${escapeHtml(g.title)}</div>
            <div class="small text-muted-warm">${g.is_visible ? 'Public' : 'Hidden'} ${g.is_featured ? '· Featured' : ''}</div>
          </div>
          <div class="d-flex gap-1 mt-2">
            <button class="btn btn-sm btn-outline-gold flex-grow-1 edit-gal-btn" data-id="${escapeHtml(g.id)}">Edit</button>
            <button class="btn btn-sm btn-outline-danger del-gal-btn" data-id="${escapeHtml(g.id)}"><i class="bi bi-trash"></i></button>
          </div>
        </div>
      </div>
    `).join('');

    grid.querySelectorAll('.edit-gal-btn').forEach((b) => b.addEventListener('click', () => openModal(b.dataset.id)));
    grid.querySelectorAll('.del-gal-btn').forEach((b) => b.addEventListener('click', () => deleteItem(b.dataset.id)));
  }

  function openModal(id = null) {
    form.reset();
    document.getElementById('gal-id').value = '';
    document.getElementById('gal-modal-title').textContent = id ? 'Edit Nail Design' : 'Upload Nail Design';
    if (id) {
      const g = items.find((x) => x.id === id);
      if (!g) return;
      document.getElementById('gal-id').value = g.id;
      document.getElementById('gal-title').value = g.title;
      document.getElementById('gal-category').value = g.category_id || '';
      document.getElementById('gal-desc').value = g.description || '';
      document.getElementById('gal-image-url').value = g.image_url;
      document.getElementById('gal-featured').checked = g.is_featured;
      document.getElementById('gal-visible').checked = g.is_visible;
    } else {
      document.getElementById('gal-visible').checked = true;
    }
    modal.show();
  }

  async function deleteItem(id) {
    if (!confirm('Delete this gallery design?')) return;
    const { error } = await client.from('gallery').delete().eq('id', id);
    if (error) return showToast(error.message, 'danger');
    showToast('Design removed.', 'success');
    await loadAll();
  }

  async function deleteCategory(id) {
    if (!confirm('Delete this category?')) return;
    const { error } = await client.from('gallery_categories').delete().eq('id', id);
    if (error) return showToast(error.message, 'danger');
    showToast('Category deleted.', 'success');
    await loadAll();
  }

  document.getElementById('add-gallery-btn')?.addEventListener('click', () => openModal(null));

  document.getElementById('add-category-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('new-cat-name').value.trim();
    if (!name) return;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const { error } = await client.from('gallery_categories').insert({ name, slug });
    if (error) return showToast(error.message, 'danger');
    document.getElementById('new-cat-name').value = '';
    showToast('Category added.', 'success');
    await loadAll();
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    setButtonLoading(btn, true, 'Uploading...');
    try {
      let imageUrl = document.getElementById('gal-image-url').value.trim();
      const file = document.getElementById('gal-image-file').files[0];
      if (file) imageUrl = await window.NP_ADMIN.uploadMedia(file, 'gallery');
      if (!imageUrl) throw new Error('Please upload an image or provide an image URL.');

      const payload = {
        title: document.getElementById('gal-title').value.trim(),
        category_id: document.getElementById('gal-category').value || null,
        description: document.getElementById('gal-desc').value.trim() || null,
        image_url: imageUrl,
        is_featured: document.getElementById('gal-featured').checked,
        is_visible: document.getElementById('gal-visible').checked
      };

      const id = document.getElementById('gal-id').value;
      const { error } = id
        ? await client.from('gallery').update(payload).eq('id', id)
        : await client.from('gallery').insert(payload);

      if (error) throw error;
      showToast('Gallery item saved.', 'success');
      modal.hide();
      await loadAll();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setButtonLoading(btn, false);
    }
  });

  await loadAll();
});
