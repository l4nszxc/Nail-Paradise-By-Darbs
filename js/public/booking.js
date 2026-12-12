/**
 * Online Appointment Booking System + Booking Status Lookup
 * Enforces database-backed slot availability, daily capacity (4/day),
 * inspiration design upload, interactive map picker, and email confirmation.
 * Final pricing is estimated manually by Darbs in the Admin Dashboard.
 */
document.addEventListener('DOMContentLoaded', async () => {
  const { client, isConfigured } = window.NP_SUPABASE;
  const { escapeHtml, formatPeso, formatDate, statusBadge, showToast, setButtonLoading, getTodayLocalISO } = window.NP_UTILS;

  const form = document.getElementById('booking-form');
  const servicesGuide = document.getElementById('services-display-guide');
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
  let galleryItems = [];
  let homeServiceFee = 100;

  if (dateInput) {
    const today = getTodayLocalISO();
    dateInput.min = today;
    dateInput.value = today;
  }

  const fallbackServices = [
    { name: 'Softgel Extension — Short', category: 'Softgel Extension', price: 400 },
    { name: 'Softgel Extension — Medium', category: 'Softgel Extension', price: 450 },
    { name: 'Softgel Extension — Long', category: 'Softgel Extension', price: 500 },
    { name: 'Softgel Extension — Extra Long', category: 'Softgel Extension', price: 550 },
    { name: 'Gel Polish — Short', category: 'Gel Polish', price: 280 },
    { name: 'Gel Polish — Medium', category: 'Gel Polish', price: 320 },
    { name: 'Gel Polish — Long', category: 'Gel Polish', price: 350 },
    { name: 'Gel Polish — Extra Long', category: 'Gel Polish', price: 380 },
    { name: 'French Tips / 3D Arts / Chrome', category: 'Nail Arts', price: 20 },
    { name: 'Ombre / Cat Eye / Charms / Line Art / Marble / Blooming', category: 'Nail Arts', price: 15 },
    { name: 'Removal — Foreign Work', category: 'Removal', price: 150 },
    { name: 'Removal — My Work', category: 'Removal', price: 100 }
  ];

  async function loadCatalog() {
    if (isConfigured) {
      const [srvRes, galRes, setRes] = await Promise.all([
        client.from('services').select('name, category, price').eq('is_active', true).order('sort_order'),
        client.from('gallery').select('id, title').eq('is_visible', true).order('title'),
        client.from('business_settings').select('home_service_fee').eq('id', 1).maybeSingle()
      ]);

      if (!srvRes.error && srvRes.data && srvRes.data.length > 0) {
        services = srvRes.data;
      } else {
        services = fallbackServices;
      }
      if (!galRes.error && galRes.data) galleryItems = galRes.data;
      if (!setRes.error && setRes.data?.home_service_fee !== undefined) {
        homeServiceFee = Number(setRes.data.home_service_fee);
      }
    } else {
      services = fallbackServices;
      document.getElementById('supabase-config-alert')?.classList.remove('d-none');
    }

    if (servicesGuide) {
      const grouped = services.reduce((acc, s) => {
        (acc[s.category] = acc[s.category] || []).push(s);
        return acc;
      }, {});
      servicesGuide.innerHTML = Object.entries(grouped).map(([cat, list]) => `
        <div class="mb-2">
          <div class="text-ivory fw-semibold" style="font-size:0.75rem;">${escapeHtml(cat)}</div>
          ${list.map((s) => `<div class="d-flex justify-content-between"><span>${escapeHtml(s.name)}</span><span class="text-gold">${formatPeso(s.price)}</span></div>`).join('')}
        </div>
      `).join('');
    }

    if (designSelect) {
      const preselected = new URLSearchParams(window.location.search).get('design');
      let opts = `<option value="">None / Custom design to discuss</option>`;
      galleryItems.forEach((g) => {
        const sel = preselected === g.id ? 'selected' : '';
        opts += `<option value="${escapeHtml(g.id)}" ${sel}>${escapeHtml(g.title)}</option>`;
      });
      designSelect.innerHTML = opts;
    }
  }

  function getSelectedServiceType() {
    const checked = document.querySelector('input[name="service_type"]:checked');
    return checked ? checked.value : 'studio';
  }

  serviceTypeInputs.forEach((r) => {
    r.addEventListener('change', () => {
      const isHome = getSelectedServiceType() === 'home_service';
      homeAddressWrap?.classList.toggle('d-none', !isHome);
      if (homeAddressInput) homeAddressInput.required = isHome;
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
      if (capacityNotice) capacityNotice.textContent = 'Demo preview: 4 daily client slots max.';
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

    const isHome = getSelectedServiceType() === 'home_service';
    document.getElementById('sum-name').textContent = document.getElementById('customer_name').value.trim();
    document.getElementById('sum-contact').textContent = document.getElementById('contact_number').value.trim();
    document.getElementById('sum-email').textContent = document.getElementById('email').value.trim();
    document.getElementById('sum-datetime').textContent = `${formatDate(dateInput.value)} at ${selectedTimeInput.dataset.label || selectedTimeInput.value}`;
    document.getElementById('sum-type').textContent = isHome ? `Home Service (+${formatPeso(homeServiceFee)})` : 'In-Studio (Brgy. Suqui, Calapan City)';

    summaryModal?.show();
  });

  // Inspiration Image Preview & Clear
  const inspoInput = document.getElementById('inspiration_image');
  const inspoPreviewWrap = document.getElementById('inspo-preview-wrap');
  const inspoPreviewImg = document.getElementById('inspo-preview-img');
  const clearInspoBtn = document.getElementById('clear-inspo-btn');

  inspoInput?.addEventListener('change', () => {
    const file = inspoInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      inspoPreviewImg.src = ev.target.result;
      inspoPreviewWrap?.classList.remove('d-none');
      clearInspoBtn?.classList.remove('d-none');
    };
    reader.readAsDataURL(file);
  });

  clearInspoBtn?.addEventListener('click', () => {
    if (inspoInput) inspoInput.value = '';
    inspoPreviewWrap?.classList.add('d-none');
    clearInspoBtn?.classList.add('d-none');
  });

  // Home Service Interactive Map Picker (Leaflet + OpenStreetMap)
  const mapModalEl = document.getElementById('mapPickerModal');
  const mapModal = mapModalEl ? new bootstrap.Modal(mapModalEl) : null;
  let leafletMap = null;
  let mapMarker = null;
  let pickedAddressTemp = '';

  async function reverseGeocode(lat, lng) {
    try {
      const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
      const json = await resp.json();
      return json.display_name || `Lat ${lat.toFixed(5)}, Lng ${lng.toFixed(5)} (Calapan City)`;
    } catch {
      return `Lat ${lat.toFixed(5)}, Lng ${lng.toFixed(5)} (Calapan City, Oriental Mindoro)`;
    }
  }

  function initOrFocusMap(lat = 13.4117, lng = 121.1803) {
    if (!window.L) return;
    if (!leafletMap) {
      leafletMap = L.map('leaflet-map-container').setView([lat, lng], 14);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(leafletMap);

      leafletMap.on('click', async (e) => {
        const { lat: cLat, lng: cLng } = e.latlng;
        if (mapMarker) mapMarker.setLatLng([cLat, cLng]);
        else mapMarker = L.marker([cLat, cLng], { draggable: true }).addTo(leafletMap);

        document.getElementById('map-picked-address').textContent = 'Looking up address...';
        pickedAddressTemp = await reverseGeocode(cLat, cLng);
        document.getElementById('map-picked-address').textContent = pickedAddressTemp;
        document.getElementById('confirm-map-address-btn').disabled = false;
      });
    } else {
      leafletMap.setView([lat, lng], 14);
    }
    setTimeout(() => leafletMap.invalidateSize(), 250);
  }

  document.getElementById('open-map-picker-btn')?.addEventListener('click', () => {
    mapModal?.show();
    mapModalEl?.addEventListener('shown.bs.modal', () => initOrFocusMap(), { once: true });
  });

  document.getElementById('confirm-map-address-btn')?.addEventListener('click', () => {
    if (pickedAddressTemp && homeAddressInput) {
      homeAddressInput.value = pickedAddressTemp;
    }
    mapModal?.hide();
  });

  document.getElementById('use-current-loc-btn')?.addEventListener('click', function () {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser.', 'warning');
      return;
    }
    setButtonLoading(this, true, 'Locating...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const addr = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
        if (homeAddressInput) homeAddressInput.value = addr;
        setButtonLoading(this, false);
        showToast('Location detected!', 'success');
      },
      () => {
        setButtonLoading(this, false);
        showToast('Unable to get your location. Please type or pick on the map.', 'warning');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  });

  // Confirm & Submit to Supabase
  document.getElementById('confirm-submit-booking-btn')?.addEventListener('click', async function () {
    if (!isConfigured) {
      showToast('Please configure Supabase credentials in js/config.js to submit live bookings.', 'warning');
      return;
    }

    setButtonLoading(this, true, 'Submitting...');
    try {
      const isHome = getSelectedServiceType() === 'home_service';
      const customerName = document.getElementById('customer_name').value.trim();
      const contactNumber = document.getElementById('contact_number').value.trim();
      const emailVal = document.getElementById('email').value.trim();
      const socialVal = document.getElementById('social_contact').value.trim();
      const homeAddrVal = isHome ? homeAddressInput.value.trim() : null;
      const notesVal = document.getElementById('notes').value.trim();

      let inspoUrl = null;
      const inspoFile = inspoInput?.files[0];
      if (inspoFile) {
        const bucket = window.NP_CONFIG.STORAGE_BUCKET || 'salon-media';
        const ext = (inspoFile.name.split('.').pop() || 'jpg').toLowerCase();
        const path = `inspirations/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await client.storage.from(bucket).upload(path, inspoFile, {
          cacheControl: '3600',
          upsert: false
        });
        if (!upErr) {
          const { data: pub } = client.storage.from(bucket).getPublicUrl(path);
          inspoUrl = pub.publicUrl;
        }
      }

      const rpcPayload = {
        p_customer_name: customerName,
        p_contact_number: contactNumber,
        p_email: emailVal || null,
        p_social_contact: socialVal || null,
        p_service_id: null,
        p_addon_ids: [],
        p_gallery_design_id: designSelect.value || null,
        p_appointment_date: dateInput.value,
        p_appointment_time: selectedTimeInput.value,
        p_service_type: getSelectedServiceType(),
        p_home_address: homeAddrVal,
        p_notes: notesVal || null,
        p_inspiration_image_url: inspoUrl
      };

      const { data, error } = await client.rpc('create_booking', rpcPayload);
      if (error) throw error;

      if (emailVal) {
        fetch('/api/send-booking-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: emailVal,
            customerName,
            contactNumber,
            socialContact: socialVal,
            bookingReference: data.booking_reference,
            status: 'pending',
            serviceName: 'Custom Nail Design (Pending Price Estimate)',
            addonSummary: '',
            appointmentDate: formatDate(data.appointment_date),
            appointmentTime: data.appointment_time,
            serviceType: data.service_type,
            homeAddress: homeAddrVal,
            totalPrice: 0,
            notes: notesVal,
            siteUrl: window.location.origin
          })
        }).catch(() => {});
      }

      summaryModal?.hide();
      document.getElementById('conf-ref').textContent = data.booking_reference;
      document.getElementById('conf-datetime').textContent = `${formatDate(data.appointment_date)} at ${data.appointment_time}`;
      confirmModal?.show();

      form.reset();
      form.classList.remove('was-validated');
      inspoPreviewWrap?.classList.add('d-none');
      clearInspoBtn?.classList.add('d-none');
      homeAddressWrap?.classList.add('d-none');
      dateInput.value = getTodayLocalISO();
      await loadAvailableSlots(dateInput.value);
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
        const priceDisplay = Number(data.total_price) > 0 ? formatPeso(data.total_price) : 'Pending Darbs Estimate';
        statusResult.innerHTML = `
          <div class="p-3 rounded-3 border border-warning-subtle bg-dark">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <strong class="text-gold">${escapeHtml(data.booking_reference)}</strong>
              ${statusBadge(data.status)}
            </div>
            <div class="small text-ivory"><strong>Client:</strong> ${escapeHtml(data.customer_name)}</div>
            <div class="small text-ivory"><strong>Schedule:</strong> ${formatDate(data.appointment_date)} at ${escapeHtml(data.appointment_time)}</div>
            <div class="small text-gold mt-1"><strong>Estimated Price:</strong> ${escapeHtml(priceDisplay)}</div>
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
