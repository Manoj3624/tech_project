/* ==========================================================================
   UDUPI UPHARA — STAFF & ADMIN 10-ROOM DASHBOARD LOGIC
   Powered by window.UUHotelStore
   ========================================================================== */

(function () {
  'use strict';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function statusBadgeClass(status) {
    if (status === 'Checked-In' || status === 'Confirmed' || status === 'Available') {
      return 'uu-status uu-status-success';
    }
    if (status === 'Checked-Out') {
      return 'uu-status uu-status-warn';
    }
    return 'uu-status uu-status-danger';
  }

  document.addEventListener('DOMContentLoaded', function () {
    const sidebar = document.getElementById('uuDashSidebar');
    const backdrop = document.getElementById('uuSidebarBackdrop');
    const toggleBtn = document.getElementById('uuSidebarToggle');
    const closeBtn = document.getElementById('uuSidebarClose');
    const navButtons = document.querySelectorAll('[data-dash-target]');
    const viewSections = document.querySelectorAll('.uu-dash-view');
    const pageTitle = document.getElementById('uuDashViewTitle');

    function openSidebar() {
      if (sidebar) sidebar.classList.add('is-open');
      if (backdrop) backdrop.classList.add('is-open');
    }

    function closeSidebar() {
      if (sidebar) sidebar.classList.remove('is-open');
      if (backdrop) backdrop.classList.remove('is-open');
    }

    if (toggleBtn) toggleBtn.addEventListener('click', openSidebar);
    if (closeBtn) closeBtn.addEventListener('click', closeSidebar);
    if (backdrop) backdrop.addEventListener('click', closeSidebar);

    navButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const targetId = btn.getAttribute('data-dash-target');
        if (!targetId) return;

        navButtons.forEach(function (b) {
          b.classList.remove('active');
        });
        btn.classList.add('active');

        viewSections.forEach(function (sec) {
          sec.classList.toggle('active', sec.id === targetId);
        });

        if (pageTitle) {
          pageTitle.textContent = btn.getAttribute('data-dash-title') || btn.textContent.trim();
        }

        closeSidebar();
      });
    });

    const store = window.UUHotelStore;
    if (!store) return;

    const setText = function (id, val) {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    function renderStaffFloorGrid() {
      const grid = document.getElementById('staffFloorGrid');
      if (!grid) return;

      const dateInput = document.getElementById('staffGridDate');
      const timeInput = document.getElementById('staffGridTime');
      const d = (dateInput && dateInput.value) || store.formatDateLocal(new Date());
      const t = (timeInput && timeInput.value) || '05:00';

      const slotStart = store.combineDateTime(d, t);
      const endObj = new Date(new Date(slotStart).getTime() + 3600000);
      const slotEnd =
        store.formatDateLocal(endObj) +
        'T' +
        String(endObj.getHours()).padStart(2, '0') +
        ':' +
        String(endObj.getMinutes()).padStart(2, '0');

      const avail = store.checkAvailability({
        category: 'all',
        checkIn: slotStart,
        checkOut: slotEnd,
        roomCount: 1
      });

      grid.innerHTML = avail.roomStates
        .map(function (s) {
          const catName = (store.CATEGORIES[s.room.category] && store.CATEGORIES[s.room.category].name) || s.room.category;
          let badge = '<span class="uu-status uu-status-success mt-2">Available</span>';
          let extraLine = 'Ready for booking';

          if (s.room.status === 'Maintenance') {
            badge = '<span class="uu-status uu-status-danger mt-2">Maintenance</span>';
            extraLine = 'Out of service';
          } else if (!s.isAvailable && s.conflictingBooking) {
            badge = '<span class="uu-status uu-status-warn mt-2">Occupied</span>';
            extraLine =
              s.conflictingBooking.guestName +
              ' (until ' +
              store.formatReadableDateTime(s.conflictingBooking.checkOut) +
              ')';
          }

          return (
            '<button type="button" class="uu-room-slot text-start" data-room-no="' +
            escapeHtml(s.room.roomNo) +
            '" data-room-status="' +
            escapeHtml(extraLine) +
            '">' +
            '<div class="font-mono-code fw-semibold">Room ' + escapeHtml(s.room.roomNo) + '</div>' +
            '<div class="small text-muted">' + escapeHtml(catName) + '</div>' +
            '<div class="small text-muted mt-1" style="font-size: 0.72rem;">' + escapeHtml(extraLine) + '</div>' +
            badge +
            '</button>'
          );
        })
        .join('');

      grid.querySelectorAll('.uu-room-slot').forEach(function (slot) {
        slot.addEventListener('click', function () {
          const roomNo = slot.getAttribute('data-room-no');
          const status = slot.getAttribute('data-room-status');
          window.uuShowToast('Room ' + roomNo + ' (' + d + ' ' + t + ')', status);
        });
      });
    }

    function renderStaffDashboard() {
      const bookings = store.getBookings();
      const rooms = store.getRooms();

      const now = new Date();
      const nowStr =
        store.formatDateLocal(now) +
        'T' +
        String(now.getHours()).padStart(2, '0') +
        ':' +
        String(now.getMinutes()).padStart(2, '0');
      const oneHourLater = new Date(now.getTime() + 3600000);
      const laterStr =
        store.formatDateLocal(oneHourLater) +
        'T' +
        String(oneHourLater.getHours()).padStart(2, '0') +
        ':' +
        String(oneHourLater.getMinutes()).padStart(2, '0');

      const liveAvail = store.checkAvailability({
        category: 'all',
        checkIn: nowStr,
        checkOut: laterStr,
        roomCount: 1
      });

      const checkedInCount = bookings.filter(function (b) {
        return b.status === 'Checked-In';
      }).length;
      const confirmedCount = bookings.filter(function (b) {
        return b.status === 'Confirmed';
      }).length;
      const maintCount = rooms.filter(function (r) {
        return r.status === 'Maintenance';
      }).length;

      setText('staffKpiTotal', String(bookings.length));
      setText('staffKpiCheckIn', String(checkedInCount));
      setText('staffKpiConfirmed', String(confirmedCount));
      setText('staffKpiAvail', String(liveAvail.totalAvailable));
      setText('staffKpiOccupied', String(liveAvail.totalOccupiedOrBlocked - maintCount));
      setText('staffKpiMaint', String(maintCount));

      const tbody = document.getElementById('staffBookingsTbody');
      const searchInput = document.getElementById('staffBookingSearch');
      const query = ((searchInput && searchInput.value) || '').trim().toLowerCase();

      if (tbody) {
        const filtered = bookings.filter(function (b) {
          if (!query) return true;
          return (
            b.bookingId.toLowerCase().indexOf(query) !== -1 ||
            b.guestName.toLowerCase().indexOf(query) !== -1 ||
            b.roomNumbers.join(',').indexOf(query) !== -1
          );
        });

        if (filtered.length === 0) {
          tbody.innerHTML =
            '<tr><td colspan="8" class="text-center py-4 text-muted">No matching reservations found.</td></tr>';
        } else {
          tbody.innerHTML = filtered
            .map(function (b) {
              const catName = (store.CATEGORIES[b.category] && store.CATEGORIES[b.category].name) || b.category;
              const bedsText = b.extraBeds > 0 ? ' · +' + b.extraBeds + ' Bed' : '';
              return (
                '<tr>' +
                '<td class="font-mono-code fw-medium">' + escapeHtml(b.bookingId) + '</td>' +
                '<td>' + escapeHtml(b.guestName) + '<div class="small text-muted">' + escapeHtml(b.guestMobile) + '</div></td>' +
                '<td>' + escapeHtml(catName) + '</td>' +
                '<td class="small tabular-nums">' + escapeHtml(store.formatReadableDateTime(b.checkIn)) + '</td>' +
                '<td class="small tabular-nums">' + escapeHtml(store.formatReadableDateTime(b.checkOut)) + '</td>' +
                '<td class="font-mono-code small">Room ' + escapeHtml(b.roomNumbers.join(', ')) + escapeHtml(bedsText) + '</td>' +
                '<td><span class="' + statusBadgeClass(b.status) + '">' + escapeHtml(b.status) + '</span></td>' +
                '<td class="text-end">' +
                '<div class="btn-group btn-group-sm">' +
                (b.status === 'Confirmed'
                  ? '<button type="button" class="btn btn-outline-success" data-action="checkin" data-id="' + escapeHtml(b.bookingId) + '">Check-In</button>'
                  : '') +
                (b.status === 'Checked-In'
                  ? '<button type="button" class="btn btn-outline-warning" data-action="checkout" data-id="' + escapeHtml(b.bookingId) + '">Check-Out</button>'
                  : '') +
                (b.status === 'Confirmed' || b.status === 'Checked-In'
                  ? '<button type="button" class="btn btn-outline-danger" data-action="cancel" data-id="' + escapeHtml(b.bookingId) + '">Cancel</button>'
                  : '') +
                '<a href="invoice.html?id=' + encodeURIComponent(b.bookingId) + '" class="btn btn-outline-secondary">Invoice</a>' +
                '</div>' +
                '</td>' +
                '</tr>'
              );
            })
            .join('');

          tbody.querySelectorAll('[data-action]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              const id = btn.getAttribute('data-id');
              const act = btn.getAttribute('data-action');
              const nextStatus =
                act === 'checkin' ? 'Checked-In' : act === 'checkout' ? 'Checked-Out' : 'Cancelled';
              store.updateBookingStatus(id, nextStatus);
              window.uuShowToast('Updated ' + id, 'Status changed to ' + nextStatus + '.');
              renderAll();
            });
          });
        }
      }

      renderStaffFloorGrid();
    }

    function renderAdminDashboard() {
      const bookings = store.getBookings();
      const rooms = store.getRooms();

      const activeBookings = bookings.filter(function (b) {
        return b.status === 'Confirmed' || b.status === 'Checked-In';
      });
      const revenue = activeBookings.reduce(function (sum, b) {
        return sum + (b.pricing ? b.pricing.totalAmount : 0);
      }, 0);

      const now = new Date();
      const nowStr =
        store.formatDateLocal(now) +
        'T' +
        String(now.getHours()).padStart(2, '0') +
        ':' +
        String(now.getMinutes()).padStart(2, '0');
      const oneHourLater = new Date(now.getTime() + 3600000);
      const laterStr =
        store.formatDateLocal(oneHourLater) +
        'T' +
        String(oneHourLater.getHours()).padStart(2, '0') +
        ':' +
        String(oneHourLater.getMinutes()).padStart(2, '0');

      const liveAvail = store.checkAvailability({
        category: 'all',
        checkIn: nowStr,
        checkOut: laterStr,
        roomCount: 1
      });
      const occCount = liveAvail.totalOccupiedOrBlocked;
      const occPct = rooms.length ? Math.round((occCount / rooms.length) * 100) : 0;

      setText('adminKpiRevenue', store.formatINR(revenue));
      setText('adminKpiOccupancy', occPct + '%');
      setText('adminKpiOccupancyNote', occCount + ' / ' + rooms.length + ' occupied or blocked now');
      setText('adminKpiRoomTotal', String(rooms.length));
      setText('adminKpiBookings', String(activeBookings.length));

      const adminBookingsTbody = document.getElementById('adminBookingsTbody');
      if (adminBookingsTbody) {
        if (bookings.length === 0) {
          adminBookingsTbody.innerHTML =
            '<tr><td colspan="6" class="text-center py-4 text-muted">No bookings recorded yet.</td></tr>';
        } else {
          adminBookingsTbody.innerHTML = bookings
            .map(function (b) {
              const catName = (store.CATEGORIES[b.category] && store.CATEGORIES[b.category].name) || b.category;
              return (
                '<tr>' +
                '<td class="font-mono-code fw-medium">' + escapeHtml(b.bookingId) + '</td>' +
                '<td>' + escapeHtml(b.guestName) + '<div class="small text-muted">Room ' + escapeHtml(b.roomNumbers.join(', ')) + (b.extraBeds > 0 ? ' · +' + b.extraBeds + ' Bed' : '') + '</div></td>' +
                '<td>' + escapeHtml(catName) + '</td>' +
                '<td class="small tabular-nums">' + escapeHtml(store.formatReadableDateTime(b.checkIn)) + ' → ' + escapeHtml(store.formatReadableDateTime(b.checkOut)) + '</td>' +
                '<td class="tabular-nums fw-medium">' + escapeHtml(store.formatINR(b.pricing ? b.pricing.totalAmount : 0)) + '</td>' +
                '<td><span class="' + statusBadgeClass(b.status) + '">' + escapeHtml(b.status) + '</span></td>' +
                '</tr>'
              );
            })
            .join('');
        }
      }

      const adminRoomsTbody = document.getElementById('adminRoomsTbody');
      if (adminRoomsTbody) {
        adminRoomsTbody.innerHTML = rooms
          .map(function (r) {
            const cat = store.CATEGORIES[r.category] || store.CATEGORIES.standard;
            return (
              '<tr>' +
              '<td class="font-mono-code fw-semibold">Room ' + escapeHtml(r.roomNo) + '</td>' +
              '<td>' + escapeHtml(cat.name) + '</td>' +
              '<td class="small text-muted">' + escapeHtml(r.floor) + '</td>' +
              '<td class="tabular-nums">' + escapeHtml(store.formatINR(cat.ratePerNight)) + ' / night</td>' +
              '<td><span class="' + statusBadgeClass(r.status) + '">' + escapeHtml(r.status) + '</span></td>' +
              '<td class="text-end">' +
              '<button type="button" class="btn btn-uu-outline btn-sm" data-toggle-maint="' + escapeHtml(r.roomNo) + '">' +
              (r.status === 'Maintenance' ? 'Mark Available' : 'Set Maintenance') +
              '</button>' +
              '</td>' +
              '</tr>'
            );
          })
          .join('');

        adminRoomsTbody.querySelectorAll('[data-toggle-maint]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const roomNo = btn.getAttribute('data-toggle-maint');
            const updated = store.toggleRoomMaintenance(roomNo);
            if (updated) {
              window.uuShowToast('Room ' + roomNo, 'Status updated to ' + updated.status + '.');
              renderAll();
            }
          });
        });
      }
    }

    function renderAll() {
      renderStaffDashboard();
      renderAdminDashboard();
    }

    const searchInput = document.getElementById('staffBookingSearch');
    if (searchInput) searchInput.addEventListener('input', renderStaffDashboard);

    const gridCheckBtn = document.getElementById('staffGridCheckBtn');
    const gridDate = document.getElementById('staffGridDate');
    const gridTime = document.getElementById('staffGridTime');
    if (gridCheckBtn) gridCheckBtn.addEventListener('click', renderStaffFloorGrid);
    if (gridDate) gridDate.addEventListener('change', renderStaffFloorGrid);
    if (gridTime) gridTime.addEventListener('change', renderStaffFloorGrid);

    const simBtn = document.getElementById('uuSimFullHotelBtn');
    if (simBtn) {
      simBtn.addEventListener('click', function () {
        const added = store.simulateAllRoomsBooked();
        window.uuShowToast(
          'All 10 Rooms Booked',
          added > 0
            ? 'Filled ' + added + ' remaining room(s) for today–tomorrow. Homepage & Booking now show Sold Out.'
            : 'All 10 rooms are already booked or in maintenance for today.'
        );
        renderAll();
      });
    }

    const resetBtn = document.getElementById('uuResetDemoBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        store.resetDemoData();
        window.uuShowToast('Demo Reset', 'Restored default 10-room inventory and sample bookings.');
        renderAll();
      });
    }

    const roomForm = document.getElementById('uuRoomModalForm');
    if (roomForm) {
      roomForm.addEventListener('submit', function (e) {
        e.preventDefault();
        roomForm.classList.add('was-validated');
        if (!roomForm.checkValidity()) {
          window.uuShowToast('Validation Notice', 'Please complete the room number and category fields.');
          return;
        }

        const roomNo = document.getElementById('modalRoomNumber').value.trim();
        const rawCat = document.getElementById('modalRoomCategory').value.toLowerCase();
        const catKey = rawCat.indexOf('suite') !== -1 ? 'suite' : rawCat.indexOf('deluxe') !== -1 ? 'deluxe' : 'standard';
        const floor = document.getElementById('modalRoomFloor').value.trim() || 'Main Wing';
        const status = document.getElementById('modalRoomStatus').value || 'Available';

        store.upsertRoom({
          roomNo: roomNo,
          category: catKey,
          floor: floor,
          status: status
        });

        const modalEl = document.getElementById('uuRoomFormModal');
        if (modalEl && window.bootstrap) {
          window.bootstrap.Modal.getOrCreateInstance(modalEl).hide();
        }
        window.uuShowToast('Room Saved', 'Room ' + roomNo + ' saved to live inventory.');
        roomForm.classList.remove('was-validated');
        roomForm.reset();
        renderAll();
      });
    }

    renderAll();
  });
})();
