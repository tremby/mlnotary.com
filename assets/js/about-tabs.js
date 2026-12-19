"use strict";

// Profile switcher: enhances [data-tabs] into an ARIA tabs widget.
// Without this script every profile is shown, stacked.

// Where supported, unselected panels stay searchable with find-in-page;
// a match selects that person.
const hiddenValue = "onbeforematch" in document.body ? "until-found" : true;

for (const root of document.querySelectorAll("[data-tabs]")) {
  const tablist = root.querySelector("[data-tablist]");
  const tabs = [...root.querySelectorAll("[data-tab]")];
  const panels = tabs.map((tab) =>
    document.getElementById(tab.getAttribute("aria-controls")),
  );

  for (const [i, panel] of panels.entries()) {
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tabs[i].id);
  }

  function select(index, { focus = false, updateHash = false } = {}) {
    for (const [i, tab] of tabs.entries()) {
      const selected = i === index;
      tab.setAttribute("aria-selected", selected ? "true" : "false");
      tab.tabIndex = selected ? 0 : -1;
      panels[i].hidden = selected ? false : hiddenValue;
      // "until-found" panels are still rendered, so they would be tab stops
      panels[i].tabIndex = selected ? 0 : -1;
    }
    if (focus) tabs[index].focus();
    if (updateHash) history.replaceState(null, "", `#${panels[index].id}`);
  }

  for (const [i, panel] of panels.entries()) {
    panel.addEventListener("beforematch", () => select(i));
  }

  // Portraits are lazy-loaded; start fetching a person's as soon as their
  // tab is hovered or focused, so it is likely ready by the time of the click
  function preload(i) {
    const img = panels[i].querySelector(".portrait img");
    if (img) img.loading = "eager";
  }

  for (const [i, tab] of tabs.entries()) {
    for (const type of ["pointerenter", "focus"]) {
      tab.addEventListener(type, () => preload(i), { once: true });
    }
    tab.addEventListener("click", () => select(i, { updateHash: true }));
    tab.addEventListener("keydown", (event) => {
      const last = tabs.length - 1;
      const next = {
        ArrowRight: i === last ? 0 : i + 1,
        ArrowLeft: i === 0 ? last : i - 1,
        Home: 0,
        End: last,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next, { focus: true, updateHash: true });
    });
  }

  function selectFromHash() {
    const index = panels.findIndex((panel) => `#${panel.id}` === location.hash);
    if (index !== -1) select(index);
    return index !== -1;
  }

  if (!selectFromHash()) select(0);
  window.addEventListener("hashchange", selectFromHash);

  tablist.hidden = false;
  root.classList.add("is-enhanced");
}
