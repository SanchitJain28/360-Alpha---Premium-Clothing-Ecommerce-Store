class DetailsDisclosure extends HTMLElement {
  constructor() {
    super();
    this.mainDetailsToggle = this.querySelector("details");
    this.content =
      this.mainDetailsToggle.querySelector("summary").nextElementSibling;

    this.mainDetailsToggle.addEventListener(
      "focusout",
      this.onFocusOut.bind(this),
    );
    this.mainDetailsToggle.addEventListener("toggle", this.onToggle.bind(this));
  }

  onFocusOut() {
    setTimeout(() => {
      if (!this.contains(document.activeElement)) this.close();
    });
  }

  onToggle() {
    if (!this.animations) this.animations = this.content.getAnimations();

    if (this.mainDetailsToggle.hasAttribute("open")) {
      this.animations.forEach((animation) => animation.play());
    } else {
      this.animations.forEach((animation) => animation.cancel());
    }
  }

  close() {
    this.mainDetailsToggle.removeAttribute("open");
    this.mainDetailsToggle
      .querySelector("summary")
      .setAttribute("aria-expanded", false);
  }
}

customElements.define("details-disclosure", DetailsDisclosure);

class HeaderMenu extends DetailsDisclosure {
  constructor() {
    super();
    this.header = document.querySelector(".header-wrapper");
    this.closeTimer = null;
    this.openedAt = 0; // timestamp when the menu was last opened
    this.GRACE_PERIOD = 380; // ms – must outlast the 280ms clip-path animation
    this.CLOSE_DELAY = 300; // ms – pause before closing after mouseleave

    // Desktop hover with delayed close
    if (window.matchMedia("(min-width: 990px)").matches) {
      const submenu = this.querySelector(".header__submenu");

      // --- mouseenter on the whole <header-menu> wrapper ---
      this.addEventListener("mouseenter", () => {
        clearTimeout(this.closeTimer);
        if (!this.mainDetailsToggle.hasAttribute("open")) {
          this.mainDetailsToggle.setAttribute("open", "");
          this.mainDetailsToggle
            .querySelector("summary")
            .setAttribute("aria-expanded", true);
          this.openedAt = Date.now();
        }
      });

      // --- mouseleave: delayed close, but never before grace period ends ---
      this.addEventListener("mouseleave", () => {
        const elapsed = Date.now() - this.openedAt;
        const remaining = Math.max(0, this.GRACE_PERIOD - elapsed);
        const delay = Math.max(this.CLOSE_DELAY, remaining);

        this.closeTimer = setTimeout(() => {
          this.close();
        }, delay);
      });

      // If the submenu itself is entered (cursor reached it), cancel any pending close
      if (submenu) {
        submenu.addEventListener("mouseenter", () => {
          clearTimeout(this.closeTimer);
        });
      }
    }
  }

  // Override the base-class focusout so it also respects the close delay
  onFocusOut() {
    if (window.matchMedia("(min-width: 990px)").matches) return; // hover handles desktop
    setTimeout(() => {
      if (!this.contains(document.activeElement)) this.close();
    });
  }

  onToggle() {
    if (!this.header) return;
    this.header.preventHide = this.mainDetailsToggle.open;

    if (
      document.documentElement.style.getPropertyValue(
        "--header-bottom-position-desktop",
      ) !== ""
    )
      return;
    document.documentElement.style.setProperty(
      "--header-bottom-position-desktop",
      `${Math.floor(this.header.getBoundingClientRect().bottom)}px`,
    );
  }
}

customElements.define("header-menu", HeaderMenu);
