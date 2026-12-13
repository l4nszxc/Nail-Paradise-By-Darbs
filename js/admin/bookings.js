/**
 * Admin Booking Management — Search, Filter, Status Transitions, Notes & History
 */
document.addEventListener('DOMContentLoaded', async () => {
  const auth = await window.NP_ADMIN.requireAdmin();
  if (!auth) return;
  const { client } = auth;
  const { escapeHtml, formatPeso, formatDate, formatTime12h, statusBadge, showToast } = window.NP_UTILS;

  const tbody = document.getElementById('bookings-table-body');
  const searchInput = document.getElementById('filter-search');
  const statusSelect = document.getElementById('filter-status');
  const dateInput = document.getElementById('filter-date');

  const detailModal = new bootstrap.Modal(document.getElementById('bookingDetailModal'));
  const statusConfirmModal = new bootstrap.Modal(document.getElementById('statusActionConfirmModal'));
  let allBookings = [];
  let activeBooking = null;
  let pendingActionStatus = null;

  async function loadBookings() {
    const { data, error } = await client
      .from('bookings')
      .select('*, services(name), gallery(title)')
      .order('appointment_date', { ascending: false })
      .order('appointment_time', { ascending: true });

    if (error) {
      showToast(error.message, 'danger');
      return;
    }
    allBookings = data || [];
    renderTable();
  }

  function renderTable() {
    const q = (searchInput.value || '').trim().toLowerCase();
    const st = statusSelect.value;
    const dt = dateInput.value;

    const filtered = allBookings.filter((b) => {
      const matchQ = !q || b.customer_name.toLowerCase().includes(q) || b.booking_reference.toLowerCase().includes(q) || b.contact_number.includes(q);
      const matchSt = !st || b.status === st;
      const matchDt = !dt || b.appointment_date === dt;
      return matchQ && matchSt && matchDt;
    });

    tbody.innerHTML = filtered.length
      ? filtered.map((b) => `
        <tr>
          <td class="fw-semibold text-gold">${escapeHtml(b.booking_reference)}</td>
          <td>
            <div>${escapeHtml(b.customer_name)}</div>
            <div class="small text-muted-warm">${escapeHtml(b.contact_number)}</div>
          </td>
          <td>
            <div class="fw-medium text-ivory">${b.service_type === 'home_service' ? 'Home Service' : 'In-Studio'}</div>
          </td>
          <td>${formatDate(b.appointment_date)}<br><span class="small text-gold">${formatTime12h(b.appointment_time)}</span></td>
          <td>${formatPeso(b.total_price)}</td>
          <td>${statusBadge(b.status)}</td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-gold view-booking-btn" data-id="${escapeHtml(b.id)}">Manage</button>
          </td>
        </tr>
      `).join('')
      : `<tr><td colspan="7" class="text-center text-muted-warm py-4">No bookings match your filters.</td></tr>`;

    tbody.querySelectorAll('.view-booking-btn').forEach((btn) => {
      btn.addEventListener('click', () => openDetailModal(btn.dataset.id));
    });
  }

  async function openDetailModal(id) {
    activeBooking = allBookings.find((b) => b.id === id);
    if (!activeBooking) return;

    document.getElementById('det-ref').textContent = activeBooking.booking_reference;
    document.getElementById('det-status-badge').innerHTML = statusBadge(activeBooking.status);
    document.getElementById('det-name').textContent = activeBooking.customer_name;
    document.getElementById('det-phone').textContent = activeBooking.contact_number;
    document.getElementById('det-email').textContent = activeBooking.email || '—';
    document.getElementById('det-social').textContent = activeBooking.social_contact || '—';
    document.getElementById('det-type').textContent = activeBooking.service_type === 'home_service' ? `Home Service (${activeBooking.home_address || ''})` : 'In-Studio';
    document.getElementById('det-total').textContent = formatPeso(activeBooking.total_price);
    document.getElementById('det-notes').textContent = activeBooking.notes || 'None';

    const inspoWrap = document.getElementById('det-inspo-wrap');
    if (activeBooking.inspiration_image_url) {
      document.getElementById('det-inspo-img').src = activeBooking.inspiration_image_url;
      document.getElementById('inspo-zoom-img').src = activeBooking.inspiration_image_url;
      inspoWrap?.classList.remove('d-none');
    } else {
      inspoWrap?.classList.add('d-none');
    }

    document.getElementById('edit-date').value = activeBooking.appointment_date;
    document.getElementById('edit-time').value = String(activeBooking.appointment_time).slice(0, 5);
    document.getElementById('edit-total-price').value = Number(activeBooking.total_price) > 0 ? activeBooking.total_price : '';
    document.getElementById('edit-admin-notes').value = activeBooking.admin_notes || '';

    // Load history
    const histEl = document.getElementById('det-history-list');
    histEl.innerHTML = `<div class="small text-muted-warm">Loading history...</div>`;
    const { data: hist } = await client
      .from('booking_status_history')
      .select('*')
      .eq('booking_id', activeBooking.id)
      .order('created_at', { ascending: false });

    histEl.innerHTML = (hist && hist.length)
      ? hist.map((h) => `
        <div class="small border-start border-warning ps-2 mb-2">
          <span class="text-gold text-uppercase">${escapeHtml(h.new_status)}</span>
          <span class="text-muted-warm ms-2">${new Date(h.created_at).toLocaleString()}</span>
          ${h.note ? `<div class="text-ivory">${escapeHtml(h.note)}</div>` : ''}
        </div>
      `).join('')
      : `<div class="small text-muted-warm">No status history recorded.</div>`;

    detailModal.show();
  }

  function updateBookingStatus(newStatus) {
    if (!activeBooking) return;

    const priceInputVal = Number(document.getElementById('edit-total-price').value || 0);
    if (newStatus === 'confirmed' && priceInputVal <= 0) {
      showToast('Please enter the estimated Final Price (₱) before confirming this booking.', 'warning');
      document.getElementById('edit-total-price').focus();
      return;
    }

    pendingActionStatus = newStatus;
    const msgEl = document.getElementById('status-confirm-message');
    const priceText = priceInputVal > 0 ? ` with Final Price <strong>${formatPeso(priceInputVal)}</strong>` : '';
    msgEl.innerHTML = `Are you sure you want to mark <strong>${escapeHtml(activeBooking.booking_reference)}</strong> as <strong class="text-gold text-uppercase">${escapeHtml(newStatus)}</strong>${priceText}?`;
    statusConfirmModal.show();
  }

  document.getElementById('confirm-status-action-btn')?.addEventListener('click', async () => {
    if (!activeBooking || !pendingActionStatus) return;
    const newStatus = pendingActionStatus;
    const priceInputVal = Number(document.getElementById('edit-total-price').value || 0);
    const adminNotes = document.getElementById('edit-admin-notes').value.trim();
    const finalPrice = priceInputVal > 0 ? priceInputVal : Number(activeBooking.total_price || 0);

    const { error } = await client
      .from('bookings')
      .update({
        status: newStatus,
        total_price: finalPrice,
        admin_notes: adminNotes || null
      })
      .eq('id', activeBooking.id);

    if (error) {
      showToast(error.message, 'danger');
      return;
    }

    if (activeBooking.email) {
      fetch('/api/send-booking-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: activeBooking.email,
          customerName: activeBooking.customer_name,
          contactNumber: activeBooking.contact_number,
          socialContact: activeBooking.social_contact,
          bookingReference: activeBooking.booking_reference,
          status: newStatus,
          serviceName: activeBooking.services?.name || 'Custom Nail Design',
          addonSummary: activeBooking.addon_summary,
          appointmentDate: formatDate(activeBooking.appointment_date),
          appointmentTime: formatTime12h(activeBooking.appointment_time),
          serviceType: activeBooking.service_type,
          homeAddress: activeBooking.home_address,
          totalPrice: finalPrice,
          notes: activeBooking.notes,
          siteUrl: window.location.origin
        })
      }).catch(() => {});
    }

    statusConfirmModal.hide();
    detailModal.hide();
    showToast(`Booking marked as ${newStatus}.`, 'success');
    const inspoOverlay = document.getElementById('inspo-lightbox-overlay');
  document.getElementById('det-inspo-img')?.addEventListener('click', () => {
    inspoOverlay?.classList.remove('d-none');
  });
  document.getElementById('close-inspo-overlay-btn')?.addEventListener('click', () => {
    inspoOverlay?.classList.add('d-none');
  });
  inspoOverlay?.addEventListener('click', (e) => {
    if (e.target === inspoOverlay) inspoOverlay.classList.add('d-none');
  });

  await loadBookings();

  client
    .channel('realtime-admin-bookings')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, (payload) => {
      if (payload.eventType === 'INSERT') {
        showToast('New booking received!', 'info');
      }
      loadBookings();
    })
    .subscribe();
  });

  document.querySelectorAll('[data-action-status]').forEach((btn) => {
    btn.addEventListener('click', () => updateBookingStatus(btn.dataset.actionStatus));
  });

  document.getElementById('save-booking-edits-btn')?.addEventListener('click', async () => {
    if (!activeBooking) return;
    const priceVal = Number(document.getElementById('edit-total-price').value || 0);
    const { error } = await client
      .from('bookings')
      .update({
        appointment_date: document.getElementById('edit-date').value,
        appointment_time: document.getElementById('edit-time').value,
        total_price: priceVal,
        admin_notes: document.getElementById('edit-admin-notes').value.trim() || null
      })
      .eq('id', activeBooking.id);

    if (error) {
      showToast(error.message, 'danger');
      return;
    }
    showToast('Booking details updated.', 'success');
    detailModal.hide();
    const inspoOverlay = document.getElementById('inspo-lightbox-overlay');
  document.getElementById('det-inspo-img')?.addEventListener('click', () => {
    inspoOverlay?.classList.remove('d-none');
  });
  document.getElementById('close-inspo-overlay-btn')?.addEventListener('click', () => {
    inspoOverlay?.classList.add('d-none');
  });
  inspoOverlay?.addEventListener('click', (e) => {
    if (e.target === inspoOverlay) inspoOverlay.classList.add('d-none');
  });

  await loadBookings();

  client
    .channel('realtime-admin-bookings')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, (payload) => {
      if (payload.eventType === 'INSERT') {
        showToast('New booking received!', 'info');
      }
      loadBookings();
    })
    .subscribe();
  });

  [searchInput, statusSelect, dateInput].forEach((el) => el?.addEventListener('input', renderTable));
  document.getElementById('clear-filters-btn')?.addEventListener('click', () => {
    searchInput.value = '';
    statusSelect.value = '';
    dateInput.value = '';
    renderTable();
  });

  // Functional Price Calculator inside Booking Detail Modal
  const calcDisplay = document.getElementById('calc-display');
  let calcExpr = '';

  function evaluateCalc(expr) {
    if (!/^[0-9+\-*/.\s()]+$/.test(expr)) return null;
    try {
      const result = Function(`"use strict"; return (${expr});`)();
      return Number.isFinite(result) ? Math.round(result * 100) / 100 : null;
    } catch {
      return null;
    }
  }

  document.querySelectorAll('.calc-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.val;
      if (val === 'C') {
        calcExpr = '';
        calcDisplay.value = '0';
      } else if (val === 'DEL') {
        calcExpr = calcExpr.slice(0, -1);
        calcDisplay.value = calcExpr || '0';
      } else if (val === '=') {
        const res = evaluateCalc(calcExpr);
        if (res !== null) {
          calcExpr = String(res);
          calcDisplay.value = calcExpr;
        } else {
          calcDisplay.value = 'Error';
          calcExpr = '';
        }
      } else {
        calcExpr += val;
        calcDisplay.value = calcExpr;
      }
    });
  });

  document.getElementById('calc-apply-btn')?.addEventListener('click', () => {
    const res = evaluateCalc(calcExpr || calcDisplay.value);
    if (res !== null && res >= 0) {
      document.getElementById('edit-total-price').value = res;
      showToast(`Applied ₱${res.toFixed(2)} to Final Price.`, 'success');
    } else {
      showToast('Calculate a valid amount first.', 'warning');
    }
  });

  const inspoOverlay = document.getElementById('inspo-lightbox-overlay');
  document.getElementById('det-inspo-img')?.addEventListener('click', () => {
    inspoOverlay?.classList.remove('d-none');
  });
  document.getElementById('close-inspo-overlay-btn')?.addEventListener('click', () => {
    inspoOverlay?.classList.add('d-none');
  });
  inspoOverlay?.addEventListener('click', (e) => {
    if (e.target === inspoOverlay) inspoOverlay.classList.add('d-none');
  });

  await loadBookings();

  client
    .channel('realtime-admin-bookings')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, (payload) => {
      if (payload.eventType === 'INSERT') {
        showToast('New booking received!', 'info');
      }
      loadBookings();
    })
    .subscribe();

  const manageId = new URLSearchParams(window.location.search).get('manage');
  if (manageId) {
    openDetailModal(manageId);
    window.history.replaceState({}, '', window.location.pathname);
  }
});
