"use strict";

// Custom Google Analytics events. Loaded only when a gtag ID is configured.
// No personal data is sent: only which link or control was used, and where.

function track(name, params) {
  if (typeof gtag !== "function") return;
  gtag("event", name, { transport_type: "beacon", ...params });
}

// Where on the page a link sits, from the nearest recognizable landmark.
// An explicit data-track-location attribute wins.
const locations = [
  ["#tel-popover", "popover"],
  [".slidemenu", "menu"],
  [".header", "header"],
  [".footer", "footer"],
  [".home-hero", "hero"],
  [".cards-section", "service-cards"],
  [".call-cta", "call-cta"],
  [".map", "map"],
  [".ptt-calculator", "calculator"],
];

function locationOf(link) {
  const explicit = link.closest("[data-track-location]");
  if (explicit) return explicit.dataset.trackLocation;
  for (const [selector, name] of locations) {
    if (link.closest(selector)) return name;
  }
  return "content";
}

// What a link is for. An explicit data-track-method attribute wins, which is
// how a future online intake link should be marked up (for example
// data-track-method="intake").
function methodOf(link) {
  const explicit = link.closest("[data-track-method]");
  if (explicit) return explicit.dataset.trackMethod;
  const href = link.getAttribute("href") ?? "";
  if (href.startsWith("tel:")) return "phone";
  if (href.startsWith("mailto:")) return "email";
  if (href.startsWith("https://www.google.com/maps/dir/")) return "directions";
  return null;
}

function onLinkActivated(event) {
  const link = event.target.closest?.("a[href]");
  if (!link) return;

  const method = methodOf(link);
  if (method) {
    track("contact_click", { method, link_location: locationOf(link) });
  }

  const card = link.closest(".cards-section .card");
  if (card) {
    // The service is the last segment of the path,
    // for example "real-estate-purchase-and-sale".
    const service = new URL(link.href, location.href).pathname
      .split("/")
      .filter(Boolean)
      .pop();
    track("service_card_click", { service });
  }
}

document.addEventListener("click", onLinkActivated);
document.addEventListener("auxclick", (event) => {
  if (event.button === 1) onLinkActivated(event);
});

// Calculator: once per page view, on first input. The amounts are not sent.
const calculator = document.querySelector("#ptt-calculator");
calculator?.addEventListener("input", () => track("calculator_used"), {
  once: true,
});

// About page: which profile a visitor selects, whether by click, keyboard,
// a link, or find-in-page. The initial selection is made before the page has
// finished loading and is ignored.
const switcher = document.querySelector("[data-tabs]");
if (switcher) {
  let ready = false;
  document.addEventListener("DOMContentLoaded", () => (ready = true));
  new MutationObserver((records) => {
    if (!ready) return;
    for (const record of records) {
      const tab = record.target;
      if (
        record.oldValue !== "true" &&
        tab.getAttribute("aria-selected") === "true"
      ) {
        track("about_profile_view", {
          person: tab.getAttribute("aria-controls"),
        });
      }
    }
  }).observe(switcher, {
    attributes: true,
    attributeFilter: ["aria-selected"],
    attributeOldValue: true,
    subtree: true,
  });
}
