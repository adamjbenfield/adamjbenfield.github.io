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

  const modal = document.getElementById("image-lightbox");
  if (!modal || !modal.showModal) return;

  const links = [...document.querySelectorAll(".case-media a")].filter(a => a.querySelector("img"));
  const frame = modal.querySelector(".viewer-frame");
  const photo = frame.querySelector("img");
  const count = modal.querySelector(".viewer-count");
  const caption = modal.querySelector(".viewer-caption");
  const reset = modal.querySelector(".viewer-reset");
  const pointers = new Map();
  let current = 0, scale = 1, x = 0, y = 0, gesture;

  // Keep the edges of a magnified image within reach.
  function paint() {
    const clamp = (v, limit) => Math.max(-limit, Math.min(limit, v));
    x = clamp(x, Math.max(0, (photo.offsetWidth * scale - frame.clientWidth) / 2));
    y = clamp(y, Math.max(0, (photo.offsetHeight * scale - frame.clientHeight) / 2));
    photo.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
    reset.textContent = Math.round(scale * 100) + "%";
    frame.classList.toggle("zoomed", scale > 1);
  }

  function zoom(value) {
    const next = Math.max(1, Math.min(6, value));
    x *= next / scale;
    y *= next / scale;
    scale = next;
    paint();
  }

  function show(index) {
    current = (index + links.length) % links.length;
    const link = links[current];
    photo.src = link.href;
    photo.alt = link.querySelector("img").alt;
    const text = link.closest("figure")?.querySelector("figcaption")?.innerText;
    caption.textContent = text?.replace(/\s+/g, " ").trim() || photo.alt;
    count.textContent = (current + 1) + " / " + links.length;
    pointers.clear();
    x = y = 0;
    zoom(1);
  }

  links.forEach((link, i) => link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    show(i);
    modal.showModal();
  }));

  modal.querySelector(".viewer-prev").onclick = () => show(current - 1);
  modal.querySelector(".viewer-next").onclick = () => show(current + 1);
  modal.querySelector(".viewer-close").onclick = () => modal.close();
  modal.querySelector(".viewer-in").onclick = () => zoom(scale * 1.5);
  modal.querySelector(".viewer-out").onclick = () => zoom(scale / 1.5);
  reset.onclick = () => zoom(1);
  modal.addEventListener("click", e => {
    if (e.target === modal) modal.close();
  });
  modal.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    switch (e.key) {
      case "ArrowLeft": show(current - 1); break;
      case "ArrowRight": show(current + 1); break;
      case "+": case "=": zoom(scale * 1.5); break;
      case "-": zoom(scale / 1.5); break;
      case "0": zoom(1); break;
      default: return;
    }
    e.preventDefault();
  });
  window.addEventListener("resize", () => { if (modal.open) paint(); });
  frame.ondblclick = () => zoom(scale > 1 ? 1 : 2);

  // Measure the pinch centre relative to the centre of the image frame.
  function position() {
    const [a, b = a] = pointers.values();
    const rect = frame.getBoundingClientRect();
    return {
      cx: (a.clientX + b.clientX - rect.left - rect.right) / 2,
      cy: (a.clientY + b.clientY - rect.top - rect.bottom) / 2,
      distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
    };
  }
  frame.onpointerdown = e => {
    if (e.button !== 0 || pointers.size >= 2) return;
    frame.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
    gesture = { ...position(), x, y, scale, swipe: pointers.size === 1 && scale === 1 };
  };
  frame.onpointermove = e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, e);
    const point = position();
    const g = gesture;
    if (pointers.size === 2) {
      scale = Math.max(1, Math.min(6, g.scale * point.distance / g.distance));
    }
    x = point.cx + (g.x - g.cx) * scale / g.scale;
    y = point.cy + (g.y - g.cy) * scale / g.scale;
    paint();
  };
  frame.onpointerup = frame.onpointercancel = frame.onlostpointercapture = e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, e);
    const point = position();
    pointers.delete(e.pointerId);
    if (pointers.size) {
      gesture = { ...position(), x, y, scale, swipe: false };
    } else if (gesture.swipe && e.type === "pointerup") {
      const dx = point.cx - gesture.cx;
      if (Math.abs(dx) > Math.max(45, Math.abs(point.cy - gesture.cy) * 1.5)) {
        show(current + (dx < 0 ? 1 : -1));
      }
    }
  };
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
