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
