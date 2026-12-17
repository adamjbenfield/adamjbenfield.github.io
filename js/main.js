/**
 * main.js
 * =======
 * Main JavaScript file for adambenfield.com.
 *
 * JavaScript controls the BEHAVIOUR and INTERACTIVITY of the website.
 *
 * It may later be used for things such as:
 * - navigation menus
 * - animations
 * - interactive project galleries
 * - filtering projects
 * - scroll effects
 * - buttons and other user interactions
 *
 * This file is loaded by index.html using:
 * <script src="js/main.js"></script>
 */

/* =========================
   PROJECT IMAGE LIGHTBOX
   ========================= */

/**
 * Opens project images in an enlarged modal overlay.
 *
 * Functionality:
 * - Detects clicks on linked project images.
 * - Displays the selected image in a modal dialog.
 * - Closes using the X button, Escape key, or backdrop.
 * - Prevents navigation to a separate browser tab.
 *
 * Uses the same lightbox for multiple project images.
 */

document.addEventListener("DOMContentLoaded", () => {
  // Keep the first year visible and extend the range each January.
  const years = document.getElementById("copyright-years");
  if (years) {
    const firstYear = Number(years.textContent);
    const currentYear = new Date().getFullYear();
    if (currentYear > firstYear) {
      years.textContent = firstYear + "–" + currentYear;
    }
  }

  // Find the lightbox elements in the HTML.
  const lightbox = document.getElementById("image-lightbox");

  // Stop if this page does not contain a lightbox.
  if (!lightbox) {
    return;
  }

  const lightboxImage = document.getElementById("lightbox-image");
  const closeButton = lightbox.querySelector(".lightbox-close");

  // Find all linked images inside project media figures.
  const projectImages = document.querySelectorAll(".case-media a");

  // Add a click listener to each project image.
  projectImages.forEach((link) => {
    const image = link.querySelector("img");

    // Ignore links that do not contain an image.
    if (!image) {
      return;
    }

    link.addEventListener("click", (event) => {
      // Stop the browser opening the image in a new tab.
      event.preventDefault();

      // Load the selected image into the lightbox.
      lightboxImage.src = link.href;
      lightboxImage.alt = image.alt;

      // Open the modal overlay.
      lightbox.showModal();
    });
  });

  // Close the lightbox when the X button is clicked.
  closeButton.addEventListener("click", () => {
    lightbox.close();
  });

  // Close the lightbox when clicking outside the image.
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) {
      lightbox.close();
    }
  });

  // Escape key closing is handled automatically by <dialog>.
});


// Keep anchor targets clear of the navigation, including when text is enlarged.
document.addEventListener("DOMContentLoaded", () => {
  const header = document.querySelector(".site-header");
  const toc = document.querySelector(".case-toc");
  const menu = toc || document.querySelector(".nav-links");
  if (!header || !menu) return;
  const items = [...menu.querySelectorAll('a[href^="#"]')]
    .map(link => ({ link, section: document.getElementById(link.hash.slice(1)) }))
    .filter(item => item.section);
  const root = document.documentElement;
  let inset = 0;
  let active;
  function highlight() {
    const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
    const line = inset + Math.min(160, window.innerHeight * 0.25);
    let current;
    for (const item of items) {
      if (atEnd || item.section.getBoundingClientRect().top <= line) current = item.link;
    }
    if (current === active) return;
    active?.removeAttribute("aria-current");
    active = current;
    if (!active) return;
    active.setAttribute("aria-current", "location");
    if (toc && !toc.querySelector("a:focus-visible")) {
      const left = active.offsetLeft;
      if (left < toc.scrollLeft || left + active.offsetWidth > toc.scrollLeft + toc.clientWidth) {
        toc.scrollLeft = left - (toc.clientWidth - active.offsetWidth) / 2;
      }
    }
  }
  function measure() {
    const top = getComputedStyle(header).position === "sticky" ? header.offsetHeight : 0;
    const bar = toc?.offsetHeight || 0;
    root.style.setProperty("--header-height", top + "px");
    root.style.setProperty("--section-bar", bar + "px");
    inset = top + bar;
    highlight();
  }
  const observer = new ResizeObserver(measure);
  observer.observe(header);
  if (toc) observer.observe(toc);
  window.addEventListener("resize", measure);
  window.addEventListener("scroll", highlight, { passive: true });
  measure();
});
