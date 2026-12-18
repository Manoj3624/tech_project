/* ==========================================================================
   UDUPI UPHARA — GALLERY FILTERING & LIGHTBOX (FRONTEND ONLY)
   ========================================================================== */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const filterButtons = document.querySelectorAll('[data-gallery-filter]');
    const galleryItems = document.querySelectorAll('[data-gallery-category]');

    if (filterButtons.length && galleryItems.length) {
      filterButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          const selected = btn.getAttribute('data-gallery-filter');

          filterButtons.forEach(function (b) {
            b.classList.remove('active');
            b.setAttribute('aria-pressed', 'false');
          });
          btn.classList.add('active');
          btn.setAttribute('aria-pressed', 'true');

          galleryItems.forEach(function (card) {
            const categories = (card.getAttribute('data-gallery-category') || '').split(' ');
            if (selected === 'all' || categories.includes(selected)) {
              card.classList.remove('d-none');
            } else {
              card.classList.add('d-none');
            }
          });
        });
      });
    }

    // Lightbox Modal Preview
    const lightboxModal = document.getElementById('uuGalleryLightbox');
    if (lightboxModal) {
      const lightboxImg = lightboxModal.querySelector('#uuLightboxImg');
      const lightboxTitle = lightboxModal.querySelector('#uuLightboxTitle');
      const lightboxCategory = lightboxModal.querySelector('#uuLightboxCategory');

      document.querySelectorAll('[data-gallery-trigger]').forEach(function (trigger) {
        trigger.addEventListener('click', function () {
          const src = trigger.getAttribute('data-img-src');
          const title = trigger.getAttribute('data-img-title');
          const cat = trigger.getAttribute('data-img-category');

          if (lightboxImg && src) {
            lightboxImg.src = src;
            lightboxImg.alt = title || 'Udupi Upahara Gallery View';
          }
          if (lightboxTitle) lightboxTitle.textContent = title || 'Udupi Upahara';
          if (lightboxCategory) lightboxCategory.textContent = cat || 'Hotel Gallery';
        });
      });
    }
  });
})();
