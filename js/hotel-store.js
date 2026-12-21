/* ==========================================================================
   UDUPI UPHARA — 10-ROOM INVENTORY, DATE-TIME OVERLAP & ALLOCATION STORE
   Shared client-side state persisted in localStorage across all pages.
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY_ROOMS = 'uu_hotel_rooms_v1';
  const STORAGE_KEY_BOOKINGS = 'uu_hotel_bookings_v1';
  const STORAGE_KEY_PENDING = 'uu_pending_checkout_v1';
  const STORAGE_KEY_COUNTER = 'uu_booking_counter_v1';
  const STORAGE_KEY_CATEGORIES = 'uu_hotel_categories_v1';

  const DEFAULT_CATEGORIES = {
    standard: {
      key: 'standard',
      name: 'Standard Room',
      subtitle: 'Courtyard Wing · Tranquil Garden Access',
      ratePerNight: 3200,
      extraBedRate: 800,
      baseGuests: 2,
      maxExtraBedsPerRoom: 1
    },
    deluxe: {
      key: 'deluxe',
      name: 'Deluxe Room',
      subtitle: 'Palm Grove Wing · Private Balcony',
      ratePerNight: 4800,
      extraBedRate: 1000,
      baseGuests: 3,
      maxExtraBedsPerRoom: 1
    },
    suite: {
      key: 'suite',
      name: 'Suite Room',
      subtitle: 'Heritage Pavilion · Separate Living Salon',
      ratePerNight: 7500,
      extraBedRate: 1200,
      baseGuests: 4,
      maxExtraBedsPerRoom: 2
    }
  };

  function cloneDefaultCategories() {
    const copy = {};
    Object.keys(DEFAULT_CATEGORIES).forEach(function (k) {
      copy[k] = Object.assign({}, DEFAULT_CATEGORIES[k]);
    });
    return copy;
  }

  const CATEGORIES = cloneDefaultCategories();

  (function hydrateCategories() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_CATEGORIES);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return;
      Object.keys(CATEGORIES).forEach(function (k) {
        if (!saved[k]) return;
        const rate = Number(saved[k].ratePerNight);
        const bedRate = Number(saved[k].extraBedRate);
        if (!Number.isNaN(rate) && rate > 0) {
          CATEGORIES[k].ratePerNight = Math.round(rate);
        }
        if (!Number.isNaN(bedRate) && bedRate >= 0) {
          CATEGORIES[k].extraBedRate = Math.round(bedRate);
        }
      });
    } catch (e) {
      // Ignore storage parse errors
    }
  })();

  const DEFAULT_ROOMS = [
    { roomNo: '101', category: 'standard', floor: 'Courtyard Floor 1', status: 'Available' },
    { roomNo: '102', category: 'standard', floor: 'Courtyard Floor 1', status: 'Available' },
    { roomNo: '103', category: 'standard', floor: 'Courtyard Floor 1', status: 'Available' },
    { roomNo: '104', category: 'standard', floor: 'Courtyard Floor 2', status: 'Available' },
    { roomNo: '201', category: 'deluxe', floor: 'Palm Wing Floor 2', status: 'Available' },
    { roomNo: '202', category: 'deluxe', floor: 'Palm Wing Floor 2', status: 'Available' },
    { roomNo: '203', category: 'deluxe', floor: 'Palm Wing Floor 2', status: 'Available' },
    { roomNo: '204', category: 'deluxe', floor: 'Palm Wing Floor 3', status: 'Available' },
    { roomNo: '301', category: 'suite', floor: 'Heritage Pavilion 3', status: 'Available' },
    { roomNo: '302', category: 'suite', floor: 'Heritage Pavilion 3', status: 'Available' }
  ];

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatDateLocal(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function addDays(baseDate, days) {
    const d = new Date(baseDate.getTime());
    d.setDate(d.getDate() + days);
    return d;
  }

  function combineDateTime(dateStr, timeStr) {
    if (!dateStr) return '';
    return dateStr + 'T' + (timeStr || '13:00');
  }

  function parseDateTimeMs(dateTimeStr) {
    if (!dateTimeStr) return NaN;
    const ms = new Date(dateTimeStr).getTime();
    return ms;
  }

  function formatReadableDateTime(dateTimeStr) {
    if (!dateTimeStr) return '—';
    const d = new Date(dateTimeStr);
    if (Number.isNaN(d.getTime())) return dateTimeStr;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  }

  function formatINR(amount) {
    return '₹ ' + Number(amount || 0).toLocaleString('en-IN');
  }

  function computeNights(checkInStr, checkOutStr) {
    const inDate = (checkInStr || '').split('T')[0];
    const outDate = (checkOutStr || '').split('T')[0];
    if (!inDate || !outDate) return 1;
    const d1 = Date.parse(inDate + 'T00:00:00Z');
    const d2 = Date.parse(outDate + 'T00:00:00Z');
    if (Number.isNaN(d1) || Number.isNaN(d2)) return 1;
    if (d2 <= d1) return 1;
    return Math.max(1, Math.round((d2 - d1) / 86400000));
  }

  function calculatePricing(categoryKey, roomCount, nights, extraBeds) {
    const cat = CATEGORIES[categoryKey] || CATEGORIES.standard;
    const count = Math.max(1, Number(roomCount) || 1);
    const n = Math.max(1, Number(nights) || 1);
    const beds = Math.max(0, Number(extraBeds) || 0);

    const roomSubtotal = cat.ratePerNight * count * n;
    const extraBedSubtotal = cat.extraBedRate * beds * n;
    const subtotal = roomSubtotal + extraBedSubtotal;
    const cgst = Math.round(subtotal * 0.06);
    const sgst = Math.round(subtotal * 0.06);
    const totalAmount = subtotal + cgst + sgst;

    return {
      ratePerNight: cat.ratePerNight,
      extraBedRate: cat.extraBedRate,
      nights: n,
      roomCount: count,
      extraBeds: beds,
      roomSubtotal: roomSubtotal,
      extraBedSubtotal: extraBedSubtotal,
      subtotal: subtotal,
      cgst: cgst,
      sgst: sgst,
      taxAmount: cgst + sgst,
      totalAmount: totalAmount
    };
  }

  function buildSeedBookings() {
    const today = new Date();
    const d0 = formatDateLocal(today);
    const d1 = formatDateLocal(addDays(today, 1));
    const d2 = formatDateLocal(addDays(today, 2));
    const d3 = formatDateLocal(addDays(today, 3));

    const p1 = calculatePricing('standard', 1, 1, 0);
    const p2 = calculatePricing('deluxe', 1, 2, 1);
    const p3 = calculatePricing('suite', 1, 2, 0);

    return [
      {
        bookingId: 'BK-UU-2026-1001',
        invoiceId: 'INV-UU-2026-1001',
        guestName: 'Aarav Shenoy',
        guestEmail: 'aarav.shenoy@example.com',
        guestMobile: '+91 98450 11223',
        guestNotes: 'Early morning temple visit',
        category: 'standard',
        roomCount: 1,
        roomNumbers: ['101'],
        guests: 2,
        extraBeds: 0,
        checkIn: d0 + 'T13:00',
        checkOut: d1 + 'T11:00',
        status: 'Checked-In',
        paymentStatus: 'Paid (UPI)',
        pricing: p1,
        createdAt: new Date().toISOString()
      },
      {
        bookingId: 'BK-UU-2026-1002',
        invoiceId: 'INV-UU-2026-1002',
        guestName: 'Meera Pai & Family',
        guestEmail: 'meera.pai@example.com',
        guestMobile: '+91 99001 44556',
        guestNotes: '1 extra bed requested for child',
        category: 'deluxe',
        roomCount: 1,
        roomNumbers: ['201'],
        guests: 4,
        extraBeds: 1,
        checkIn: d0 + 'T14:00',
        checkOut: d2 + 'T11:00',
        status: 'Checked-In',
        paymentStatus: 'Paid (Card)',
        pricing: p2,
        createdAt: new Date().toISOString()
      },
      {
        bookingId: 'BK-UU-2026-1003',
        invoiceId: 'INV-UU-2026-1003',
        guestName: 'Vikramaditya Kamath',
        guestEmail: 'vikram.k@example.com',
        guestMobile: '+91 97410 77889',
        guestNotes: 'Courtyard view preferred',
        category: 'suite',
        roomCount: 1,
        roomNumbers: ['301'],
        guests: 3,
        extraBeds: 0,
        checkIn: d1 + 'T12:00',
        checkOut: d3 + 'T11:00',
        status: 'Confirmed',
        paymentStatus: 'Paid (Net Banking)',
        pricing: p3,
        createdAt: new Date().toISOString()
      }
    ];
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // Ignore storage quota errors
    }
  }

  function ensureInitialized() {
    try {
      if (!localStorage.getItem(STORAGE_KEY_ROOMS)) {
        saveJson(STORAGE_KEY_ROOMS, DEFAULT_ROOMS);
      }
      if (!localStorage.getItem(STORAGE_KEY_BOOKINGS)) {
        saveJson(STORAGE_KEY_BOOKINGS, buildSeedBookings());
      }
      if (!localStorage.getItem(STORAGE_KEY_COUNTER)) {
        saveJson(STORAGE_KEY_COUNTER, 1004);
      }
    } catch (e) {
      // Ignore storage access errors
    }
  }

  function getRooms() {
    ensureInitialized();
    return loadJson(STORAGE_KEY_ROOMS, DEFAULT_ROOMS);
  }

  function saveRooms(rooms) {
    saveJson(STORAGE_KEY_ROOMS, rooms);
  }

  function getBookings() {
    ensureInitialized();
    return loadJson(STORAGE_KEY_BOOKINGS, []);
  }

  function saveBookings(bookings) {
    saveJson(STORAGE_KEY_BOOKINGS, bookings);
  }

  function nextBookingNumber() {
    ensureInitialized();
    const n = Number(loadJson(STORAGE_KEY_COUNTER, 1004)) || 1004;
    saveJson(STORAGE_KEY_COUNTER, n + 1);
    return n;
  }

  function isActiveBooking(b) {
    return b && b.status !== 'Cancelled' && b.status !== 'Checked-Out';
  }

  function intervalsOverlap(startA, endA, startB, endB) {
    return startA < endB && endA > startB;
  }

  /**
   * Check 10-room availability for a date+time interval [checkIn, checkOut].
   * Detects exact time conflicts (e.g., 28 Jan 05:00 AM while previous guest checks out at 11:00 AM).
   */
  function checkAvailability(opts) {
    const rooms = getRooms();
    const bookings = getBookings();

    const category = (opts && opts.category) || 'all';
    const checkIn = opts && opts.checkIn;
    const checkOut = opts && opts.checkOut;
    const requestedRooms = Math.max(1, Number(opts && opts.roomCount) || 1);

    const startMs = parseDateTimeMs(checkIn);
    const endMs = parseDateTimeMs(checkOut);
    const validRange = !Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs > startMs;

    const roomStates = rooms.map(function (room) {
      if (room.status === 'Maintenance') {
        return {
          room: room,
          isAvailable: false,
          reason: 'Under Maintenance',
          conflictingBooking: null
        };
      }

      if (!validRange) {
        return {
          room: room,
          isAvailable: true,
          reason: 'Available',
          conflictingBooking: null
        };
      }

      const conflict = bookings.find(function (b) {
        if (!isActiveBooking(b)) return false;
        if (!Array.isArray(b.roomNumbers) || b.roomNumbers.indexOf(room.roomNo) === -1) return false;
        const bStart = parseDateTimeMs(b.checkIn);
        const bEnd = parseDateTimeMs(b.checkOut);
        if (Number.isNaN(bStart) || Number.isNaN(bEnd)) return false;
        return intervalsOverlap(startMs, endMs, bStart, bEnd);
      });

      if (conflict) {
        return {
          room: room,
          isAvailable: false,
          reason: 'Booked until ' + formatReadableDateTime(conflict.checkOut),
          conflictingBooking: conflict
        };
      }

      return {
        room: room,
        isAvailable: true,
        reason: 'Available',
        conflictingBooking: null
      };
    });

    const availableAll = roomStates.filter(function (s) {
      return s.isAvailable;
    });

    const byCategory = {
      standard: { total: 0, available: 0, availableRooms: [] },
      deluxe: { total: 0, available: 0, availableRooms: [] },
      suite: { total: 0, available: 0, availableRooms: [] }
    };

    roomStates.forEach(function (s) {
      const cat = byCategory[s.room.category];
      if (!cat) return;
      cat.total += 1;
      if (s.isAvailable) {
        cat.available += 1;
        cat.availableRooms.push(s.room.roomNo);
      }
    });

    const matchingStates =
      category === 'all'
        ? roomStates
        : roomStates.filter(function (s) {
            return s.room.category === category;
          });

    const matchingAvailable = matchingStates.filter(function (s) {
      return s.isAvailable;
    });

    const matchingConflicts = matchingStates.filter(function (s) {
      return !s.isAvailable && s.conflictingBooking;
    });

    let earliestNextFree = null;
    roomStates.forEach(function (s) {
      if (s.conflictingBooking && s.conflictingBooking.checkOut) {
        const ms = parseDateTimeMs(s.conflictingBooking.checkOut);
        if (!Number.isNaN(ms) && (earliestNextFree === null || ms < earliestNextFree)) {
          earliestNextFree = ms;
        }
      }
    });

    return {
      validRange: validRange,
      totalRooms: rooms.length,
      totalAvailable: availableAll.length,
      totalOccupiedOrBlocked: rooms.length - availableAll.length,
      isHotelSoldOut: availableAll.length === 0,
      category: category,
      requestedRooms: requestedRooms,
      categoryAvailableCount: matchingAvailable.length,
      canFulfill: validRange && matchingAvailable.length >= requestedRooms,
      suggestedRoomNumbers: matchingAvailable.slice(0, requestedRooms).map(function (s) {
        return s.room.roomNo;
      }),
      matchingConflicts: matchingConflicts,
      roomStates: roomStates,
      byCategory: byCategory,
      earliestNextFreeText: earliestNextFree ? formatReadableDateTime(new Date(earliestNextFree).toISOString()) : null
    };
  }

  function createBooking(payload) {
    const avail = checkAvailability({
      category: payload.category,
      checkIn: payload.checkIn,
      checkOut: payload.checkOut,
      roomCount: payload.roomCount
    });

    if (!avail.validRange) {
      return { ok: false, error: 'Check-out date and time must be after check-in date and time.' };
    }

    if (avail.isHotelSoldOut) {
      return {
        ok: false,
        error: 'All ' + avail.totalRooms + ' hotel rooms are booked during this date and time slot.'
      };
    }

    if (!avail.canFulfill) {
      const catInfo = CATEGORIES[payload.category] || CATEGORIES.standard;
      return {
        ok: false,
        error:
          'Only ' +
          avail.categoryAvailableCount +
          ' ' +
          catInfo.name +
          '(s) available for the selected date & time (requested ' +
          payload.roomCount +
          ').'
      };
    }

    const allocatedRooms =
      Array.isArray(payload.preferredRooms) && payload.preferredRooms.length === payload.roomCount
        ? payload.preferredRooms
        : avail.suggestedRoomNumbers;

    const nights = computeNights(payload.checkIn, payload.checkOut);
    const pricing = calculatePricing(payload.category, payload.roomCount, nights, payload.extraBeds);

    const num = nextBookingNumber();
    const booking = {
      bookingId: 'BK-UU-2026-' + num,
      invoiceId: 'INV-UU-2026-' + num,
      guestName: payload.guestName,
      guestEmail: payload.guestEmail,
      guestMobile: payload.guestMobile,
      guestNotes: payload.guestNotes || '',
      category: payload.category,
      roomCount: Number(payload.roomCount) || 1,
      roomNumbers: allocatedRooms,
      guests: Number(payload.guests) || 1,
      extraBeds: Number(payload.extraBeds) || 0,
      checkIn: payload.checkIn,
      checkOut: payload.checkOut,
      status: 'Confirmed',
      paymentStatus: payload.paymentStatus || 'Paid (UPI)',
      pricing: pricing,
      createdAt: new Date().toISOString()
    };

    const bookings = getBookings();
    bookings.unshift(booking);
    saveBookings(bookings);
    return { ok: true, booking: booking };
  }

  function findBooking(bookingId, contactQuery) {
    const bookings = getBookings();
    const idNorm = (bookingId || '').trim().toLowerCase();
    const contactNorm = (contactQuery || '').trim().toLowerCase();

    return bookings.find(function (b) {
      if ((b.bookingId || '').toLowerCase() !== idNorm) return false;
      if (!contactNorm) return true;
      const emailMatch = (b.guestEmail || '').toLowerCase() === contactNorm;
      const mobileDigits = (b.guestMobile || '').replace(/\D/g, '');
      const queryDigits = contactNorm.replace(/\D/g, '');
      const mobileMatch = queryDigits.length >= 6 && mobileDigits.indexOf(queryDigits) !== -1;
      return emailMatch || mobileMatch;
    });
  }

  function getBookingById(bookingId) {
    const idNorm = (bookingId || '').trim().toLowerCase();
    return getBookings().find(function (b) {
      return (b.bookingId || '').toLowerCase() === idNorm;
    });
  }

  function updateBookingStatus(bookingId, newStatus) {
    const bookings = getBookings();
    const target = bookings.find(function (b) {
      return b.bookingId === bookingId;
    });
    if (!target) return null;
    target.status = newStatus;
    saveBookings(bookings);
    return target;
  }

  function reallocateBookingRoom(bookingId, newRoomNumbers) {
    const bookings = getBookings();
    const target = bookings.find(function (b) {
      return b.bookingId === bookingId;
    });
    if (!target) return { ok: false, error: 'Booking not found.' };

    const startMs = parseDateTimeMs(target.checkIn);
    const endMs = parseDateTimeMs(target.checkOut);
    const rooms = getRooms();

    for (let i = 0; i < newRoomNumbers.length; i += 1) {
      const rNo = newRoomNumbers[i];
      const roomObj = rooms.find(function (r) {
        return r.roomNo === rNo;
      });
      if (!roomObj || roomObj.status === 'Maintenance') {
        return { ok: false, error: 'Room ' + rNo + ' is unavailable or under maintenance.' };
      }

      const conflict = bookings.find(function (b) {
        if (b.bookingId === bookingId || !isActiveBooking(b)) return false;
        if (!Array.isArray(b.roomNumbers) || b.roomNumbers.indexOf(rNo) === -1) return false;
        return intervalsOverlap(startMs, endMs, parseDateTimeMs(b.checkIn), parseDateTimeMs(b.checkOut));
      });

      if (conflict) {
        return {
          ok: false,
          error: 'Room ' + rNo + ' is already allocated to ' + conflict.bookingId + ' during those hours.'
        };
      }
    }

    target.roomNumbers = newRoomNumbers;
    target.roomCount = newRoomNumbers.length;
    saveBookings(bookings);
    return { ok: true, booking: target };
  }

  function upsertRoom(roomData) {
    const rooms = getRooms();
    const existingIdx = rooms.findIndex(function (r) {
      return r.roomNo === roomData.roomNo;
    });
    if (existingIdx !== -1) {
      rooms[existingIdx] = Object.assign({}, rooms[existingIdx], roomData);
    } else {
      rooms.push(roomData);
    }
    saveRooms(rooms);
    return rooms;
  }

  function toggleRoomMaintenance(roomNo) {
    const rooms = getRooms();
    const r = rooms.find(function (item) {
      return item.roomNo === roomNo;
    });
    if (!r) return null;
    r.status = r.status === 'Maintenance' ? 'Available' : 'Maintenance';
    saveRooms(rooms);
    return r;
  }

  function simulateAllRoomsBooked(checkInStr, checkOutStr) {
    const today = new Date();
    const checkIn = checkInStr || formatDateLocal(today) + 'T13:00';
    const checkOut = checkOutStr || formatDateLocal(addDays(today, 1)) + 'T11:00';

    const avail = checkAvailability({
      category: 'all',
      checkIn: checkIn,
      checkOut: checkOut,
      roomCount: 1
    });

    const freeRooms = avail.roomStates.filter(function (s) {
      return s.isAvailable;
    });

    freeRooms.forEach(function (s, idx) {
      createBooking({
        guestName: 'Group Conference Guest #' + (idx + 1),
        guestEmail: 'group' + (idx + 1) + '@example.com',
        guestMobile: '+91 98000 100' + pad2(idx + 1),
        guestNotes: 'Simulated full-hotel occupancy test',
        category: s.room.category,
        roomCount: 1,
        preferredRooms: [s.room.roomNo],
        guests: 2,
        extraBeds: 0,
        checkIn: checkIn,
        checkOut: checkOut,
        paymentStatus: 'Paid (Corporate)'
      });
    });

    return freeRooms.length;
  }

  function updateCategoryPricing(categoryKey, ratePerNight, extraBedRate) {
    const cat = CATEGORIES[categoryKey];
    if (!cat) return null;
    const nextRate = Number(ratePerNight);
    if (Number.isNaN(nextRate) || nextRate <= 0) return null;
    cat.ratePerNight = Math.round(nextRate);

    if (extraBedRate !== undefined && extraBedRate !== null && extraBedRate !== '') {
      const nextBedRate = Number(extraBedRate);
      if (!Number.isNaN(nextBedRate) && nextBedRate >= 0) {
        cat.extraBedRate = Math.round(nextBedRate);
      }
    }

    const toStore = {};
    Object.keys(CATEGORIES).forEach(function (k) {
      toStore[k] = {
        ratePerNight: CATEGORIES[k].ratePerNight,
        extraBedRate: CATEGORIES[k].extraBedRate
      };
    });
    saveJson(STORAGE_KEY_CATEGORIES, toStore);
    return cat;
  }

  function resetDemoData() {
    saveJson(STORAGE_KEY_ROOMS, DEFAULT_ROOMS);
    saveJson(STORAGE_KEY_BOOKINGS, buildSeedBookings());
    saveJson(STORAGE_KEY_COUNTER, 1004);
    localStorage.removeItem(STORAGE_KEY_PENDING);
    localStorage.removeItem(STORAGE_KEY_CATEGORIES);
    Object.keys(DEFAULT_CATEGORIES).forEach(function (k) {
      Object.assign(CATEGORIES[k], DEFAULT_CATEGORIES[k]);
    });
  }

  function setPendingCheckout(draft) {
    saveJson(STORAGE_KEY_PENDING, draft);
  }

  function getPendingCheckout() {
    return loadJson(STORAGE_KEY_PENDING, null);
  }

  function clearPendingCheckout() {
    localStorage.removeItem(STORAGE_KEY_PENDING);
  }

  window.UUHotelStore = {
    CATEGORIES: CATEGORIES,
    formatDateLocal: formatDateLocal,
    addDays: addDays,
    combineDateTime: combineDateTime,
    formatReadableDateTime: formatReadableDateTime,
    formatINR: formatINR,
    computeNights: computeNights,
    calculatePricing: calculatePricing,
    updateCategoryPricing: updateCategoryPricing,
    getRooms: getRooms,
    getBookings: getBookings,
    checkAvailability: checkAvailability,
    createBooking: createBooking,
    findBooking: findBooking,
    getBookingById: getBookingById,
    updateBookingStatus: updateBookingStatus,
    reallocateBookingRoom: reallocateBookingRoom,
    upsertRoom: upsertRoom,
    toggleRoomMaintenance: toggleRoomMaintenance,
    simulateAllRoomsBooked: simulateAllRoomsBooked,
    resetDemoData: resetDemoData,
    setPendingCheckout: setPendingCheckout,
    getPendingCheckout: getPendingCheckout,
    clearPendingCheckout: clearPendingCheckout
  };
})();
