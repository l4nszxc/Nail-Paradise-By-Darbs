/**
 * Admin Client Schedule Calendar
 */
document.addEventListener('DOMContentLoaded', async () => {
  const auth = await window.NP_ADMIN.requireAdmin();
  if (!auth) return;
  const { client } = auth;
  const { escapeHtml, formatDate, formatTime12h, formatPeso, statusBadge, getTodayLocalISO } = window.NP_UTILS;

  const gridEl = document.getElementById('cal-days-grid');
  const monthLabel = document.getElementById('cal-month-label');
  const dayTitle = document.getElementById('selected-day-title');
  const dayCount = document.getElementById('selected-day-count');
  const dayClients = document.getElementById('selected-day-clients');

  const todayISO = getTodayLocalISO();
  let currentYear = new Date().getFullYear();
  let currentMonth = new Date().getMonth();
  let selectedDateISO = todayISO;
  let allBookings = [];

  async function loadBookings() {
    const { data, error } = await client
      .from('bookings')
      .select('id, booking_reference, customer_name, contact_number, appointment_date, appointment_time, service_type, total_price, status, inspiration_image_url')
      .in('status', ['pending', 'confirmed', 'completed'])
      .order('appointment_time', { ascending: true });

    if (error) {
      window.NP_UTILS.showToast(error.message, 'danger');
      return;
    }
    allBookings = data || [];
    renderCalendar();
    renderDayPanel(selectedDateISO);
  }

  function renderCalendar() {
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const startDow = firstDay.getDay();
    const totalDays = lastDay.getDate();

    monthLabel.textContent = firstDay.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });

    let html = '';
    for (let i = 0; i < startDow; i++) {
      html += `<div class="cal-cell cal-empty"></div>`;
    }

    for (let d = 1; d <= totalDays; d++) {
      const mm = String(currentMonth + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      const iso = `${currentYear}-${mm}-${dd}`;
      const dayList = allBookings.filter((b) => b.appointment_date === iso);
      const isToday = iso === todayISO ? 'cal-today' : '';
      const isSel = iso === selectedDateISO ? 'cal-selected' : '';

      const chips = dayList.slice(0, 3).map((b) =>
        `<div class="cal-chip cal-chip-${escapeHtml(b.status)}">${formatTime12h(b.appointment_time)} · ${escapeHtml(b.customer_name)}</div>`
      ).join('');
      const extra = dayList.length > 3 ? `<div class="small text-muted-warm" style="font-size:0.65rem;">+${dayList.length - 3} more</div>` : '';

      html += `
        <div class="cal-cell ${isToday} ${isSel}" data-date="${iso}">
          <div class="d-flex justify-content-between align-items-center">
            <span class="small fw-semibold text-ivory">${d}</span>
            ${dayList.length ? `<span class="badge bg-dark border border-warning-subtle text-gold" style="font-size:0.65rem;">${dayList.length}/4</span>` : ''}
          </div>
          ${chips}${extra}
        </div>
      `;
    }

    gridEl.innerHTML = html;
    gridEl.querySelectorAll('.cal-cell[data-date]').forEach((cell) => {
      cell.addEventListener('click', () => {
        selectedDateISO = cell.dataset.date;
        renderCalendar();
        renderDayPanel(selectedDateISO);
      });
    });
  }

  function renderDayPanel(iso) {
    dayTitle.textContent = formatDate(iso);
    const list = allBookings.filter((b) => b.appointment_date === iso);
    dayCount.textContent = `${list.length} / 4 Clients`;

    if (!list.length) {
      dayClients.innerHTML = `<div class="small text-muted-warm py-3">No clients booked on this date.</div>`;
      return;
    }

    dayClients.innerHTML = list.map((b) => `
      <div class="p-3 rounded-3 bg-dark border border-secondary-subtle">
        <div class="d-flex justify-content-between align-items-center mb-1">
          <strong class="text-gold small">${formatTime12h(b.appointment_time)}</strong>
          ${statusBadge(b.status)}
        </div>
        <div class="fw-semibold text-ivory">${escapeHtml(b.customer_name)}</div>
        <div class="small text-muted-warm">${escapeHtml(b.booking_reference)} · ${escapeHtml(b.contact_number)}</div>
        <div class="small text-rose-silver mt-1">${b.service_type === 'home_service' ? 'Home Service' : 'In-Studio'} · ${Number(b.total_price) > 0 ? formatPeso(b.total_price) : 'Pending Price'}</div>
        <div class="mt-2">
          <a href="/admin/bookings.html?manage=${encodeURIComponent(b.id)}" class="btn btn-outline-gold btn-sm py-0 px-2" style="font-size:0.75rem;">Manage in Bookings</a>
        </div>
      </div>
    `).join('');
  }

  document.getElementById('cal-prev-btn')?.addEventListener('click', () => {
    currentMonth--;
    if (currentMonth < 0) { currentMonth = 11; currentYear--; }
    renderCalendar();
  });

  document.getElementById('cal-next-btn')?.addEventListener('click', () => {
    currentMonth++;
    if (currentMonth > 11) { currentMonth = 0; currentYear++; }
    renderCalendar();
  });

  document.getElementById('cal-today-btn')?.addEventListener('click', () => {
    const now = new Date();
    currentYear = now.getFullYear();
    currentMonth = now.getMonth();
    selectedDateISO = todayISO;
    renderCalendar();
    renderDayPanel(selectedDateISO);
  });

  await loadBookings();

  client
    .channel('realtime-calendar-bookings')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => {
      loadBookings();
    })
    .subscribe();
});
