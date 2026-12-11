/**
 * Promotions Page — Active Offers Loader (Filters out expired offers automatically)
 */
document.addEventListener('DOMContentLoaded', async () => {
  const { client, isConfigured } = window.NP_SUPABASE;
  const { escapeHtml, formatPeso, formatDate, getTodayLocalISO } = window.NP_UTILS;
  const container = document.getElementById('promotions-grid');
  if (!container) return;

  const fallbackPromos = [
    {
      title: 'Softgel Glam Duo (Medium + 2 Nail Arts)',
      description: 'Treat yourself to Medium Softgel Extensions paired with any two nail art accents (Chrome, Cat Eye, or French Tips).',
      image_url: 'assets/gallery/design-02-rose-chrome-swirl.jpg',
      original_price: 490,
      discounted_price: 430,
      start_date: getTodayLocalISO(),
      end_date: ''
    },
    {
      title: 'Classic Gel Polish Refresh',
      description: 'Short or Medium Gel Polish with complimentary Line Art or Ombre accent on two feature nails.',
      image_url: 'assets/gallery/design-03-burgundy-polka-french.jpg',
      original_price: 350,
      discounted_price: 299,
      start_date: getTodayLocalISO(),
      end_date: ''
    }
  ];

  let promos = fallbackPromos;
  if (isConfigured) {
    const today = getTodayLocalISO();
    const { data, error } = await client
      .from('promotions')
      .select('*')
      .eq('is_active', true)
      .lte('start_date', today)
      .gte('end_date', today)
      .order('end_date', { ascending: true });
    if (!error && data) promos = data;
  }

  if (promos.length === 0) {
    container.innerHTML = `
      <div class="col-12">
        <div class="luxury-card text-center py-5">
          <i class="bi bi-stars fs-1 text-gold mb-3 d-block"></i>
          <h4 class="text-ivory">No Active Promotions Right Now</h4>
          <p class="text-muted-warm mb-4">All regular Softgel Extensions, Gel Polish, and Nail Art services are available for booking.</p>
          <a href="booking.html" class="btn btn-gold">Book an Appointment</a>
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = promos.map((p) => {
    const savings = Math.max(0, Number(p.original_price) - Number(p.discounted_price));
    return `
      <div class="col-md-6">
        <div class="luxury-card p-0 overflow-hidden d-flex flex-column">
          <div style="height: 260px; overflow: hidden;">
            <img src="${escapeHtml(p.image_url || 'assets/brand/banner.jpg')}" alt="${escapeHtml(p.title)}" class="w-100 h-100 object-fit-cover" loading="lazy">
          </div>
          <div class="p-4 flex-grow-1 d-flex flex-column justify-content-between">
            <div>
              <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="badge bg-warning-subtle text-warning border border-warning-subtle rounded-pill">Active Promo</span>
                ${savings > 0 ? `<span class="small text-success fw-semibold">Save ${formatPeso(savings)}</span>` : ''}
              </div>
              <h3 class="text-ivory mb-2">${escapeHtml(p.title)}</h3>
              <p class="text-muted-warm mb-3">${escapeHtml(p.description || '')}</p>
              ${p.end_date ? `<p class="small text-rose-silver mb-3"><i class="bi bi-calendar-event me-1"></i>Valid until ${formatDate(p.end_date)}</p>` : ''}
            </div>
            <div class="d-flex justify-content-between align-items-center pt-3 border-top border-secondary-subtle">
              <div>
                <span class="text-muted-warm text-decoration-line-through me-2">${formatPeso(p.original_price)}</span>
                <span class="fs-4 fw-bold text-gold">${formatPeso(p.discounted_price)}</span>
              </div>
              <a href="booking.html" class="btn btn-gold">Book This Offer</a>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');
});
