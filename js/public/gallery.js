/**
 * Gallery Page — Dynamic Categories, Filtering, Lazy Loading & Lightbox Modal
 */
document.addEventListener('DOMContentLoaded', async () => {
  const { client, isConfigured } = window.NP_SUPABASE;
  const { escapeHtml } = window.NP_UTILS;

  const filterBar = document.getElementById('gallery-filters');
  const grid = document.getElementById('gallery-grid');
  const lightboxEl = document.getElementById('galleryLightboxModal');
  const lightboxModal = lightboxEl ? new bootstrap.Modal(lightboxEl) : null;

  const fallbackCategories = [
    { id: 'cat-1', name: 'French Tips', slug: 'french-tips' },
    { id: 'cat-2', name: 'Luxury & 3D Nails', slug: 'luxury-3d' },
    { id: 'cat-3', name: 'Chrome & Cat Eye', slug: 'chrome-cat-eye' },
    { id: 'cat-4', name: 'Blooming & Tortoiseshell', slug: 'blooming-tortoiseshell' },
    { id: 'cat-5', name: 'Playful & Seasonal', slug: 'playful-seasonal' }
  ];

  const fallbackItems = [
    { id: 'g1', category_id: 'cat-5', category_name: 'Playful & Seasonal', title: 'Playful Polka & Starburst Mix', description: 'Vibrant pink, cherry red, and butter-yellow nail art with hand-painted polka dots and stars.', image_url: 'assets/gallery/design-01-playful-polka-stars.jpg' },
    { id: 'g2', category_id: 'cat-2', category_name: 'Luxury & 3D Nails', title: 'Rose Chrome 3D Swirl', description: 'Metallic rose-pink 3D sculpted swirls paired with iridescent aura & crystal accents.', image_url: 'assets/gallery/design-02-rose-chrome-swirl.jpg' },
    { id: 'g3', category_id: 'cat-1', category_name: 'French Tips', title: 'Burgundy Polka French Tips', description: 'Deep wine-red glossy nails paired with delicate white polka dot French tips.', image_url: 'assets/gallery/design-03-burgundy-polka-french.jpg' },
    { id: 'g4', category_id: 'cat-1', category_name: 'French Tips', title: 'Butter & Mocha Gold French', description: 'Creamy butter yellow and espresso brown French tips finished with gold chrome lines.', image_url: 'assets/gallery/design-04-butter-mocha-french.jpg' },
    { id: 'g5', category_id: 'cat-3', category_name: 'Chrome & Cat Eye', title: 'Silver Celestial Chrome', description: 'Liquid silver chrome flames, 3D starbursts, and micro-rhinestone accents.', image_url: 'assets/gallery/design-05-silver-celestial-chrome.jpg' },
    { id: 'g6', category_id: 'cat-2', category_name: 'Luxury & 3D Nails', title: 'Royal Sapphire & Pearl 3D', description: 'Cobalt blue glossy set accented with sculpted silver frames and luminous pearls.', image_url: 'assets/gallery/design-06-royal-blue-pearl-3d.jpg' },
    { id: 'g7', category_id: 'cat-4', category_name: 'Blooming & Tortoiseshell', title: 'Espresso Tortoiseshell & 3D Flora', description: 'Rich tortoiseshell blooming gel paired with sculpted 3D white blossoms and gold beads.', image_url: 'assets/gallery/design-07-espresso-tortoiseshell-flora.jpg' },
    { id: 'g8', category_id: 'cat-3', category_name: 'Chrome & Cat Eye', title: 'Blush Aura & Silver Bows', description: 'Soft pink-white aura ombre with metallic silver 3D bows, hearts, and gem centers.', image_url: 'assets/gallery/design-08-blush-aura-bow-chrome.jpg' },
    { id: 'g9', category_id: 'cat-3', category_name: 'Chrome & Cat Eye', title: 'Velvet Cat Eye & Gold Tips', description: 'Deep plum magnetic cat-eye shimmer framed with textured molten gold French tips.', image_url: 'assets/gallery/design-09-velvet-cateye-gold-tips.jpg' },
    { id: 'g10', category_id: 'cat-4', category_name: 'Blooming & Tortoiseshell', title: 'Chocolate Bloom & Tortie French', description: 'Warm mocha blooming florals paired with classic tortoiseshell and gold charm French tips.', image_url: 'assets/gallery/design-10-chocolate-bloom-french.jpg' }
  ];

  let categories = fallbackCategories;
  let allItems = fallbackItems;
  let activeCat = 'all';

  if (isConfigured) {
    const [catRes, galRes] = await Promise.all([
      client.from('gallery_categories').select('id, name, slug').eq('is_active', true).order('sort_order'),
      client.from('gallery').select('id, category_id, title, description, image_url, gallery_categories(name)').eq('is_visible', true).order('created_at', { ascending: false })
    ]);
    if (!catRes.error && catRes.data) categories = catRes.data;
    if (!galRes.error && galRes.data && galRes.data.length > 0) {
      allItems = galRes.data.map((g) => ({
        ...g,
        category_name: g.gallery_categories?.name || 'Nail Design'
      }));
    }
  }

  function renderFilters() {
    if (!filterBar) return;
    const pills = [
      `<button type="button" class="filter-pill ${activeCat === 'all' ? 'active' : ''}" data-cat="all">All Designs</button>`,
      ...categories.map(
        (c) => `<button type="button" class="filter-pill ${activeCat === c.id ? 'active' : ''}" data-cat="${escapeHtml(c.id)}">${escapeHtml(c.name)}</button>`
      )
    ];
    filterBar.innerHTML = pills.join('');
    filterBar.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.cat;
        renderFilters();
        renderGrid();
      });
    });
  }

  function renderGrid() {
    if (!grid) return;
    const filtered = activeCat === 'all' ? allItems : allItems.filter((i) => i.category_id === activeCat);
    if (filtered.length === 0) {
      grid.innerHTML = `<div class="col-12 text-center py-5 text-muted-warm">No nail designs found in this category yet.</div>`;
      return;
    }

    grid.innerHTML = filtered.map((item) => `
      <div class="col-6 col-md-4 col-lg-3">
        <div class="gallery-card h-100" data-id="${escapeHtml(item.id)}">
          <div class="gallery-img-wrap">
            <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.title)}" loading="lazy">
          </div>
          <div class="p-3">
            <div class="small text-gold text-uppercase" style="font-size:0.7rem;letter-spacing:0.08em;">${escapeHtml(item.category_name)}</div>
            <h5 class="text-ivory fs-6 mt-1 mb-1">${escapeHtml(item.title)}</h5>
            <p class="text-muted-warm small mb-0 text-truncate">${escapeHtml(item.description || '')}</p>
          </div>
        </div>
      </div>
    `).join('');

    grid.querySelectorAll('.gallery-card').forEach((card) => {
      card.addEventListener('click', () => {
        const item = allItems.find((x) => x.id === card.dataset.id);
        if (!item || !lightboxModal) return;
        document.getElementById('lightbox-img').src = item.image_url;
        document.getElementById('lightbox-img').alt = item.title;
        document.getElementById('lightbox-category').textContent = item.category_name;
        document.getElementById('lightbox-title').textContent = item.title;
        document.getElementById('lightbox-desc').textContent = item.description || '';
        document.getElementById('lightbox-book-btn').href = `booking.html?design=${encodeURIComponent(item.id)}`;
        lightboxModal.show();
      });
    });
  }

  renderFilters();
  renderGrid();
});
