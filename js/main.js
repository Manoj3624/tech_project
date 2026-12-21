/* ==========================================================================
   UDUPI UPHARA — CORE UI INTERACTIONS (FRONTEND ONLY)
   ========================================================================== */

(function () {
  'use strict';

  // Shared Room Catalogue Metadata for Quick View Modal & Details
  window.UU_ROOMS = {
    standard: {
      key: 'standard',
      title: 'Standard Room',
      subtitle: 'Courtyard Wing · Tranquil Garden Access',
      capacity: 'Up to 2 Guests',
      bed: '1 Queen Bed',
      size: '320 sq. ft.',
      pricePlaceholder: '₹ 3,200 / night',
      sampleEstimate: '₹ 3,200 / night',
      image: 'src/assets/images/room_standard_serene_1797058623481.jpg',
      gallery: [
        'src/assets/images/room_standard_serene_1797058623481.jpg',
        'src/assets/images/about_hotel_courtyard_1797058621562.jpg',
        'src/assets/images/dining_udupi_restaurant_1797058622453.jpg'
      ],
      description:
        'A serene, thoughtfully proportioned sanctuary crafted with natural lime-wash walls, handcrafted teakwood joinery, and soft cotton linens for restful stays.',
      highlights: [
        'Calm courtyard light through sheer linen drapery',
        'Dedicated reading chair and teak writing desk',
        'Rain shower bath with botanical amenities',
        'Complimentary high-speed Wi-Fi and tea service'
      ],
      amenities: [
        { icon: 'bi-wifi', label: 'Free High-Speed Wi-Fi' },
        { icon: 'bi-snow', label: 'Climate Control AC' },
        { icon: 'bi-tv', label: 'Smart Flatscreen TV' },
        { icon: 'bi-cup-hot', label: 'Tea & Coffee Maker' },
        { icon: 'bi-shield-check', label: 'In-Room Safe' },
        { icon: 'bi-droplet', label: '24/7 Hot & Cold Water' }
      ]
    },
    deluxe: {
      key: 'deluxe',
      title: 'Deluxe Room',
      subtitle: 'Palm Grove Wing · Private Balcony',
      capacity: 'Up to 3 Guests',
      bed: '1 King Bed',
      size: '440 sq. ft.',
      pricePlaceholder: '₹ 4,800 / night',
      sampleEstimate: '₹ 4,800 / night',
      image: 'src/assets/images/room_deluxe_garden_1797058623869.jpg',
      gallery: [
        'src/assets/images/room_deluxe_garden_1797058623869.jpg',
        'src/assets/images/hero_udupi_resort_1797058621451.jpg',
        'src/assets/images/about_hotel_courtyard_1797058621562.jpg'
      ],
      description:
        'Opening onto a private verandah overlooking coconut palms, the Deluxe Room pairs coastal breezes with generous indoor seating and artisanal wood detailing.',
      highlights: [
        'Private timber-railed balcony with garden view',
        'Lounge daybed suitable for a third guest',
        'Spacious stone-tiled bath with brass fixtures',
        'Daily evening turndown and housekeeping'
      ],
      amenities: [
        { icon: 'bi-wifi', label: 'Free High-Speed Wi-Fi' },
        { icon: 'bi-tree', label: 'Private Garden Balcony' },
        { icon: 'bi-snow', label: 'Climate Control AC' },
        { icon: 'bi-tv', label: 'Smart Flatscreen TV' },
        { icon: 'bi-bell', label: '24/7 Room Service' },
        { icon: 'bi-car-front', label: 'Complimentary Parking' }
      ]
    },
    suite: {
      key: 'suite',
      title: 'Suite Room',
      subtitle: 'Heritage Pavilion · Separate Living Salon',
      capacity: 'Up to 4 Guests',
      bed: '1 King Bed + Lounge Sofa',
      size: '680 sq. ft.',
      pricePlaceholder: '₹ 7,500 / night',
      sampleEstimate: '₹ 7,500 / night',
      image: 'src/assets/images/room_heritage_suite_1797058622898.jpg',
      gallery: [
        'src/assets/images/room_heritage_suite_1797058622898.jpg',
        'src/assets/images/hero_udupi_resort_1797058621451.jpg',
        'src/assets/images/dining_udupi_restaurant_1797058622453.jpg'
      ],
      description:
        'Our signature residence featuring an arched courtyard view, separate living salon with travertine coffee table, and bespoke coastal Indian hospitality touches.',
      highlights: [
        'Dedicated living room for private gatherings',
        'Arched heritage windows overlooking the courtyard',
        'Priority check-in and personalized concierge desk',
        'Complimentary Udupi breakfast dining experience'
      ],
      amenities: [
        { icon: 'bi-wifi', label: 'Dedicated Fibre Wi-Fi' },
        { icon: 'bi-door-open', label: 'Separate Living Lounge' },
        { icon: 'bi-cup-straw', label: 'Complimentary Breakfast' },
        { icon: 'bi-snow', label: 'Dual-Zone Climate AC' },
        { icon: 'bi-bell', label: 'Priority Room Service' },
        { icon: 'bi-car-front', label: 'Valet Parking Included' }
      ]
    }
  };

  // Global Toast Notification Utility (Frontend Demo Feedback)
  window.uuShowToast = function (title, message) {
    let container = document.getElementById('uuToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'uuToastContainer';
      container.className = 'uu-toast-container';
      document.body.appendChild(container);
    }

    const toastEl = document.createElement('div');
    toastEl.className = 'toast uu-toast align-items-center mb-2';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    toastEl.innerHTML =
      '<div class="d-flex align-items-start p-3 gap-3">' +
      '<i class="bi bi-info-circle text-warning fs-5 mt-1"></i>' +
      '<div class="flex-grow-1">' +
      '<div class="fw-semibold small">' + escapeHtml(title) + '</div>' +
      '<div class="small opacity-75">' + escapeHtml(message) + '</div>' +
      '</div>' +
      '<button type="button" class="btn-close btn-close-white ms-2" data-bs-dismiss="toast" aria-label="Close"></button>' +
      '</div>';

    container.appendChild(toastEl);

    if (window.bootstrap && window.bootstrap.Toast) {
      const bsToast = new window.bootstrap.Toast(toastEl, { delay: 4200 });
      bsToast.show();
      toastEl.addEventListener('hidden.bs.toast', function () {
        toastEl.remove();
      });
    } else {
      setTimeout(function () {
        toastEl.remove();
      }, 4200);
    }
  };

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = String(text || '');
    return div.innerHTML;
  }

  // Sticky Transparent-to-Solid Navbar
  function initStickyNavbar() {
    const navbar = document.querySelector('.uu-navbar-transparent');
    if (!navbar) return;

    function updateNavState() {
      if (window.scrollY > 48) {
        navbar.classList.add('is-scrolled');
      } else {
        navbar.classList.remove('is-scrolled');
      }
    }

    updateNavState();
    window.addEventListener('scroll', updateNavState, { passive: true });
  }

  // Room Quick-View Modal Handler
  function initRoomModal() {
    const modalEl = document.getElementById('uuRoomDetailModal');
    if (!modalEl) return;

    const triggers = document.querySelectorAll('[data-uu-room-modal]');
    triggers.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const roomKey = btn.getAttribute('data-uu-room-modal') || 'standard';
        const room = window.UU_ROOMS[roomKey] || window.UU_ROOMS.standard;

        const img = modalEl.querySelector('#uuModalRoomImg');
        const title = modalEl.querySelector('#uuModalRoomTitle');
        const subtitle = modalEl.querySelector('#uuModalRoomSubtitle');
        const meta = modalEl.querySelector('#uuModalRoomMeta');
        const desc = modalEl.querySelector('#uuModalRoomDesc');
        const amenitiesWrap = modalEl.querySelector('#uuModalRoomAmenities');
        const bookLink = modalEl.querySelector('#uuModalBookBtn');
        const detailsLink = modalEl.querySelector('#uuModalDetailsBtn');

        if (img) {
          img.src = room.image;
          img.alt = room.title + ' at Udupi Upahara';
        }
        if (title) title.textContent = room.title;
        if (subtitle) subtitle.textContent = room.subtitle;
        if (meta) meta.textContent = room.capacity + ' · ' + room.bed + ' · ' + room.size;
        if (desc) desc.textContent = room.description;
        if (bookLink) bookLink.href = 'booking.html?room=' + encodeURIComponent(room.key);
        if (detailsLink) detailsLink.href = 'room-details.html?room=' + encodeURIComponent(room.key);

        if (amenitiesWrap) {
          amenitiesWrap.innerHTML = room.amenities
            .map(function (item) {
              return (
                '<div class="col-6">' +
                '<div class="d-flex align-items-center gap-2 small text-muted">' +
                '<i class="bi ' + item.icon + ' text-success"></i>' +
                '<span>' + escapeHtml(item.label) + '</span>' +
                '</div></div>'
              );
            })
            .join('');
        }
      });
    });
  }

  // Room Category Filter on rooms.html
  function initRoomsFilter() {
    const filterButtons = document.querySelectorAll('[data-room-filter]');
    const roomItems = document.querySelectorAll('[data-room-category]');
    if (!filterButtons.length || !roomItems.length) return;

    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const filter = btn.getAttribute('data-room-filter');
        filterButtons.forEach(function (b) {
          b.classList.remove('active');
        });
        btn.classList.add('active');

        roomItems.forEach(function (item) {
          const cat = item.getAttribute('data-room-category');
          if (filter === 'all' || cat === filter) {
            item.classList.remove('d-none');
          } else {
            item.classList.add('d-none');
          }
        });
      });
    });
  }

  // Default Date Picker Min Values (visual convenience)
  function initDateDefaults() {
    const today = new Date();
    const tomorrow = new Date(today.getTime() + 86400000);
    const fmt = function (d) {
      return d.toISOString().split('T')[0];
    };

    const checkInInputs = document.querySelectorAll('input[data-uu-checkin]');
    const checkOutInputs = document.querySelectorAll('input[data-uu-checkout]');

    checkInInputs.forEach(function (el) {
      el.min = fmt(today);
      if (!el.value) el.value = fmt(today);
    });

    checkOutInputs.forEach(function (el) {
      el.min = fmt(tomorrow);
      if (!el.value) el.value = fmt(tomorrow);
    });
  }

  // Generic Demo Action Buttons
  function initDemoButtons() {
    document.querySelectorAll('[data-uu-demo-action]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        const msg = el.getAttribute('data-uu-demo-action');
        if (el.tagName === 'A' && el.getAttribute('href') === '#') {
          e.preventDefault();
        }
        window.uuShowToast('UI Prototype Preview', msg || 'This interaction is a Phase 1 frontend UI preview.');
      });
    });
  }

  // Smooth Collapse of Mobile Navbar on Anchor Click
  function initMobileNavAutoClose() {
    const navCollapse = document.getElementById('uuNavbarNav');
    if (!navCollapse || !window.bootstrap) return;

    navCollapse.querySelectorAll('a.nav-link').forEach(function (link) {
      link.addEventListener('click', function () {
        if (navCollapse.classList.contains('show')) {
          const collapse = window.bootstrap.Collapse.getOrCreateInstance(navCollapse);
          collapse.hide();
        }
      });
    });
  }

  // Live Hotel Location Distance Helper
  function initHotelLocationDistance() {
    const btn = document.getElementById('uuCheckDistanceBtn');
    const box = document.getElementById('uuLiveDistanceBox');
    const text = document.getElementById('uuLiveDistanceText');
    const dirLink = document.getElementById('uuDirectionsLink');
    if (!btn || !box || !text) return;

    const HOTEL_LAT = 14.9742;
    const HOTEL_LNG = 75.3361;
    const HOTEL_DESTINATION =
      'Hotel Udupi Upahar, Bus Stand, Shivaganga Building, Lakshmeswar Road, opposite of ISSRTC, Savanur, Karnataka 581118';

    function toRad(deg) {
      return (deg * Math.PI) / 180;
    }

    function haversineKm(lat1, lon1, lat2, lon2) {
      const R = 6371;
      const dLat = toRad(lat2 - lat1);
      const dLon = toRad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    btn.addEventListener('click', function () {
      if (!navigator.geolocation) {
        window.uuShowToast('Location Unavailable', 'Your browser does not support geolocation.');
        return;
      }

      btn.disabled = true;
      btn.innerHTML = '<i class="bi bi-hourglass-split"></i><span>Detecting Your Location...</span>';

      navigator.geolocation.getCurrentPosition(
        function (pos) {
          const userLat = pos.coords.latitude;
          const userLng = pos.coords.longitude;
          const km = haversineKm(userLat, userLng, HOTEL_LAT, HOTEL_LNG);
          const estHours = Math.max(1, Math.round((km / 45) * 60));
          const etaLabel = estHours >= 60
            ? Math.floor(estHours / 60) + ' hr ' + (estHours % 60) + ' min'
            : estHours + ' min';

          box.classList.remove('d-none');
          text.textContent =
            'Approx. ' + km.toFixed(1) + ' km away from your current location (~' + etaLabel + ' by road).';

          if (dirLink) {
            dirLink.href =
              'https://www.google.com/maps/dir/?api=1&origin=' +
              encodeURIComponent(userLat.toFixed(5) + ',' + userLng.toFixed(5)) +
              '&destination=' +
              encodeURIComponent(HOTEL_DESTINATION);
          }

          btn.disabled = false;
          btn.innerHTML = '<i class="bi bi-check2-circle"></i><span>Location Updated</span>';
        },
        function () {
          btn.disabled = false;
          btn.innerHTML = '<i class="bi bi-geo"></i><span>Check Distance From Me</span>';
          window.uuShowToast('Permission Needed', 'Please allow location access or use "Open in Google Maps".');
        },
        { enableHighAccuracy: false, timeout: 8000 }
      );
    });
  }

  function syncRoomCatalogPrices() {
    const store = window.UUHotelStore;
    if (!store || !store.CATEGORIES) return;

    Object.keys(store.CATEGORIES).forEach(function (key) {
      const cat = store.CATEGORIES[key];
      const formatted = store.formatINR(cat.ratePerNight);
      if (window.UU_ROOMS && window.UU_ROOMS[key]) {
        window.UU_ROOMS[key].pricePlaceholder = formatted + ' / night';
        window.UU_ROOMS[key].sampleEstimate = formatted + ' / night';
      }
      document.querySelectorAll('[data-uu-price="' + key + '"]').forEach(function (el) {
        el.textContent = formatted;
      });
      document.querySelectorAll('[data-uu-extra-bed-price="' + key + '"]').forEach(function (el) {
        el.textContent =
          store.formatINR(cat.extraBedRate) + ' / night (Max ' + cat.maxExtraBedsPerRoom + ')';
      });
    });
  }

  window.uuSyncRoomPrices = syncRoomCatalogPrices;

  document.addEventListener('DOMContentLoaded', function () {
    syncRoomCatalogPrices();
    initStickyNavbar();
    initRoomModal();
    initRoomsFilter();
    initDateDefaults();
    initDemoButtons();
    initMobileNavAutoClose();
    initHotelLocationDistance();
  });
})();
