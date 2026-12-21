/* ==========================================================================
   UDUPI UPHARA — BOOKING, AVAILABILITY, PAYMENT, TRACKING & INVOICE LOGIC
   Powered by window.UUHotelStore (10-Room Date+Time Allocation Engine)
   ========================================================================== */

(function () {
  'use strict';

  function getQueryParam(name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildBookingQueryUrl(opts) {
    const p = new URLSearchParams();
    if (opts.room) p.set('room', opts.room);
    if (opts.rooms) p.set('rooms', String(opts.rooms));
    if (opts.ciDate) p.set('ciDate', opts.ciDate);
    if (opts.ciTime) p.set('ciTime', opts.ciTime);
    if (opts.coDate) p.set('coDate', opts.coDate);
    if (opts.coTime) p.set('coTime', opts.coTime);
    return 'booking.html?' + p.toString();
  }

  // 1. Homepage Floating Booking Search Bar (Date + Time + 10-Room Availability)
  function initHomepageSearchForm() {
    const form = document.getElementById('uuHeroSearchForm');
    if (!form || !window.UUHotelStore) return;

    const store = window.UUHotelStore;
    const panel = document.getElementById('uuLiveAvailabilityPanel');

    const checkInInput = document.getElementById('searchCheckIn');
    const checkInTimeInput = document.getElementById('searchCheckInTime');
    const checkOutInput = document.getElementById('searchCheckOut');
    const checkOutTimeInput = document.getElementById('searchCheckOutTime');
    const roomCountInput = document.getElementById('searchRoomCount');
    const categoryInput = document.getElementById('searchCategory');

    function renderAvailabilityResult(shouldScroll) {
      const ciDate = checkInInput ? checkInInput.value : '';
      const ciTime = (checkInTimeInput && checkInTimeInput.value) || '13:00';
      const coDate = checkOutInput ? checkOutInput.value : '';
      const coTime = (checkOutTimeInput && checkOutTimeInput.value) || '11:00';
      const roomCount = roomCountInput ? Number(roomCountInput.value) || 1 : 1;
      const category = categoryInput ? categoryInput.value : 'all';

      const checkIn = store.combineDateTime(ciDate, ciTime);
      const checkOut = store.combineDateTime(coDate, coTime);

      const res = store.checkAvailability({
        category: category,
        checkIn: checkIn,
        checkOut: checkOut,
        roomCount: roomCount
      });

      if (!res.validRange) {
        window.uuShowToast('Invalid Date & Time', 'Check-out date & time must be after check-in date & time.');
        return;
      }

      if (!panel) return;
      panel.classList.remove('d-none');

      let bannerClass = 'alert-success';
      let bannerTitle = res.totalAvailable + ' of ' + res.totalRooms + ' Rooms Available';
      let bannerDesc =
        'Checked slot: ' +
        store.formatReadableDateTime(checkIn) +
        ' to ' +
        store.formatReadableDateTime(checkOut) +
        '.';

      if (res.isHotelSoldOut) {
        bannerClass = 'alert-danger';
        bannerTitle = 'Sold Out — All 10 Hotel Rooms Are Booked';
        bannerDesc =
          'No rooms are free between ' +
          store.formatReadableDateTime(checkIn) +
          ' and ' +
          store.formatReadableDateTime(checkOut) +
          '.' +
          (res.earliestNextFreeText ? ' Earliest checkout opens at ' + res.earliestNextFreeText + '.' : '');
      } else if (!res.canFulfill) {
        bannerClass = 'alert-warning';
        const catTitle =
          category === 'all'
            ? 'All Categories'
            : (store.CATEGORIES[category] && store.CATEGORIES[category].name) || category;
        bannerTitle = 'Requested ' + roomCount + ' Room(s) Not Available in ' + catTitle;
        bannerDesc =
          'Only ' +
          res.categoryAvailableCount +
          ' room(s) available in this selection (' +
          res.totalAvailable +
          ' total free across all 10 rooms). Try another category or fewer rooms.';
      }

      const tilesHtml = res.roomStates
        .map(function (s) {
          const catName = (store.CATEGORIES[s.room.category] && store.CATEGORIES[s.room.category].name) || s.room.category;
          const badge = s.isAvailable
            ? '<span class="uu-status uu-status-success">Available</span>'
            : '<span class="uu-status uu-status-danger">Occupied</span>';
          const borderStyle = s.isAvailable
            ? 'border-color: rgba(27,94,66,0.28); background-color: #ffffff;'
            : 'border-color: rgba(153,43,43,0.25); background-color: #fdf7f7;';
          return (
            '<div class="col-6 col-md-4 col-lg-2dot4" style="flex: 0 0 auto;">' +
            '<div class="p-2 border rounded h-100 small" style="' + borderStyle + '">' +
            '<div class="d-flex justify-content-between align-items-center mb-1">' +
            '<span class="font-mono-code fw-semibold">Room ' + escapeHtml(s.room.roomNo) + '</span>' +
            badge +
            '</div>' +
            '<div class="text-muted" style="font-size: 0.74rem;">' + escapeHtml(catName) + '</div>' +
            '<div class="text-muted mt-1" style="font-size: 0.71rem;">' + escapeHtml(s.reason) + '</div>' +
            '</div></div>'
          );
        })
        .join('');

      const targetCategory =
        category !== 'all'
          ? category
          : res.byCategory.standard.available >= roomCount
          ? 'standard'
          : res.byCategory.deluxe.available >= roomCount
          ? 'deluxe'
          : 'suite';

      const bookLink = buildBookingQueryUrl({
        room: targetCategory,
        rooms: roomCount,
        ciDate: ciDate,
        ciTime: ciTime,
        coDate: coDate,
        coTime: coTime
      });

      panel.innerHTML =
        '<div class="alert ' +
        bannerClass +
        ' d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3">' +
        '<div>' +
        '<div class="fw-semibold">' + escapeHtml(bannerTitle) + '</div>' +
        '<div class="small">' + escapeHtml(bannerDesc) + '</div>' +
        '</div>' +
        (res.totalAvailable > 0
          ? '<a href="' + bookLink + '" class="btn btn-uu-primary btn-sm flex-shrink-0">Book Selected Slot <i class="bi bi-arrow-right"></i></a>'
          : '') +
        '</div>' +
        '<div class="d-flex flex-wrap gap-3 small text-muted mb-3">' +
        '<span><strong>Standard:</strong> ' + res.byCategory.standard.available + '/' + res.byCategory.standard.total + ' free</span>' +
        '<span><strong>Deluxe:</strong> ' + res.byCategory.deluxe.available + '/' + res.byCategory.deluxe.total + ' free</span>' +
        '<span><strong>Suite:</strong> ' + res.byCategory.suite.available + '/' + res.byCategory.suite.total + ' free</span>' +
        '</div>' +
        '<div class="row g-2 row-cols-2 row-cols-md-5">' +
        tilesHtml +
        '</div>';

      if (shouldScroll) {
        const roomsSection = document.getElementById('rooms');
        if (roomsSection) roomsSection.scrollIntoView({ behavior: 'smooth' });
      }
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      renderAvailabilityResult(true);
    });
  }

  // 2. Room Details Page Dynamic Room Switcher & Gallery Thumbnails
  function initRoomDetailsPage() {
    const container = document.getElementById('uuRoomDetailsPage');
    if (!container || !window.UU_ROOMS) return;

    const mainImg = document.getElementById('uuDetailMainImg');
    const titleEl = document.getElementById('uuDetailTitle');
    const subtitleEl = document.getElementById('uuDetailSubtitle');
    const descEl = document.getElementById('uuDetailDescription');
    const capacityEl = document.getElementById('uuDetailCapacity');
    const bedEl = document.getElementById('uuDetailBed');
    const sizeEl = document.getElementById('uuDetailSize');
    const priceEl = document.getElementById('uuDetailPrice');
    const highlightsList = document.getElementById('uuDetailHighlights');
    const amenitiesGrid = document.getElementById('uuDetailAmenities');
    const thumbRow = document.getElementById('uuDetailThumbs');
    const bookNowBtn = document.getElementById('uuDetailBookBtn');
    const switcherButtons = document.querySelectorAll('[data-detail-room]');

    function renderRoom(roomKey) {
      const room = window.UU_ROOMS[roomKey] || window.UU_ROOMS.standard;

      switcherButtons.forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-detail-room') === room.key);
      });

      if (mainImg) {
        mainImg.src = room.image;
        mainImg.alt = room.title + ' — Udupi Upahara';
      }
      if (titleEl) titleEl.textContent = room.title;
      if (subtitleEl) subtitleEl.textContent = room.subtitle;
      if (descEl) descEl.textContent = room.description;
      if (capacityEl) capacityEl.textContent = room.capacity;
      if (bedEl) bedEl.textContent = room.bed;
      if (sizeEl) sizeEl.textContent = room.size;
      if (priceEl) priceEl.textContent = room.pricePlaceholder;
      if (bookNowBtn) bookNowBtn.href = 'booking.html?room=' + encodeURIComponent(room.key);

      if (highlightsList) {
        highlightsList.innerHTML = room.highlights
          .map(function (h) {
            return '<li class="mb-2 d-flex align-items-start gap-2"><i class="bi bi-check2 text-success mt-1"></i><span>' + h + '</span></li>';
          })
          .join('');
      }

      if (amenitiesGrid) {
        amenitiesGrid.innerHTML = room.amenities
          .map(function (a) {
            return (
              '<div class="col-sm-6">' +
              '<div class="p-3 border rounded bg-white d-flex align-items-center gap-3">' +
              '<i class="bi ' + a.icon + ' fs-5 text-success"></i>' +
              '<span class="small fw-medium">' + a.label + '</span>' +
              '</div></div>'
            );
          })
          .join('');
      }

      if (thumbRow) {
        thumbRow.innerHTML = room.gallery
          .map(function (imgUrl, idx) {
            return (
              '<div class="col-4">' +
              '<button type="button" class="uu-thumb-btn w-100 ' + (idx === 0 ? 'active' : '') + '" data-thumb-src="' + imgUrl + '">' +
              '<div class="uu-img-frame uu-ratio-4x3 rounded"><img src="' + imgUrl + '" alt="' + room.title + ' view ' + (idx + 1) + '" referrerpolicy="no-referrer"></div>' +
              '</button></div>'
            );
          })
          .join('');

        thumbRow.querySelectorAll('.uu-thumb-btn').forEach(function (thumbBtn) {
          thumbBtn.addEventListener('click', function () {
            thumbRow.querySelectorAll('.uu-thumb-btn').forEach(function (b) {
              b.classList.remove('active');
            });
            thumbBtn.classList.add('active');
            if (mainImg) {
              mainImg.src = thumbBtn.getAttribute('data-thumb-src');
            }
          });
        });
      }
    }

    const initialRoom = getQueryParam('room') || 'standard';
    renderRoom(initialRoom);

    switcherButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        renderRoom(btn.getAttribute('data-detail-room'));
      });
    });
  }

  // 3. Booking Form UI, 10-Room Date+Time Conflict Checker & Extra Bed Config
  function initBookingPage() {
    const form = document.getElementById('uuBookingForm');
    if (!form || !window.UUHotelStore) return;

    const store = window.UUHotelStore;

    const roomSelect = document.getElementById('bookingRoomCategory');
    const roomCountSelect = document.getElementById('bookingRoomCount');
    const checkInInput = document.getElementById('bookingCheckIn');
    const checkInTimeInput = document.getElementById('bookingCheckInTime');
    const checkOutInput = document.getElementById('bookingCheckOut');
    const checkOutTimeInput = document.getElementById('bookingCheckOutTime');
    const guestsInput = document.getElementById('bookingGuests');
    const extraBedsSelect = document.getElementById('bookingExtraBeds');
    const extraBedHint = document.getElementById('bookingExtraBedHint');
    const capacityHint = document.getElementById('bookingCapacityHint');

    const alertBox = document.getElementById('bookingAvailabilityAlert');
    const roomMapGrid = document.getElementById('bookingRoomMapGrid');
    const availCounter = document.getElementById('bookingAvailCounter');
    const submitBtn = document.getElementById('bookingSubmitBtn');

    const summaryImg = document.getElementById('summaryRoomImg');
    const summaryTitle = document.getElementById('summaryRoomTitle');
    const summaryMeta = document.getElementById('summaryRoomMeta');
    const summaryDates = document.getElementById('summaryDates');
    const summaryRooms = document.getElementById('summaryRooms');
    const summaryNights = document.getElementById('summaryNights');
    const summaryGuests = document.getElementById('summaryGuests');
    const summaryRoomRateLabel = document.getElementById('summaryRoomRateLabel');
    const summaryRoomCharge = document.getElementById('summaryRoomCharge');
    const summaryExtraBedLabel = document.getElementById('summaryExtraBedLabel');
    const summaryExtraBedCharge = document.getElementById('summaryExtraBedCharge');
    const summaryTaxCharge = document.getElementById('summaryTaxCharge');
    const summaryTotalCharge = document.getElementById('summaryTotalCharge');

    // Apply incoming query parameters if coming from Homepage Search or Room Card
    const qRoom = getQueryParam('room');
    const qRooms = getQueryParam('rooms');
    const qCiDate = getQueryParam('ciDate');
    const qCiTime = getQueryParam('ciTime');
    const qCoDate = getQueryParam('coDate');
    const qCoTime = getQueryParam('coTime');

    if (roomSelect) {
      const allRooms = store.getRooms();
      Array.from(roomSelect.options).forEach(function (opt) {
        const cat = store.CATEGORIES[opt.value];
        if (!cat) return;
        const count = allRooms.filter(function (r) {
          return r.category === opt.value;
        }).length;
        opt.textContent =
          cat.name + ' — ' + store.formatINR(cat.ratePerNight).replace(' ', '') + '/night (' + count + ' Rooms)';
      });
    }

    if (qRoom && roomSelect && store.CATEGORIES[qRoom]) roomSelect.value = qRoom;
    if (qRooms && roomCountSelect) roomCountSelect.value = qRooms;
    if (qCiDate && checkInInput) checkInInput.value = qCiDate;
    if (qCiTime && checkInTimeInput) checkInTimeInput.value = qCiTime;
    if (qCoDate && checkOutInput) checkOutInput.value = qCoDate;
    if (qCoTime && checkOutTimeInput) checkOutTimeInput.value = qCoTime;

    function syncExtraBedOptions() {
      const catKey = roomSelect ? roomSelect.value : 'standard';
      const cat = store.CATEGORIES[catKey] || store.CATEGORIES.standard;
      const roomCount = roomCountSelect ? Number(roomCountSelect.value) || 1 : 1;
      const maxExtra = cat.maxExtraBedsPerRoom * roomCount;

      const prevVal = Number(extraBedsSelect.value) || 0;
      extraBedsSelect.innerHTML = '';
      for (let i = 0; i <= maxExtra; i += 1) {
        const opt = document.createElement('option');
        opt.value = String(i);
        opt.textContent =
          i === 0
            ? '0 Extra Beds (Standard Bedding)'
            : i + (i === 1 ? ' Extra Bed' : ' Extra Beds') + ' (+' + store.formatINR(cat.extraBedRate * i) + '/night)';
        extraBedsSelect.appendChild(opt);
      }
      extraBedsSelect.value = String(Math.min(prevVal, maxExtra));

      if (extraBedHint) {
        extraBedHint.textContent =
          cat.name + ' allows up to ' + cat.maxExtraBedsPerRoom + ' extra bed(s) per room at ' + store.formatINR(cat.extraBedRate) + '/night.';
      }
    }

    let lastAvailability = null;

    function updateBookingState() {
      syncExtraBedOptions();

      const catKey = roomSelect ? roomSelect.value : 'standard';
      const cat = store.CATEGORIES[catKey] || store.CATEGORIES.standard;
      const roomCount = roomCountSelect ? Number(roomCountSelect.value) || 1 : 1;
      const guests = guestsInput ? Number(guestsInput.value) || 1 : 1;
      const extraBeds = extraBedsSelect ? Number(extraBedsSelect.value) || 0 : 0;

      const checkIn = store.combineDateTime(checkInInput.value, checkInTimeInput.value || '13:00');
      const checkOut = store.combineDateTime(checkOutInput.value, checkOutTimeInput.value || '11:00');

      const avail = store.checkAvailability({
        category: catKey,
        checkIn: checkIn,
        checkOut: checkOut,
        roomCount: roomCount
      });
      lastAvailability = avail;

      const baseCapacity = cat.baseGuests * roomCount;
      const totalWithExtraBeds = baseCapacity + extraBeds;
      const maxAllowedWithExtra = baseCapacity + cat.maxExtraBedsPerRoom * roomCount;

      if (capacityHint) {
        if (guests > maxAllowedWithExtra) {
          capacityHint.innerHTML =
            '<span class="text-danger fw-medium"><i class="bi bi-exclamation-triangle me-1"></i>' +
            guests +
            ' guests exceed max capacity (' +
            maxAllowedWithExtra +
            ') for ' +
            roomCount +
            ' ' +
            cat.name +
            '(s). Increase rooms needed.</span>';
        } else if (guests > totalWithExtraBeds) {
          const neededBeds = guests - baseCapacity;
          capacityHint.innerHTML =
            '<span class="text-warning-emphasis fw-medium"><i class="bi bi-info-circle me-1"></i>Base beds fit ' +
            baseCapacity +
            ' guests. Select at least ' +
            neededBeds +
            ' Extra Bed(s) for ' +
            guests +
            ' guests.</span>';
        } else {
          capacityHint.innerHTML =
            '<span class="text-success"><i class="bi bi-check2-circle me-1"></i>Capacity OK: ' +
            guests +
            ' guest(s) fit comfortably (' +
            baseCapacity +
            ' base + ' +
            extraBeds +
            ' extra bed).</span>';
        }
      }

      // Update Availability Alert & 10-Room Grid
      if (availCounter) {
        availCounter.textContent = avail.totalAvailable + ' / ' + avail.totalRooms + ' Rooms Free';
      }

      if (alertBox) {
        if (!avail.validRange) {
          alertBox.innerHTML =
            '<div class="alert alert-danger small mb-0"><i class="bi bi-clock-history me-1"></i>Check-out date and time must be later than check-in date and time.</div>';
        } else if (avail.isHotelSoldOut) {
          alertBox.innerHTML =
            '<div class="alert alert-danger small mb-0">' +
            '<strong>All 10 Hotel Rooms Are Booked!</strong> No rooms are free for this date &amp; time.' +
            (avail.earliestNextFreeText ? ' Earliest room becomes free at <strong>' + escapeHtml(avail.earliestNextFreeText) + '</strong>.' : '') +
            '</div>';
        } else if (!avail.canFulfill) {
          const conflictNote = avail.matchingConflicts.length
            ? ' Occupied: ' +
              avail.matchingConflicts
                .map(function (c) {
                  return 'Room ' + c.room.roomNo + ' (' + c.reason + ')';
                })
                .join(', ') +
              '.'
            : '';
          alertBox.innerHTML =
            '<div class="alert alert-warning small mb-0">' +
            '<strong>Insufficient ' + escapeHtml(cat.name) + 's:</strong> You requested <strong>' + roomCount +
            '</strong>, but only <strong>' + avail.categoryAvailableCount + '</strong> free during this date &amp; time.' +
            escapeHtml(conflictNote) +
            '</div>';
        } else {
          const conflictHint = avail.matchingConflicts.length
            ? ' (' + avail.matchingConflicts.length + ' occupied room(s) in this category automatically skipped.)'
            : '';
          alertBox.innerHTML =
            '<div class="alert alert-success small mb-0">' +
            '<i class="bi bi-check-circle me-1"></i><strong>Rooms Available:</strong> Auto-allocating <span class="font-mono-code fw-semibold">Room ' +
            escapeHtml(avail.suggestedRoomNumbers.join(', Room ')) +
            '</span> for your exact date &amp; time.' +
            escapeHtml(conflictHint) +
            '</div>';
        }
      }

      if (roomMapGrid) {
        roomMapGrid.innerHTML = avail.roomStates
          .map(function (s) {
            const isSelectedCat = s.room.category === catKey;
            const isAutoPicked = avail.suggestedRoomNumbers.indexOf(s.room.roomNo) !== -1;
            let cardClass = 'bg-white border';
            let statusHtml = '<span class="text-success" style="font-size: 0.7rem;">Free</span>';

            if (!s.isAvailable) {
              cardClass = 'border bg-danger-subtle';
              statusHtml = '<span class="text-danger" style="font-size: 0.68rem;">' + escapeHtml(s.reason) + '</span>';
            } else if (isAutoPicked) {
              cardClass = 'border border-success bg-success-subtle';
              statusHtml = '<span class="text-success fw-semibold" style="font-size: 0.7rem;">Allocated</span>';
            } else if (!isSelectedCat) {
              cardClass = 'bg-light border opacity-75';
            }

            return (
              '<div class="col-6 col-sm-4 col-md-2dot4" style="flex: 1 0 18%; min-width: 112px;">' +
              '<div class="p-2 rounded h-100 ' + cardClass + '">' +
              '<div class="font-mono-code fw-semibold" style="font-size: 0.78rem;">Room ' + escapeHtml(s.room.roomNo) + '</div>' +
              '<div class="text-muted" style="font-size: 0.68rem; text-transform: capitalize;">' + escapeHtml(s.room.category) + '</div>' +
              statusHtml +
              '</div></div>'
            );
          })
          .join('');
      }

      // Disable submit when slot cannot be fulfilled or guests exceed max capacity
      const capacityBlocked = guests > maxAllowedWithExtra;
      if (submitBtn) {
        submitBtn.disabled = !avail.canFulfill || capacityBlocked;
      }

      // Update Summary Panel
      const visualRoom = window.UU_ROOMS && window.UU_ROOMS[catKey];
      if (visualRoom && summaryImg) summaryImg.src = visualRoom.image;
      if (summaryTitle) summaryTitle.textContent = cat.name + ' (' + roomCount + (roomCount === 1 ? ' Room' : ' Rooms') + ')';
      if (summaryMeta) summaryMeta.textContent = cat.subtitle;

      if (summaryDates) {
        summaryDates.textContent = avail.validRange
          ? store.formatReadableDateTime(checkIn) + ' → ' + store.formatReadableDateTime(checkOut)
          : 'Select valid date & time';
      }

      if (summaryRooms) {
        summaryRooms.textContent = avail.canFulfill
          ? 'Room ' + avail.suggestedRoomNumbers.join(', Room ')
          : 'Unavailable';
        summaryRooms.className = avail.canFulfill
          ? 'font-mono-code fw-medium text-success'
          : 'font-mono-code fw-medium text-danger';
      }

      const nights = avail.validRange ? store.computeNights(checkIn, checkOut) : 1;
      const pricing = store.calculatePricing(catKey, roomCount, nights, extraBeds);

      if (summaryNights) summaryNights.textContent = nights + (nights === 1 ? ' Night' : ' Nights');
      if (summaryGuests) {
        summaryGuests.textContent =
          guests + ' Guest(s)' + (extraBeds > 0 ? ' · ' + extraBeds + ' Extra Bed(s)' : '');
      }
      if (summaryRoomRateLabel) {
        summaryRoomRateLabel.textContent =
          roomCount + ' Room(s) × ' + nights + ' Night(s) @ ' + store.formatINR(cat.ratePerNight);
      }
      if (summaryRoomCharge) summaryRoomCharge.textContent = store.formatINR(pricing.roomSubtotal);
      if (summaryExtraBedLabel) {
        summaryExtraBedLabel.textContent =
          extraBeds + ' Extra Bed(s) × ' + nights + ' Night(s) @ ' + store.formatINR(cat.extraBedRate);
      }
      if (summaryExtraBedCharge) summaryExtraBedCharge.textContent = store.formatINR(pricing.extraBedSubtotal);
      if (summaryTaxCharge) summaryTaxCharge.textContent = store.formatINR(pricing.taxAmount);
      if (summaryTotalCharge) summaryTotalCharge.textContent = store.formatINR(pricing.totalAmount);
    }

    [
      roomSelect,
      roomCountSelect,
      checkInInput,
      checkInTimeInput,
      checkOutInput,
      checkOutTimeInput,
      guestsInput,
      extraBedsSelect
    ].forEach(function (el) {
      if (el) el.addEventListener('change', updateBookingState);
    });

    updateBookingState();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      form.classList.add('was-validated');

      if (!form.checkValidity()) {
        window.uuShowToast('Incomplete Form', 'Please fill in all required guest details before continuing.');
        return;
      }

      if (!lastAvailability || !lastAvailability.canFulfill) {
        window.uuShowToast('Rooms Unavailable', 'Selected room count is not available for that date and time.');
        return;
      }

      const catKey = roomSelect.value;
      const cat = store.CATEGORIES[catKey];
      const roomCount = Number(roomCountSelect.value) || 1;
      const guests = Number(guestsInput.value) || 1;
      const extraBeds = Number(extraBedsSelect.value) || 0;
      const maxAllowed = (cat.baseGuests + cat.maxExtraBedsPerRoom) * roomCount;

      if (guests > maxAllowed) {
        window.uuShowToast('Capacity Exceeded', 'Please add another room or reduce guest count.');
        return;
      }

      if (guests > cat.baseGuests * roomCount + extraBeds) {
        window.uuShowToast('Extra Bed Required', 'Please select extra bed(s) to accommodate all guests.');
        return;
      }

      const checkIn = store.combineDateTime(checkInInput.value, checkInTimeInput.value || '13:00');
      const checkOut = store.combineDateTime(checkOutInput.value, checkOutTimeInput.value || '11:00');
      const nights = store.computeNights(checkIn, checkOut);
      const pricing = store.calculatePricing(catKey, roomCount, nights, extraBeds);

      store.setPendingCheckout({
        category: catKey,
        roomCount: roomCount,
        preferredRooms: lastAvailability.suggestedRoomNumbers,
        guests: guests,
        extraBeds: extraBeds,
        checkIn: checkIn,
        checkOut: checkOut,
        guestName: document.getElementById('guestFullName').value.trim(),
        guestEmail: document.getElementById('guestEmail').value.trim(),
        guestMobile: document.getElementById('guestMobile').value.trim(),
        guestNotes: (document.getElementById('guestNotes').value || '').trim(),
        pricing: pricing
      });

      window.uuShowToast('Proceeding to Checkout', 'Rooms reserved temporarily. Opening payment screen...');
      setTimeout(function () {
        window.location.href = 'payment.html';
      }, 450);
    });
  }

  // 4. Payment Page Live Checkout & Reservation Lock
  function initPaymentPage() {
    const paymentForm = document.getElementById('uuPaymentForm');
    if (!paymentForm || !window.UUHotelStore) return;

    const store = window.UUHotelStore;
    const methodTabs = document.querySelectorAll('[data-pay-method]');
    const panels = document.querySelectorAll('[data-pay-panel]');
    let selectedMethod = 'upi';

    methodTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        selectedMethod = tab.getAttribute('data-pay-method') || 'upi';
        methodTabs.forEach(function (t) {
          t.classList.remove('active');
        });
        tab.classList.add('active');

        panels.forEach(function (p) {
          p.classList.toggle('d-none', p.getAttribute('data-pay-panel') !== selectedMethod);
        });
      });
    });

    const draft = store.getPendingCheckout();
    const noDraftAlert = document.getElementById('payNoDraftAlert');
    const submitBtn = document.getElementById('uuPaySubmitBtn');

    if (!draft) {
      if (noDraftAlert) noDraftAlert.classList.remove('d-none');
      if (submitBtn) submitBtn.disabled = true;
      return;
    }

    const cat = store.CATEGORIES[draft.category] || store.CATEGORIES.standard;
    const setText = function (id, val) {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setText('paySummaryCategory', cat.name + ' (' + draft.roomCount + ' Room' + (draft.roomCount > 1 ? 's' : '') + ')');
    setText('paySummaryRooms', 'Room ' + (draft.preferredRooms || []).join(', Room '));
    setText('paySummaryCheckIn', store.formatReadableDateTime(draft.checkIn));
    setText('paySummaryCheckOut', store.formatReadableDateTime(draft.checkOut));
    setText(
      'paySummaryOccupancy',
      draft.guests + ' Guest(s)' + (draft.extraBeds > 0 ? ' · ' + draft.extraBeds + ' Extra Bed(s)' : '')
    );

    setText('payGuestName', draft.guestName);
    setText('payGuestEmail', draft.guestEmail);
    setText('payGuestMobile', draft.guestMobile);

    setText('payRoomSubtotal', store.formatINR(draft.pricing.roomSubtotal));
    setText('payExtraBedSubtotal', store.formatINR(draft.pricing.extraBedSubtotal));
    setText('payTaxAmount', store.formatINR(draft.pricing.taxAmount));
    setText('payTotalAmount', store.formatINR(draft.pricing.totalAmount));

    paymentForm.addEventListener('submit', function (e) {
      e.preventDefault();

      const payLabel =
        selectedMethod === 'card'
          ? 'Paid (Card)'
          : selectedMethod === 'netbanking'
          ? 'Paid (Net Banking)'
          : 'Paid (UPI)';

      const result = store.createBooking({
        category: draft.category,
        roomCount: draft.roomCount,
        preferredRooms: draft.preferredRooms,
        guests: draft.guests,
        extraBeds: draft.extraBeds,
        checkIn: draft.checkIn,
        checkOut: draft.checkOut,
        guestName: draft.guestName,
        guestEmail: draft.guestEmail,
        guestMobile: draft.guestMobile,
        guestNotes: draft.guestNotes,
        paymentStatus: payLabel
      });

      if (!result.ok) {
        window.uuShowToast('Allocation Conflict', result.error);
        return;
      }

      store.clearPendingCheckout();

      const b = result.booking;
      setText('payModalBookingId', b.bookingId);
      setText('payModalRooms', 'Room ' + b.roomNumbers.join(', Room '));
      setText('payModalTotal', store.formatINR(b.pricing.totalAmount));

      const invLink = document.getElementById('payModalInvoiceLink');
      const trackLink = document.getElementById('payModalTrackLink');
      if (invLink) invLink.href = 'invoice.html?id=' + encodeURIComponent(b.bookingId);
      if (trackLink) trackLink.href = 'track-booking.html?id=' + encodeURIComponent(b.bookingId);

      const demoModalEl = document.getElementById('uuPaymentDemoModal');
      if (demoModalEl && window.bootstrap) {
        window.bootstrap.Modal.getOrCreateInstance(demoModalEl).show();
      } else {
        window.uuShowToast('Confirmed', 'Booking ' + b.bookingId + ' confirmed!');
      }
    });
  }

  // 5. Track Booking Page (Live Lookup in UUHotelStore)
  function initTrackBookingPage() {
    const form = document.getElementById('uuTrackBookingForm');
    if (!form || !window.UUHotelStore) return;

    const store = window.UUHotelStore;
    const bookingIdInput = document.getElementById('trackBookingId');
    const contactInput = document.getElementById('trackContact');
    const quickList = document.getElementById('uuTrackQuickList');

    const titleEl = document.getElementById('uuTrackEmptyTitle');
    const descEl = document.getElementById('uuTrackEmptyDesc');
    const statusEl = document.getElementById('uuTrackStatus');
    const roomsEl = document.getElementById('uuTrackRooms');
    const extraTotalEl = document.getElementById('uuTrackExtraTotal');
    const datesCard = document.getElementById('uuTrackDatesCard');
    const guestNameEl = document.getElementById('uuTrackGuestName');
    const windowEl = document.getElementById('uuTrackWindow');
    const invoiceBtn = document.getElementById('uuTrackInvoiceBtn');

    function displayBooking(b) {
      if (!b) {
        if (titleEl) titleEl.textContent = 'Reservation Not Found';
        if (descEl) {
          descEl.textContent = 'No booking matched that Booking ID and contact. Try selecting one of the active bookings on the left.';
        }
        if (statusEl) statusEl.textContent = '—';
        if (roomsEl) roomsEl.textContent = '—';
        if (extraTotalEl) extraTotalEl.textContent = '—';
        if (datesCard) datesCard.classList.add('d-none');
        return;
      }

      const catName = (store.CATEGORIES[b.category] && store.CATEGORIES[b.category].name) || b.category;
      if (titleEl) titleEl.textContent = b.bookingId + ' — ' + catName;
      if (descEl) {
        descEl.textContent =
          b.roomCount + ' Room(s) allocated · ' + b.guests + ' Guest(s) · ' + b.paymentStatus;
      }
      if (statusEl) statusEl.textContent = b.status;
      if (roomsEl) roomsEl.textContent = 'Room ' + b.roomNumbers.join(', Room ');
      if (extraTotalEl) {
        extraTotalEl.textContent =
          (b.extraBeds || 0) + ' Extra Bed · ' + store.formatINR(b.pricing.totalAmount);
      }
      if (datesCard) datesCard.classList.remove('d-none');
      if (guestNameEl) guestNameEl.textContent = b.guestName;
      if (windowEl) {
        windowEl.textContent = store.formatReadableDateTime(b.checkIn) + ' → ' + store.formatReadableDateTime(b.checkOut);
      }
      if (invoiceBtn) {
        invoiceBtn.href = 'invoice.html?id=' + encodeURIComponent(b.bookingId);
      }
    }

    if (quickList) {
      const bookings = store.getBookings().slice(0, 6);
      quickList.innerHTML = bookings
        .map(function (b) {
          return (
            '<button type="button" class="btn btn-uu-outline btn-sm font-mono-code" data-quick-id="' +
            escapeHtml(b.bookingId) +
            '">' +
            escapeHtml(b.bookingId) +
            '</button>'
          );
        })
        .join('');

      quickList.querySelectorAll('[data-quick-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const id = btn.getAttribute('data-quick-id');
          if (bookingIdInput) bookingIdInput.value = id;
          if (contactInput) contactInput.value = '';
          displayBooking(store.getBookingById(id));
        });
      });
    }

    const initialId = getQueryParam('id');
    if (initialId) {
      if (bookingIdInput) bookingIdInput.value = initialId;
      displayBooking(store.getBookingById(initialId));
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      form.classList.add('was-validated');
      if (!form.checkValidity()) {
        window.uuShowToast('Input Required', 'Please enter a Booking ID.');
        return;
      }

      const id = (bookingIdInput.value || '').trim();
      const contact = (contactInput && contactInput.value) || '';
      const found = store.findBooking(id, contact);
      displayBooking(found);

      if (!found) {
        window.uuShowToast('Not Found', 'No matching reservation found for "' + id + '".');
      }
    });
  }

  // 6. Dynamic Invoice Page Loader
  function initInvoicePage() {
    const invIdEl = document.getElementById('invInvoiceId');
    if (!invIdEl || !window.UUHotelStore) return;

    const store = window.UUHotelStore;
    const idParam = getQueryParam('id');
    const bookings = store.getBookings();
    const booking = idParam ? store.getBookingById(idParam) : bookings[0];
    if (!booking) return;

    const cat = store.CATEGORIES[booking.category] || store.CATEGORIES.standard;
    const p = booking.pricing || store.calculatePricing(booking.category, booking.roomCount, 1, booking.extraBeds);

    const setText = function (id, val) {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setText('invInvoiceId', booking.invoiceId);
    setText('invBookingId', booking.bookingId);
    setText('invGuestName', booking.guestName);
    setText('invGuestEmail', booking.guestEmail);
    setText('invGuestMobile', booking.guestMobile);
    setText('invGuestNotes', booking.guestNotes || 'None');

    setText('invCategory', cat.name + ' (' + booking.roomCount + ' Room' + (booking.roomCount > 1 ? 's' : '') + ')');
    setText('invRooms', 'Room ' + booking.roomNumbers.join(', Room '));
    setText('invCheckIn', store.formatReadableDateTime(booking.checkIn));
    setText('invCheckOut', store.formatReadableDateTime(booking.checkOut));
    setText('invNightsBeds', p.nights + ' Night(s) · ' + (booking.extraBeds || 0) + ' Extra Bed(s)');

    const badgeEl = document.getElementById('invPaymentBadge');
    if (badgeEl) {
      badgeEl.innerHTML = '<i class="bi bi-check-circle"></i> <span>' + escapeHtml(booking.paymentStatus || 'Paid') + '</span>';
    }

    setText('invRoomChargeTitle', cat.name + ' (' + booking.roomCount + ' Room' + (booking.roomCount > 1 ? 's' : '') + ')');
    setText('invRoomChargeSub', 'Allocated: Room ' + booking.roomNumbers.join(', Room '));
    setText('invRoomQty', booking.roomCount + ' × ' + p.nights + 'N');
    setText('invRoomRate', store.formatINR(p.ratePerNight));
    setText('invRoomAmount', store.formatINR(p.roomSubtotal));

    setText('invBedQty', (booking.extraBeds || 0) + ' × ' + p.nights + 'N');
    setText('invBedRate', store.formatINR(p.extraBedRate));
    setText('invBedAmount', store.formatINR(p.extraBedSubtotal));

    setText('invSubtotal', store.formatINR(p.subtotal));
    setText('invCgst', store.formatINR(p.cgst));
    setText('invSgst', store.formatINR(p.sgst));
    setText('invTotal', store.formatINR(p.totalAmount));
  }

  // 7. Admin Login Page Password Toggle & Demo Navigation
  function initAdminLoginPage() {
    const form = document.getElementById('uuLoginForm');
    if (!form) return;

    const toggleBtn = document.getElementById('uuTogglePassword');
    const passwordInput = document.getElementById('loginPassword');
    const toggleIcon = document.getElementById('uuTogglePasswordIcon');

    if (toggleBtn && passwordInput) {
      toggleBtn.addEventListener('click', function () {
        const isPass = passwordInput.type === 'password';
        passwordInput.type = isPass ? 'text' : 'password';
        if (toggleIcon) {
          toggleIcon.className = isPass ? 'bi bi-eye-slash' : 'bi bi-eye';
        }
        toggleBtn.setAttribute('aria-label', isPass ? 'Hide password' : 'Show password');
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      form.classList.add('was-validated');
      if (!form.checkValidity()) {
        window.uuShowToast('Credentials Required', 'Please fill in username and password fields.');
        return;
      }

      const roleSelect = document.querySelector('input[name="portalRole"]:checked');
      const target = roleSelect && roleSelect.value === 'staff' ? 'staff-dashboard.html' : 'admin-dashboard.html';
      window.uuShowToast('Opening Portal', 'Loading ' + (target === 'staff-dashboard.html' ? 'Staff Dashboard' : 'Admin Dashboard') + '...');
      setTimeout(function () {
        window.location.href = target;
      }, 450);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initHomepageSearchForm();
    initRoomDetailsPage();
    initBookingPage();
    initPaymentPage();
    initTrackBookingPage();
    initInvoicePage();
    initAdminLoginPage();
  });
})();
