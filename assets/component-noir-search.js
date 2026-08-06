class NoirSearch extends HTMLElement {
  constructor() {
    super();
    this.toggleBtn = this.querySelector(".header__icon--search");
    this.wrapper = this.querySelector(".noir_search_wrapper");
    this.searchInput = this.querySelector(".search__input");
    this.isOpen = false;

    // Grab the global blur
    this.globalOverlay = document.querySelector(".noir-global-blur");

    this.openSearch = this.openSearch.bind(this);
    this.closeSearch = this.closeSearch.bind(this);
    this.onDocumentClick = this.onDocumentClick.bind(this);
    this.onKeyDown = this.onKeyDown.bind(this);

    if (this.toggleBtn && this.wrapper) {
      this.bindEvents();
      if (typeof gsap !== "undefined")
        gsap.set(this.wrapper, { display: "none" });
    }
  }

  bindEvents() {
    this.toggleBtn.addEventListener(
      "click",
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        if (this.isOpen) {
          this.closeSearch();
        } else {
          this.openSearch();
        }
      },
      true,
    );

    if (this.globalOverlay) {
      this.globalOverlay.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.closeSearch();
      });
    }
  }

  openSearch() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.classList.add("search-open");

    const siteHeader = document.getElementById("site-header");
    if (siteHeader) {
      if (window.innerWidth < 990) {
        siteHeader.classList.add('transition-snap');
      }
      siteHeader.classList.add("menu-open");
      if (window.innerWidth < 990) {
        setTimeout(() => {
          siteHeader.classList.remove('transition-snap');
        }, 50);
      }
    }

    // CRITICAL FIX: Target the outer Shopify Section, not just the inner header
    const shopifySection =
      this.closest(".shopify-section") ||
      this.closest("#shopify-section-header");

    if (shopifySection) {
      // Pull the ENTIRE header block (and the search dropdown) above the root blur
      shopifySection.style.setProperty("z-index", "99999", "important");
    }

    if (typeof gsap !== "undefined") {
      const animDuration = window.innerWidth < 990 ? 0 : 0.2;
      
      gsap.set(this.wrapper, { display: "block" });
      gsap.fromTo(
        this.wrapper,
        { y: -15, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: animDuration, ease: "power4.out" },
      );

      if (this.globalOverlay) {
        this.globalOverlay.classList.add("is-active");
        // Because the header is solid white and sitting above this overlay,
        // the blur will perfectly appear to start exactly beneath the header.
        gsap.to(this.globalOverlay, {
          autoAlpha: 1,
          duration: animDuration,
          ease: "power3.out",
        });
      }
    }

    setTimeout(() => {
      if (this.searchInput) this.searchInput.focus();
    }, 50);

    document.addEventListener("click", this.onDocumentClick, true);
    document.addEventListener("keydown", this.onKeyDown);
  }

  closeSearch() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.classList.remove("search-open");

    if (typeof gsap !== "undefined") {
      gsap.set(this.wrapper, {
        y: -10,
        autoAlpha: 0,
        display: "none"
      });
      // Reset the z-index on the Shopify section
      const shopifySection =
        this.closest(".shopify-section") ||
        this.closest("#shopify-section-header");
      if (shopifySection) shopifySection.style.zIndex = "";

      const siteHeader = document.getElementById("site-header");
      if (siteHeader && !siteHeader.hasAttribute('data-mega-menu-active')) {
        siteHeader.classList.add('transition-snap');
        siteHeader.classList.remove("menu-open");
        setTimeout(() => {
          siteHeader.classList.remove('transition-snap');
        }, 50);
      }

      if (this.globalOverlay) {
        this.globalOverlay.classList.remove("is-active");
        gsap.set(this.globalOverlay, { autoAlpha: 0 });
      }
    } else {
      const siteHeader = document.getElementById("site-header");
      if (siteHeader && !siteHeader.hasAttribute('data-mega-menu-active')) {
        siteHeader.classList.add('transition-snap');
        siteHeader.classList.remove("menu-open");
        setTimeout(() => {
          siteHeader.classList.remove('transition-snap');
        }, 50);
      }
    }

    document.removeEventListener("click", this.onDocumentClick, true);
    document.removeEventListener("keydown", this.onKeyDown);
  }

  onDocumentClick(e) {
    const isClickInsideWrapper = this.wrapper.contains(e.target);
    const isClickOnTrigger = this.toggleBtn.contains(e.target);

    if (!isClickInsideWrapper && !isClickOnTrigger) {
      this.closeSearch();
    }
  }

  onKeyDown(e) {
    if (e.key === "Escape") {
      this.closeSearch();
      this.toggleBtn.focus();
    }
  }
}

if (!customElements.get("noir-search")) {
  customElements.define("noir-search", NoirSearch);
}
