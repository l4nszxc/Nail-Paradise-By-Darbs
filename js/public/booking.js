/**
 * Online Appointment Booking System + Booking Status Lookup
 * Enforces database-backed slot availability, daily capacity (5/day),
 * service selection, add-ons, home service (+₱100), and summary preview.
 */
document.addEventListener('DOMContentLoaded', async () => {
  const { client, isConfigured } = window.NP_SUPABASE;
  const { escapeHtml, formatPeso, formatDate, statusBadge, showToast, setButtonLoading, getTodayLocalISO } = window.NP_UTILS;

  const form = document.getElementById('booking-form');
  const serviceSelect = document.getElementById('service_id');
  const addonsContainer = document.getElementById('addons-container');
  const designSelect = document.getElementById('gallery_design_id');
  const dateInput = document.getElementById('appointment_date');
  const slotsContainer = document.getElementById('time-slots-container');
  const capacityNotice = document.getElementById('daily-capacity-notice');
  const selectedTimeInput = document.getElementById('appointment_time');
  const serviceTypeInputs = document.querySelectorAll('input[name="service_type"]');
  const homeAddressWrap = document.getElementById('home-address-wrap');
  const homeAddressInput = document.getElementById('home_address');

  const summaryModalEl = document.getElementById('bookingSummaryModal');
  const summaryModal = summaryModalEl ? new bootstrap.Modal(summaryModalEl) : null;
  const confirmModalEl = document.getElementById('bookingConfirmedModal');
  const confirmModal = confirmModalEl ? new bootstrap.Modal(confirmModalEl) : null;

  let services = [];
  let addons = [];
  let galleryItems = [];
  let homeServiceFee = 100;

  // Set minimum date to today
  if (dateInput) {
    const today = getTodayLocalISO();
    dateInput.min = today;
    dateInput.value = today;
  }

  // Fallback catalog if Supabase is not yet configured
  const fallbackServices = [
    { id: 's1', name: 'Softgel Extension — Short', category: 'Softgel Extension', price: 400, duration_minutes: 120, is_addon: false },
    { id: 's2', name: 'Softgel Extension — Medium', category: 'Softgel Extension', price: 450, duration_minutes: 135, is_addon: false },
    { id: 's3', name: 'Softgel Extension — Long', category: 'Softgel Extension', price: 500, duration_minutes: 150, is_addon: false },
    { id: 's4', name: 'Softgel Extension — Extra Long', category: 'Softgel Extension', price: 550, duration_minutes: 180, is_addon: false },
    { id: 's5', name: 'Gel Polish — Short', category: 'Gel Polish', price: 280, duration_minutes: 90, is_addon: false },
    { id: 's6', name: 'Gel Polish — Medium', category: 'Gel Polish', price: 320, duration_minutes: 90, is_addon: false },
    { id: 's7', name: 'Gel Polish — Long', category: 'Gel Polish', price: 350, duration_minutes: 105, is_addon: false },
    { id: 's8', name: 'Gel Polish — Extra Long', category: 'Gel Polish', price: 380, duration_minutes: 120, is_addon: false },
    { id: 's9', name: 'Removal — Foreign Work', category: 'Removal', price: 150, duration_minutes: 45, is_addon: false },
    { id: 's10', name: 'Removal — My Work', category: 'Removal', price: 100, duration_minutes: 30, is_addon: false },
    { id: 'a1', name: 'French Tips', category: 'Nail Arts', price: 20, duration_minutes: 15, is_addon: true },
    { id: 'a2', name: '3D Arts', category: 'Nail Arts', price: 20, duration_minutes: 20, is_addon: true },
    { id: 'a3', name: 'Chrome', category: 'Nail Arts', price: 20, duration_minutes: 15, is_addon: true },
    { id: 'a4', name: 'Ombre', category: 'Nail Arts', price: 15, duration_minutes: 15, is_addon: true },
    { id: 'a5', name: 'Cat Eye', category: 'Nail Arts', price: 15, duration_minutes: 15, is_addon: true },
    { id: 'a6', name: 'Charms', category: 'Nail Arts', price: 15, duration_minutes: 10, is_addon: true },
    { id: 'a7', name: 'Line Art', category: 'Nail Arts', price: 15, duration_minutes: 15, is_addon: true },
    { id: 'a8', name: 'Marble', category: 'Nail Arts', price: 15, duration_minutes: 15, is_addon: true },
    { id: 'a9', name: 'Blooming', category: 'Nail Arts', price: 15, duration_minutes: 15, is_addon: true }
  ];

  async function loadCatalog() {
    if (isConfigured) {
      const [srvRes, galRes, setRes] = await Promise.all([
        client.from('services').select('*').eq('is_active', true).order('sort_order'),
        client.from('gallery').select('id, title').eq('is_visible', true).order('title'),
        client.from('business_settings').select('home_service_fee').eq('id', 1).maybeSingle()
      ]);

      if (!srvRes.error && srvRes.data) {
        services = srvRes.data.filter((s) => !s.is_addon);
        addons = srvRes.data.filter((s) => s.is_addon);
      }
      if (!galRes.error && galRes.data) {
        galleryItems = galRes.data;
      }
      if (!setRes.error && setRes.data?.home_service_fee !== undefined) {
        homeServiceFee = Number(setRes.data.home_service_fee);
      }
    } else {
      services = fallbackServices.filter((s) => !s.is_addon);
      addons = fallbackServices.filter((s) => s.is_addon);
      document.getElementById('supabase-config-alert')?.classList.remove('d-none');
    }

    // Populate primary services grouped by category
    if (serviceSelect) {
      const grouped = services.reduce((acc, s) => {
        (acc[s.category] = acc[s.category] || []).push(s);
        return acc;
      }, {});
      let html = `<option value="">-- Choose a Service --</option>`;
      Object.entries(grouped).forEach(([cat, list]) => {
        html += `<optgroup label="${escapeHtml(cat)}">`;
        list.forEach((s) => {
          html += `<option value="${escapeHtml(s.id)}" data-price="${s.price}">${escapeHtml(s.name)} — ${formatPeso(s.price)} (${s.duration_minutes} mins)</option>`;
        });
        html += `</optgroup>`;
      });
      serviceSelect.innerHTML = html;
    }

    // Populate nail art add-ons
    if (addonsContainer) {
      addonsContainer.innerHTML = addons.map((a) => `
        <div class="col-6 col-md-4">
          <label class="addon-chip">
            <span class="d-flex align-items-center gap-2">
              <input type="checkbox" class="form-check-input addon-checkbox m-0" value="${escapeHtml(a.id)}" data-name="${escapeHtml(a.name)}" data-price="${a.price}">
              <span class="small">${escapeHtml(a.name)}</span>
            </span>
            <span class="small text-gold fw-semibold">+${formatPeso(a.price)}</span>
          </label>
        </div>
      `).join('');

      addonsContainer.querySelectorAll('.addon-checkbox').forEach((cb) => {
        cb.addEventListener('change', updateEstimate);
      });
    }

    // Populate gallery designs
    if (designSelect) {
      const preselected = new URLSearchParams(window.location.search).get('design');
      let opts = `<option value="">None / Custom design to discuss</option>`;
      galleryItems.forEach((g) => {
        const sel = preselected === g.id ? 'selected' : '';
        opts += `<option value="${escapeHtml(g.id)}" ${sel}>${escapeHtml(g.title)}</option>`;
      });
      designSelect.innerHTML = opts;
    }

    updateEstimate();
  }

  function getSelectedServiceType() {
    const checked = document.querySelector('input[name="service_type"]:checked');
    return checked ? checked.value : 'studio';
  }

  function updateEstimate() {
    const srv = services.find((s) => s.id === serviceSelect?.value);
    const base = srv ? Number(srv.price) : 0;
    const checkedAddons = Array.from(document.querySelectorAll('.addon-checkbox:checked'));
    const addonsSum = checkedAddons.reduce((sum, el) => sum + Number(el.dataset.price || 0), 0);
    const isHome = getSelectedServiceType() === 'home_service';
    const homeFee = isHome ? homeServiceFee : 0;
    const total = base + addonsSum + homeFee;

    const estEl = document.getElementById('live-price-estimate');
    if (estEl) estEl.textContent = formatPeso(total);
  }

  serviceSelect?.addEventListener('change', updateEstimate);
  serviceTypeInputs.forEach((r) => {
    r.addEventListener('change', () => {
      const isHome = getSelectedServiceType() === 'home_service';
      homeAddressWrap?.classList.toggle('d-none', !isHome);
      if (homeAddressInput) homeAddressInput.required = isHome;
      updateEstimate();
    });
  });

  async function loadAvailableSlots(dateStr) {
    if (!slotsContainer) return;
    selectedTimeInput.value = '';
    slotsContainer.innerHTML = `<div class="col-12 text-muted-warm small"><span class="spinner-border spinner-border-sm me-2"></span>Checking real-time slot availability...</div>`;

    if (!isConfigured) {
      const defaultSlots = [
        { time: '09:00', label: '9:00 AM', available: true },
        { time: '12:00', label: '12:00 PM', available: true },
        { time: '15:00', label: '3:00 PM', available: true },
        { time: '18:00', label: '6:00 PM', available: true }
      ];
      if (capacityNotice) capacityNotice.textContent = 'Demo preview: 5 daily client slots max (connect Supabase to enforce live database availability).';
      renderSlotButtons(defaultSlots);
      return;
    }

    const { data, error } = await client.rpc('get_available_slots', { p_date: dateStr });
    if (error) {
      slotsContainer.innerHTML = `<div class="col-12 text-danger small">Could not load availability: ${escapeHtml(error.message)}</div>`;
      return;
    }

    if (!data?.is_open) {
      if (capacityNotice) capacityNotice.textContent = '';
      slotsContainer.innerHTML = `<div class="col-12"><div class="alert alert-warning mb-0 small">${escapeHtml(data?.reason || 'Closed on this date.')}</div></div>`;
      return;
    }

    if (capacityNotice) {
      capacityNotice.textContent = `Remaining daily capacity: ${data.remaining_capacity} of ${data.max_daily_bookings} clients`;
    }
    renderSlotButtons(data.slots || []);
  }

  function renderSlotButtons(slots) {
    slotsContainer.innerHTML = slots.map((slot) => `
      <div class="col-6 col-sm-3">
        <button type="button" class="slot-btn" data-time="${escapeHtml(slot.time)}" data-label="${escapeHtml(slot.label)}" ${slot.available ? '' : 'disabled'}>
          ${escapeHtml(slot.label)}
          <div class="small fw-normal opacity-75" style="font-size:0.7rem;">${slot.available ? 'Available' : 'Booked'}</div>
        </button>
      </div>
    `).join('');

    slotsContainer.querySelectorAll('.slot-btn:not(:disabled)').forEach((btn) => {
      btn.addEventListener('click', () => {
        slotsContainer.querySelectorAll('.slot-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedTimeInput.value = btn.dataset.time;
        selectedTimeInput.dataset.label = btn.dataset.label;
      });
    });
  }

  dateInput?.addEventListener('change', (e) => {
    if (e.target.value) loadAvailableSlots(e.target.value);
  });

  // Review Summary before submitting
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      showToast('Please complete all required fields.', 'warning');
      return;
    }
    if (!selectedTimeInput.value) {
      showToast('Please select an available appointment time slot.', 'warning');
      return;
    }

    const srv = services.find((s) => s.id === serviceSelect.value);
    const checkedAddons = Array.from(document.querySelectorAll('.addon-checkbox:checked'));
    const addonNames = checkedAddons.map((c) => `${c.dataset.name} (+${formatPeso(c.dataset.price)})`).join(', ') || 'None';
    const addonsSum = checkedAddons.reduce((sum, el) => sum + Number(el.dataset.price || 0), 0);
    const isHome = getSelectedServiceType() === 'home_service';
    const homeFee = isHome ? homeServiceFee : 0;
    const total = (srv ? Number(srv.price) : 0) + addonsSum + homeFee;

    document.getElementById('sum-name').textContent = document.getElementById('customer_name').value.trim();
    document.getElementById('sum-contact').textContent = document.getElementById('contact_number').value.trim();
    document.getElementById('sum-service').textContent = srv ? `${srv.name} (${formatPeso(srv.price)})` : '';
    document.getElementById('sum-addons').textContent = addonNames;
    document.getElementById('sum-datetime').textContent = `${formatDate(dateInput.value)} at ${selectedTimeInput.dataset.label || selectedTimeInput.value}`;
    document.getElementById('sum-type').textContent = isHome ? `Home Service (+${formatPeso(homeServiceFee)})` : 'In-Studio (Brgy. Suqui, Calapan City)';
    document.getElementById('sum-total').textContent = formatPeso(total);

    summaryModal?.show();
  });

  // Confirm & Submit to Supabase
  document.getElementById('confirm-submit-booking-btn')?.addEventListener('click', async function () {
    if (!isConfigured) {
      showToast('Please configure Supabase credentials in js/config.js to submit live bookings.', 'warning');
      return;
    }

    setButtonLoading(this, true, 'Submitting...');
    try {
      const checkedAddonIds = Array.from(document.querySelectorAll('.addon-checkbox:checked')).map((c) => c.value);
      const isHome = getSelectedServiceType() === 'home_service';

      const { data, error } = await client.rpc('create_booking', {
        p_customer_name: document.getElementById('customer_name').value.trim(),
        p_contact_number: document.getElementById('contact_number').value.trim(),
        p_email: document.getElementById('email').value.trim() || null,
        p_social_contact: document.getElementById('social_contact').value.trim() || null,
        p_service_id: serviceSelect.value,
        p_addon_ids: checkedAddonIds,
        p_gallery_design_id: designSelect.value || null,
        p_appointment_date: dateInput.value,
        p_appointment_time: selectedTimeInput.value,
        p_service_type: getSelectedServiceType(),
        p_home_address: isHome ? homeAddressInput.value.trim() : null,
        p_notes: document.getElementById('notes').value.trim() || null
      });

      if (error) throw error;

      summaryModal?.hide();
      document.getElementById('conf-ref').textContent = data.booking_reference;
      document.getElementById('conf-datetime').textContent = `${formatDate(data.appointment_date)} at ${data.appointment_time}`;
      document.getElementById('conf-total').textContent = formatPeso(data.total_price);
      confirmModal?.show();

      form.reset();
      form.classList.remove('was-validated');
      homeAddressWrap?.classList.add('d-none');
      dateInput.value = getTodayLocalISO();
      await loadAvailableSlots(dateInput.value);
      updateEstimate();
    } catch (err) {
      showToast(err.message || 'Unable to submit booking. Please try another slot.', 'danger');
    } finally {
      setButtonLoading(this, false);
    }
  });

  // Booking Status Checker
  const statusForm = document.getElementById('status-check-form');
  const statusResult = document.getElementById('status-check-result');
  statusForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isConfigured) {
      showToast('Supabase must be configured to check live booking status.', 'warning');
      return;
    }
    const ref = document.getElementById('lookup_reference').value.trim();
    const phone = document.getElementById('lookup_contact').value.trim();
    const btn = statusForm.querySelector('button[type="submit"]');
    setButtonLoading(btn, true, 'Checking...');
    try {
      const { data, error } = await client.rpc('check_booking_status', {
        p_reference: ref,
        p_contact_number: phone
      });
      if (error) throw error;

      if (!data?.found) {
        statusResult.innerHTML = `<div class="alert alert-warning mb-0 small">${escapeHtml(data?.message || 'Booking not found.')}</div>`;
      } else {
        statusResult.innerHTML = `
          <div class="p-3 rounded-3 border border-warning-subtle bg-dark">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <strong class="text-gold">${escapeHtml(data.booking_reference)}</strong>
              ${statusBadge(data.status)}
            </div>
            <div class="small text-ivory"><strong>Client:</strong> ${escapeHtml(data.customer_name)}</div>
            <div class="small text-ivory"><strong>Service:</strong> ${escapeHtml(data.service_name)}</div>
            ${data.addon_summary ? `<div class="small text-muted-warm"><strong>Add-ons:</strong> ${escapeHtml(data.addon_summary)}</div>` : ''}
            <div class="small text-ivory"><strong>Schedule:</strong> ${formatDate(data.appointment_date)} at ${escapeHtml(data.appointment_time)}</div>
            <div class="small text-gold mt-1"><strong>Estimated Total:</strong> ${formatPeso(data.total_price)}</div>
          </div>
        `;
      }
      statusResult.classList.remove('d-none');
    } catch (err) {
      showToast(err.message || 'Status lookup failed.', 'danger');
    } finally {
      setButtonLoading(btn, false);
    }
  });

  await loadCatalog();
  if (dateInput?.value) {
    await loadAvailableSlots(dateInput.value);
  }
});
