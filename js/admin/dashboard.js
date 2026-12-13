/**
 * Admin Dashboard Overview — KPIs, Activity Chart, Recent & Upcoming Bookings
 */
document.addEventListener('DOMContentLoaded', async () => {
  const auth = await window.NP_ADMIN.requireAdmin();
  if (!auth) return;
  const { client } = auth;
  const { escapeHtml, formatPeso, formatDate, formatTime12h, statusBadge, getTodayLocalISO } = window.NP_UTILS;

  let all = [];
  let chartInstance = null;
  let incomeChartInstance = null;
  let currentPeriod = 'daily';
  let currentIncomePeriod = 'daily';

  async function refreshDashboard() {
    const { data: bookings, error } = await client
      .from('bookings')
      .select('id, booking_reference, customer_name, contact_number, appointment_date, appointment_time, service_type, total_price, status, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      window.NP_UTILS.showToast(error.message, 'danger');
      return;
    }

    all = bookings || [];
    const counts = {
      total: all.length,
      pending: all.filter((b) => b.status === 'pending').length,
      confirmed: all.filter((b) => b.status === 'confirmed').length,
      completed: all.filter((b) => b.status === 'completed').length,
      cancelled: all.filter((b) => b.status === 'cancelled' || b.status === 'rejected').length,
      customers: new Set(all.map((b) => b.contact_number)).size
    };

    document.getElementById('stat-total').textContent = counts.total;
    document.getElementById('stat-pending').textContent = counts.pending;
    document.getElementById('stat-confirmed').textContent = counts.confirmed;
    document.getElementById('stat-completed').textContent = counts.completed;
    document.getElementById('stat-cancelled').textContent = counts.cancelled;
    document.getElementById('stat-customers').textContent = counts.customers;

    // Income Analytics (Day, Last 7 Days, Month, Year, All-Time, Confirmed)
    const today = getTodayLocalISO();
    const d7 = new Date(today + 'T00:00:00');
    d7.setDate(d7.getDate() - 6);
    const weekStartISO = d7.toISOString().slice(0, 10);
    const currentMonthPrefix = today.slice(0, 7);
    const currentYearPrefix = today.slice(0, 4);

    const completedList = all.filter((b) => b.status === 'completed');
    const dayIncome = completedList.filter((b) => b.appointment_date === today).reduce((s, b) => s + Number(b.total_price || 0), 0);
    const weekIncome = completedList.filter((b) => b.appointment_date >= weekStartISO && b.appointment_date <= today).reduce((s, b) => s + Number(b.total_price || 0), 0);
    const monthIncome = completedList.filter((b) => String(b.appointment_date || '').startsWith(currentMonthPrefix)).reduce((s, b) => s + Number(b.total_price || 0), 0);
    const yearIncome = completedList.filter((b) => String(b.appointment_date || '').startsWith(currentYearPrefix)).reduce((s, b) => s + Number(b.total_price || 0), 0);
    const completedIncome = completedList.reduce((s, b) => s + Number(b.total_price || 0), 0);
    const confirmedRevenue = all.filter((b) => b.status === 'confirmed').reduce((s, b) => s + Number(b.total_price || 0), 0);

    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt('income-day', formatPeso(dayIncome));
    setTxt('income-week', formatPeso(weekIncome));
    setTxt('income-month', formatPeso(monthIncome));
    setTxt('income-year', formatPeso(yearIncome));
    setTxt('income-completed', formatPeso(completedIncome));
    setTxt('income-confirmed', formatPeso(confirmedRevenue));

    // Recent Bookings (top 6)
    const recentTbody = document.getElementById('recent-bookings-body');
    if (recentTbody) {
      recentTbody.innerHTML = all.slice(0, 6).map((b) => `
        <tr>
          <td class="fw-semibold text-gold">${escapeHtml(b.booking_reference)}</td>
          <td>${escapeHtml(b.customer_name)}</td>
          <td>${b.service_type === 'home_service' ? 'Home Service' : 'In-Studio'}</td>
          <td>${formatDate(b.appointment_date)} · ${formatTime12h(b.appointment_time)}</td>
          <td>${formatPeso(b.total_price)}</td>
          <td>${statusBadge(b.status)}</td>
        </tr>
      `).join('') || `<tr><td colspan="6" class="text-center text-muted-warm py-4">No bookings yet.</td></tr>`;
    }

    // Upcoming Confirmed Appointments
    const upcoming = all
      .filter((b) => b.status === 'confirmed' && b.appointment_date >= today)
      .sort((a, b) => (a.appointment_date + a.appointment_time).localeCompare(b.appointment_date + b.appointment_time))
      .slice(0, 5);

    const upcomingList = document.getElementById('upcoming-appointments-list');
    if (upcomingList) {
      upcomingList.innerHTML = upcoming.length
        ? upcoming.map((b) => `
          <div class="p-3 rounded-3 bg-dark border border-secondary-subtle mb-2">
            <div class="d-flex justify-content-between align-items-center">
              <strong class="text-ivory">${escapeHtml(b.customer_name)}</strong>
              <span class="small text-gold">${formatDate(b.appointment_date)} · ${formatTime12h(b.appointment_time)}</span>
            </div>
            <div class="small text-muted-warm">${b.service_type === 'home_service' ? 'Home Service' : 'In-Studio'} · ${escapeHtml(b.contact_number)}</div>
          </div>
        `).join('')
        : `<div class="text-muted-warm small py-3">No upcoming confirmed appointments.</div>`;
    }

    renderChart(currentPeriod);
    renderIncomeChart(currentIncomePeriod);
  }
  function renderChart(period = 'daily') {
    currentPeriod = period;
    const ctx = document.getElementById('bookingActivityChart');
    if (!ctx || !window.Chart) return;

    const grouped = {};
    all.forEach((b) => {
      const d = b.appointment_date;
      if (!d) return;
      let key = d;
      if (period === 'monthly') {
        key = d.slice(0, 7);
      } else if (period === 'weekly') {
        const dt = new Date(d + 'T00:00:00');
        const firstDay = new Date(dt.setDate(dt.getDate() - dt.getDay()));
        key = 'Wk ' + firstDay.toISOString().slice(0, 10);
      }
      grouped[key] = (grouped[key] || 0) + 1;
    });

    const labels = Object.keys(grouped).sort().slice(-10);
    const values = labels.map((k) => grouped[k]);

    if (chartInstance) chartInstance.destroy();
    chartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels.length ? labels : ['No Data'],
        datasets: [{
          label: 'Bookings',
          data: values.length ? values : [0],
          backgroundColor: 'rgba(212, 180, 131, 0.75)',
          borderColor: '#ecd4ad',
          borderWidth: 1,
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: '#a69f98' }, grid: { color: 'rgba(255,255,255,0.05)' } },
          y: { beginAtZero: true, ticks: { stepSize: 1, color: '#a69f98' }, grid: { color: 'rgba(255,255,255,0.05)' } }
        }
      }
    });
  }

  function renderIncomeChart(period = 'daily') {
    currentIncomePeriod = period;
    const ctx = document.getElementById('incomeLineChart');
    if (!ctx || !window.Chart) return;

    const grouped = {};
    all.filter((b) => b.status === 'completed').forEach((b) => {
      const d = b.appointment_date;
      if (!d) return;
      let key = d;
      if (period === 'yearly') key = d.slice(0, 4);
      else if (period === 'monthly') key = d.slice(0, 7);
      else if (period === 'weekly') {
        const dt = new Date(d + 'T00:00:00');
        const firstDay = new Date(dt.setDate(dt.getDate() - dt.getDay()));
        key = 'Wk ' + firstDay.toISOString().slice(0, 10);
      }
      grouped[key] = (grouped[key] || 0) + Number(b.total_price || 0);
    });

    const labels = Object.keys(grouped).sort().slice(-12);
    const values = labels.map((k) => grouped[k]);

    if (incomeChartInstance) incomeChartInstance.destroy();
    incomeChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels.length ? labels : ['No Completed Income'],
        datasets: [{
          label: 'Income (₱)',
          data: values.length ? values : [0],
          borderColor: '#c4b5fd',
          backgroundColor: 'rgba(167, 139, 250, 0.16)',
          pointBackgroundColor: '#ecd4ad',
          pointBorderColor: '#a78bfa',
          pointRadius: 4,
          borderWidth: 2.5,
          tension: 0.35,
          fill: true
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: '#a69f98' }, grid: { color: 'rgba(255,255,255,0.05)' } },
          y: { beginAtZero: true, ticks: { color: '#a69f98' }, grid: { color: 'rgba(255,255,255,0.05)' } }
        }
      }
    });
  }

  await refreshDashboard();

  client
    .channel('realtime-dashboard-bookings')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, (payload) => {
      if (payload.eventType === 'INSERT') {
        window.NP_UTILS.showToast('New booking request received!', 'info');
      }
      refreshDashboard();
    })
    .subscribe();

  document.querySelectorAll('[data-chart-period]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-chart-period]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderChart(btn.dataset.chartPeriod);
    });
  });

  document.querySelectorAll('[data-income-period]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-income-period]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderIncomeChart(btn.dataset.incomePeriod);
    });
  });
});
