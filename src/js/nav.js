document.documentElement.classList.add("js");

const HOVER_OPEN_DELAY = 250;

const nav = document.querySelector(".nav-list");
if (nav) {
  const header = nav.closest("header");
  const menuButton = header?.querySelector(".nav-menu");
  const menuLabel = menuButton?.querySelector(".nav-menu-text");
  const wide = window.matchMedia("(min-width: 800px)");
  const closes = new WeakMap();
  let timer = 0;
  let hovered = null;

  const end = (item) => {
    item.classList.remove("is-open", "is-pinned", "is-closing");
    const button = item.querySelector(".nav-toggle");
    if (button) button.setAttribute("aria-expanded", "false");
    if (item.contains(document.activeElement)) document.activeElement.blur();
  };

  const away = (item) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      end(item);
      return;
    }
    const closeId = {};
    closes.set(item, closeId);
    item.classList.remove("is-open");
    item.classList.add("is-closing");
    const button = item.querySelector(".nav-toggle");
    if (button) button.setAttribute("aria-expanded", "false");
    window.setTimeout(() => {
      if (closes.get(item) === closeId && !item.classList.contains("is-open")) item.classList.remove("is-closing");
    }, 1450);
  };

  const withoutFade = (change) => {
    nav.classList.add("is-instant");
    change();
    nav.offsetWidth;
    nav.classList.remove("is-instant");
  };

  const open = (item, instant = false) => {
    const change = () => {
      nav.querySelectorAll(".nav-item.is-open, .nav-item.is-closing").forEach((openItem) => {
        if (openItem !== item) end(openItem);
      });
      item.classList.remove("is-closing");
      item.classList.add("is-open");
      const button = item.querySelector(".nav-toggle");
      if (button) button.setAttribute("aria-expanded", "true");
    };
    if (instant) withoutFade(change);
    else change();
  };

  const itemOf = (node) => {
    const item = node?.closest?.(".nav-item");
    return item && item.querySelector(".nav-panel") ? item : null;
  };

  const inside = (item, node) => !!node && (node === item || item.contains(node));

  const closeUnpinned = () => {
    nav.querySelectorAll(".nav-item.is-open").forEach((item) => {
      if (!item.classList.contains("is-pinned") && !item.contains(document.activeElement)) away(item);
    });
  };

  const setMenu = (open) => {
    if (!header || !menuButton) return;
    header.classList.toggle("is-menu-open", open);
    document.body.classList.toggle("is-menu-open", open);
    menuButton.setAttribute("aria-expanded", open ? "true" : "false");
    if (menuLabel) menuLabel.textContent = open ? "Close" : "Menu";
  };

  const closeMenu = (restoreFocus = false) => {
    if (!header?.classList.contains("is-menu-open")) return;
    nav.querySelectorAll(".nav-item.is-open, .nav-item.is-closing").forEach(end);
    setMenu(false);
    if (restoreFocus) menuButton?.focus();
  };

  menuButton?.addEventListener("click", () => {
    if (wide.matches) return;
    const open = !header.classList.contains("is-menu-open");
    setMenu(open);
    if (open) nav.querySelector("a")?.focus();
  });

  wide.addEventListener("change", () => {
    if (wide.matches) closeMenu(false);
  });

  nav.addEventListener("click", (event) => {
    const item = itemOf(event.target);
    if (!item || event.target.closest(".nav-panel")) return;
    const link = event.target.closest("a");
    if (wide.matches && link) {
      const first = item.querySelector(".nav-panel a");
      if (first && link.getAttribute("href") !== first.getAttribute("href")) {
        event.preventDefault();
        window.location.assign(first.href);
      }
      return;
    }
    event.preventDefault();
    clearTimeout(timer);
    if (!wide.matches && item.classList.contains("is-open")) {
      end(item);
      return;
    }
    item.classList.add("is-pinned");
    open(item);
  });

  nav.addEventListener("pointerover", (event) => {
    if (!wide.matches) return;
    const item = event.target.closest(".nav-item");
    if (!item) return;
    if (inside(item, event.relatedTarget)) {
      if (item.classList.contains("is-open") || item.classList.contains("is-closing")) {
        hovered = item;
        clearTimeout(timer);
        if (!item.classList.contains("is-open")) open(item);
      }
      return;
    }
    clearTimeout(timer);
    if (!item.querySelector(".nav-panel")) {
      hovered = null;
      withoutFade(() => {
        nav.querySelectorAll(".nav-item.is-open:not(.is-pinned), .nav-item.is-closing:not(.is-pinned)").forEach((openItem) => {
          if (!openItem.contains(document.activeElement)) end(openItem);
        });
      });
      return;
    }
    hovered = item;
    if (item.classList.contains("is-open")) return;
    const otherOpen = [...nav.querySelectorAll(".nav-item.is-open, .nav-item.is-closing")].some((openItem) => openItem !== item);
    if (otherOpen || item.classList.contains("is-closing")) open(item, otherOpen);
    else timer = window.setTimeout(() => open(item), HOVER_OPEN_DELAY);
  });

  nav.addEventListener("pointerout", (event) => {
    const item = itemOf(event.target);
    if (!item || inside(item, event.relatedTarget)) return;
    if (hovered === item) hovered = null;
    if (!item.classList.contains("is-open")) clearTimeout(timer);
  });

  if (header) {
    header.addEventListener("pointerout", (event) => {
      if (!wide.matches || header.contains(event.relatedTarget)) return;
      clearTimeout(timer);
      closeUnpinned();
    });
  }

  nav.addEventListener("transitionend", (event) => {
    if (event.propertyName !== "opacity" || !event.target.classList?.contains("nav-panel")) return;
    const item = event.target.closest(".nav-item");
    if (!item || item.classList.contains("is-open")) return;
    closes.delete(item);
    item.classList.remove("is-closing");
  });

  document.addEventListener("click", (event) => {
    clearTimeout(timer);
    nav.querySelectorAll(".nav-item.is-open, .nav-item.is-closing").forEach((item) => {
      if (!item.contains(event.target)) end(item);
    });
    if (!wide.matches && header?.classList.contains("is-menu-open") && !header.contains(event.target)) closeMenu(true);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    clearTimeout(timer);
    const menuOpen = !wide.matches && header?.classList.contains("is-menu-open");
    nav.querySelectorAll(".nav-item.is-open, .nav-item.is-closing").forEach(end);
    if (menuOpen) closeMenu(true);
  });
}
