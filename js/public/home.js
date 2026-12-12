/**
 * Home Page Dynamic Data Loader (Featured Promotions, Featured Gallery, Services)
 */
document.addEventListener('DOMContentLoaded', async () => {
  const { client, isConfigured } = window.NP_SUPABASE;
  const { escapeHtml, formatPeso, formatDate } = window.NP_UTILS;

  const fallbackPromos = [
    {
      title: 'Softgel Glam Duo (Medium + 2 Nail Arts)',
      description: 'Medium Softgel Extensions paired with any two nail art accents (Chrome, Cat Eye, or French Tips).',
      image_url: 'assets/gallery/design-02-rose-chrome-swirl.jpg',
      original_price: 490,
      discounted_price: 430,
      end_date: ''
    },
    {
      title: 'Classic Gel Polish Refresh',
      description: 'Short or Medium Gel Polish with complimentary Line Art or Ombre accent on two feature nails.',
      image_url: 'assets/gallery/design-03-burgundy-polka-french.jpg',
      original_price: 350,
      discounted_price: 299,
      end_date: ''
    }
  ];

  const fallbackGallery = [
    { id: '1', title: 'Rose Chrome 3D Swirl', image_url: 'assets/gallery/design-02-rose-chrome-swirl.jpg', category: 'Luxury & 3D Nails' },
    { id: '2', title: 'Burgundy Polka French Tips', image_url: 'assets/gallery/design-03-burgundy-polka-french.jpg', category: 'French Tips' },
    { id: '3', title: 'Silver Celestial Chrome', image_url: 'assets/gallery/design-05-silver-celestial-chrome.jpg', category: 'Chrome & Cat Eye' },
    { id: '4', title: 'Royal Sapphire & Pearl 3D', image_url: 'assets/gallery/design-06-royal-blue-pearl-3d.jpg', category: 'Luxury & 3D Nails' },
    { id: '5', title: 'Espresso Tortoiseshell & 3D Flora', image_url: 'assets/gallery/design-07-espresso-tortoiseshell-flora.jpg', category: 'Blooming & Tortoiseshell' },
    { id: '6', title: 'Velvet Cat Eye & Gold Tips', image_url: 'assets/gallery/design-09-velvet-cateye-gold-tips.jpg', category: 'Chrome & Cat Eye' }
  ];

  const fallbackServices = [
    { name: 'Softgel Extension — Short', category: 'Softgel Extension', price: 400, duration_minutes: 120 },
    { name: 'Softgel Extension — Medium', category: 'Softgel Extension', price: 450, duration_minutes: 135 },
    { name: 'Softgel Extension — Long', category: 'Softgel Extension', price: 500, duration_minutes: 150 },
    { name: 'Softgel Extension — Extra Long', category: 'Softgel Extension', price: 550, duration_minutes: 180 },
    { name: 'Gel Polish — Short', category: 'Gel Polish', price: 280, duration_minutes: 90 },
    { name: 'Gel Polish — Medium', category: 'Gel Polish', price: 320, duration_minutes: 90 },
    { name: 'Removal — My Work', category: 'Removal', price: 100, duration_minutes: 30 },
    { name: 'Removal — Foreign Work', category: 'Removal', price: 150, duration_minutes: 45 }
  ];

  // 1. Featured Promotions
  const promoContainer = document.getElementById('home-promotions-grid');
  if (promoContainer) {
    let promos = fallbackPromos;
    if (isConfigured) {
      const today = window.NP_UTILS.getTodayLocalISO();
      const { data, error } = await client
        .from('promotions')
        .select('*')
        .eq('is_active', true)
        .lte('start_date', today)
        .gte('end_date', today)
        .order('created_at', { ascending: false })
        .limit(3);
      if (!error && data && data.length > 0) promos = data;
      else if (!error && data && data.length === 0) promos = [];
    }

    if (promos.length === 0) {
      promoContainer.innerHTML = `<div class="col-12 text-center text-muted-warm py-4">No active promotions right now. Check back soon or explore our full service menu!</div>`;
    } else {
      promoContainer.innerHTML = promos.map((p) => `
        <div class="col-md-6">
          <div class="luxury-card p-0 overflow-hidden d-flex flex-column flex-sm-row">
            <img src="${escapeHtml(p.image_url || 'assets/brand/banner.jpg')}" alt="${escapeHtml(p.title)}" class="object-fit-cover" style="width: 100%; max-width: 210px; min-height: 210px;" loading="lazy">
            <div class="p-4 d-flex flex-column justify-content-between flex-grow-1">
              <div>
                <span class="badge bg-warning-subtle text-warning border border-warning-subtle rounded-pill mb-2">Limited Offer</span>
                <h4 class="text-ivory mb-2">${escapeHtml(p.title)}</h4>
                <p class="text-muted-warm small mb-3">${escapeHtml(p.description || '')}</p>
              </div>
              <div class="d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div>
                  <span class="text-muted-warm text-decoration-line-through small me-2">${formatPeso(p.original_price)}</span>
                  <span class="fs-5 fw-bold text-gold">${formatPeso(p.discounted_price)}</span>
                </div>
                <a href="booking.html" class="btn btn-sm btn-gold">Book Offer</a>
              </div>
            </div>
          </div>
        </div>
      `).join('');
    }
  }

  // 2. Featured Gallery
  const galleryContainer = document.getElementById('home-gallery-grid');
  if (galleryContainer) {
    let items = fallbackGallery;
    if (isConfigured) {
      const { data, error } = await client
        .from('gallery')
        .select('id, title, image_url, is_featured, gallery_categories(name)')
        .eq('is_visible', true)
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(6);
      if (!error && data && data.length > 0) {
        items = data.map((d) => ({
          id: d.id,
          title: d.title,
          image_url: d.image_url,
          category: d.gallery_categories?.name || 'Nail Art'
        }));
      }
    }

    galleryContainer.innerHTML = items.map((item) => `
      <div class="col-6 col-md-4">
        <a href="gallery.html" class="text-decoration-none">
          <div class="gallery-card">
            <div class="gallery-img-wrap">
              <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.title)}" loading="lazy">
            </div>
            <div class="p-3">
              <div class="small text-gold text-uppercase" style="letter-spacing:0.08em;font-size:0.7rem;">${escapeHtml(item.category)}</div>
              <h5 class="text-ivory mb-0 mt-1 fs-6">${escapeHtml(item.title)}</h5>
            </div>
          </div>
        </a>
      </div>
    `).join('');
  }

  // 3. Popular Services
  const servicesContainer = document.getElementById('home-services-grid');
  if (servicesContainer) {
    let services = fallbackServices;
    if (isConfigured) {
      const { data, error } = await client
        .from('services')
        .select('name, category, price, duration_minutes')
        .eq('is_active', true)
        .eq('is_addon', false)
        .order('sort_order', { ascending: true })
        .limit(8);
      if (!error && data && data.length > 0) services = data;
    }

    servicesContainer.innerHTML = services.map((s) => `
      <div class="col-md-6 col-lg-3">
        <div class="luxury-card d-flex flex-column justify-content-between">
          <div>
            <span class="small text-rose-silver text-uppercase" style="letter-spacing:0.1em;font-size:0.72rem;">${escapeHtml(s.category)}</span>
            <h5 class="text-ivory mt-1 mb-2">${escapeHtml(s.name)}</h5>
          </div>
          <div class="d-flex justify-content-between align-items-center pt-3 border-top border-secondary-subtle">
            <span class="fs-5 fw-bold text-gold">${formatPeso(s.price)}</span>
            <a href="booking.html" class="small text-gold text-decoration-none fw-medium">Book Now <i class="bi bi-arrow-right ms-1"></i></a>
          </div>
        </div>
      </div>
    `).join('');
  }
});
