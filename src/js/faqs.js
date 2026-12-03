const closes = new WeakMap();
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const canSize = CSS.supports("interpolate-size", "allow-keywords");

const panelOf = (item) => item.querySelector(":scope > div");

const settle = (item) => {
  const record = closes.get(item);
  if (!record) return;
  closes.delete(item);
  record.panel.removeEventListener("transitionend", record.finish);
  if (!item.classList.contains("open")) {
    item.open = false;
    record.panel.style.height = "";
  }
};

const closeItem = (item) => {
  if (!item.classList.contains("open") && !item.open) return;
  settle(item);
  const panel = panelOf(item);
  if (!panel || reduce.matches) {
    item.classList.remove("open");
    item.open = false;
    if (panel) panel.style.height = "";
    return;
  }
  if (!canSize) {
    panel.style.height = `${panel.scrollHeight}px`;
    panel.getBoundingClientRect();
    panel.style.height = "0px";
  }
  item.classList.remove("open");
  const finish = (event) => {
    if (event && (event.target !== panel || event.propertyName !== "height")) return;
    settle(item);
  };
  closes.set(item, { panel, finish });
  panel.addEventListener("transitionend", finish);
  window.setTimeout(finish, 550);
};

const openItem = (item) => {
  settle(item);
  item.open = true;
  const panel = panelOf(item);
  if (panel && !canSize) panel.style.height = "0px";
  if (panel) panel.getBoundingClientRect();
  item.classList.add("open");
  if (panel && !canSize && !reduce.matches) {
    panel.style.height = `${panel.scrollHeight}px`;
    const done = (event) => {
      if (event.target !== panel || event.propertyName !== "height") return;
      panel.removeEventListener("transitionend", done);
      if (item.classList.contains("open")) panel.style.height = "auto";
    };
    panel.addEventListener("transitionend", done);
  }
};

for (const list of document.querySelectorAll(".faqs")) {
  const items = [...list.querySelectorAll(":scope > details")];
  for (const item of items) {
    const summary = item.querySelector("summary");
    if (!summary) continue;
    summary.addEventListener("click", (event) => {
      event.preventDefault();
      const opening = !item.classList.contains("open");
      for (const other of items) {
        if (other !== item) closeItem(other);
      }
      if (opening) openItem(item);
      else closeItem(item);
    });
  }
}
