if (!customElements.get("media-gallery")) {
  customElements.define(
    "media-gallery",
    class MediaGallery extends HTMLElement {
      constructor() {
        super();
        this.elements = {
          liveRegion: this.querySelector('[id^="GalleryStatus"]'),
          viewer: this.querySelector('[id^="GalleryViewer"]'),
          thumbnails: this.querySelector('[id^="GalleryThumbnails"]'),
        };
        this.mql = window.matchMedia("(min-width: 750px)");

        // We must initialize the fullscreen scroll FIRST.
        // Otherwise, the script stops running on layouts without thumbnails.
        this.initFullscreenScroll();

        if (!this.elements.thumbnails) return;

        this.elements.viewer.addEventListener(
          "slideChanged",
          debounce(this.onSlideChanged.bind(this), 500),
        );
        this.elements.thumbnails
          .querySelectorAll("[data-target]")
          .forEach((mediaToSwitch) => {
            mediaToSwitch
              .querySelector("button")
              .addEventListener(
                "click",
                this.setActiveMedia.bind(
                  this,
                  mediaToSwitch.dataset.target,
                  false,
                ),
              );
          });
        if (
          this.dataset.desktopLayout.includes("thumbnail") &&
          this.mql.matches
        ) {
          this.removeListSemantic();
        }
      }

      async initFullscreenScroll() {
        if (!this.elements.viewer) return;

        const urlParams = new URLSearchParams(window.location.search);
        let variantId = urlParams.get('variant');
        if (!variantId) {
            const input = document.querySelector('input[name="id"], select[name="id"]');
            if (input) variantId = input.value;
        }

        // Attach event delegation ONCE. This survives DOM replacements of the `ul` items!
        if (!this.hasDelegatedClick) {
            this.elements.viewer.addEventListener("click", (e) => {
                const clickTarget = e.target.closest(".product__media-item");
                if (!clickTarget) return;
                if (
                  e.target.closest(".slider-button") ||
                  e.target.closest(".product__xr-button") ||
                  e.target.closest(".deferred-media__poster")
                ) return;

                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();

                if (this.fullscreenModal && this.currentModalMediaItems) {
                   const clickedImg = clickTarget.querySelector("img");
                   let index = 0;
                   if (clickedImg) {
                      // Find which index this image corresponds to in our filtered modal items
                      const foundIndex = this.currentModalMediaItems.findIndex(m => m.src === clickedImg.src);
                      if (foundIndex !== -1) index = foundIndex;
                   }
                   this.openFullScreen(index);
                } else if (this.isFetchingModal) {
                   // Queue the click to happen immediately when the fetch completes
                   const clickedImg = clickTarget.querySelector("img");
                   if (clickedImg) this.pendingOpenSrc = clickedImg.src;
                   document.body.style.cursor = "wait";
                   console.log("Modal is still loading... queuing click for when it finishes.");
                }
            }, true);
            this.hasDelegatedClick = true;
        }

        if (this.currentVariantId === variantId && this.fullscreenModal) {
          // Modal is already built for this variant.
          return;
        }
        this.currentVariantId = variantId;

        // Clean up any existing modal to prevent duplicates on variant change
        const modalId = `CustomFsModal-${this.dataset.sectionId || 'default'}`;
        const existingModal = document.getElementById(modalId);
        if (existingModal) existingModal.remove();

        // Get all images
        let mediaItems = Array.from(
          this.elements.viewer.querySelectorAll(".product__media-item img")
        );

        console.log("=== MODAL DEBUG START ===");
        console.log("Variant ID:", variantId);
        console.log("Total images before filtering:", mediaItems.length);
        mediaItems.forEach(img => console.log("Image alt:", img.alt, "| src:", img.src));

        this.isFetchingModal = true;
        
        try {
          if (!window.productJsonPromiseCache) window.productJsonPromiseCache = {};
          const cacheKey = window.location.pathname;
          
          if (!window.productJsonPromiseCache[cacheKey]) {
            window.productJsonPromiseCache[cacheKey] = fetch(window.location.pathname + '.js').then(res => res.json());
          }
          const product = await window.productJsonPromiseCache[cacheKey];
          console.log("Fetched/Cached Product JSON:", product);
          
          if (variantId && product.variants) {
            const variant = product.variants.find(v => v.id.toString() === variantId.toString());
            console.log("Matched Variant:", variant);
            
            if (variant) {
              // Group images sequentially: from the current variant's featured image position 
              // until the next variant's featured image position.
              const currentPosition = variant.featured_image ? variant.featured_image.position : 1;
              
              const allPositions = Array.from(new Set(
                product.variants
                  .map(v => v.featured_image ? v.featured_image.position : null)
                  .filter(p => p !== null)
              )).sort((a, b) => a - b);
              
              const currentIndex = allPositions.indexOf(currentPosition);
              const nextPosition = currentIndex !== -1 && currentIndex < allPositions.length - 1 
                                     ? allPositions[currentIndex + 1] 
                                     : product.media.length + 1;
                                     
              console.log("Grouping sequentially: from pos", currentPosition, "up to", nextPosition - 1);
              
              const filtered = mediaItems.filter((img) => {
                 const parentLi = img.closest('.product__media-item');
                 const mediaId = parentLi ? parentLi.dataset.mediaId : null;
                 
                 // Default to its place in mediaItems if not found, but it should be found
                 let position = 1;
                 
                 if (mediaId && product.media) {
                    // Extract the numerical ID (sometimes dataset has SectionId-MediaId format)
                    const cleanMediaId = mediaId.split('-').pop();
                    const productMediaObj = product.media.find(m => m.id.toString() === cleanMediaId.toString());
                    if (productMediaObj) {
                       position = productMediaObj.position;
                    }
                 }
                 
                 return position >= currentPosition && position < nextPosition;
              });

              if (filtered.length > 0 && filtered.length < mediaItems.length) {
                mediaItems = filtered;
                console.log("Filtered images sequentially. New length:", mediaItems.length);
              } else {
                console.log("Sequential filtering kept all images or failed. Falling back.");
              }
            }
          }
        } catch (error) {
          console.error("Error fetching variant data for modal filtering:", error);
        }

        console.log("Final images array for modal:", mediaItems.length);
        console.log("=== MODAL DEBUG END ===");

        if (!mediaItems.length) return;

        this.fullscreenModal = document.createElement("div");
        this.fullscreenModal.id = modalId;
        this.fullscreenModal.classList.add("custom-fs-modal");
        this.fullscreenModal.innerHTML = `
          <button class="custom-fs-close" aria-label="Close fullscreen gallery">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
          <div class="custom-fs-scroll-container"></div>
          <div class="custom-fs-thumbnails">
            <div class="custom-fs-active-indicator"></div>
          </div>
        `;
        document.body.appendChild(this.fullscreenModal);

        const scrollContainer = this.fullscreenModal.querySelector(
          ".custom-fs-scroll-container",
        );
        const thumbnailsContainer = this.fullscreenModal.querySelector(
          ".custom-fs-thumbnails",
        );

        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                const index = entry.target.dataset.index;
                const thumbnails =
                  this.fullscreenModal.querySelectorAll(".custom-fs-thumb");
                const indicator = this.fullscreenModal.querySelector(
                  ".custom-fs-active-indicator",
                );
                thumbnails.forEach((thumb) => {
                  if (thumb.dataset.index === index) {
                    thumb.classList.add("active");
                    if (indicator) {
                      const top = thumb.offsetTop;
                      const left = thumb.offsetLeft;
                      indicator.style.transform = `translate(${left}px, ${top}px)`;
                      indicator.style.width = `${thumb.offsetWidth}px`;
                      indicator.style.height = `${thumb.offsetHeight}px`;
                    }
                    thumb.scrollIntoView({
                      behavior: "smooth",
                      block: "nearest",
                      inline: "nearest",
                    });
                  } else {
                    thumb.classList.remove("active");
                  }
                });
              }
            });
          },
          {
            root: scrollContainer,
            rootMargin: "-50% 0px -49% 0px",
            threshold: 0,
          },
        );

        window.addEventListener("resize", () => {
          if (!this.fullscreenModal || !this.fullscreenModal.classList.contains("is-open")) return;
          const activeThumb = this.fullscreenModal.querySelector(".custom-fs-thumb.active");
          const indicator = this.fullscreenModal.querySelector(".custom-fs-active-indicator");
          if (activeThumb && indicator) {
            const top = activeThumb.offsetTop;
            const left = activeThumb.offsetLeft;
            indicator.style.transform = `translate(${left}px, ${top}px)`;
            indicator.style.width = `${activeThumb.offsetWidth}px`;
            indicator.style.height = `${activeThumb.offsetHeight}px`;
          }
        });

        mediaItems.forEach((img, index) => {
          const clonedImg = img.cloneNode(true);
          clonedImg.className = "custom-fs-image";

          if (clonedImg.hasAttribute("srcset")) {
            clonedImg.setAttribute("sizes", "100vw");
          } else {
            clonedImg.removeAttribute("sizes");
          }

          const wrapper = document.createElement("div");
          wrapper.classList.add("custom-fs-slide");
          wrapper.dataset.index = index;
          wrapper.appendChild(clonedImg);
          scrollContainer.appendChild(wrapper);
          observer.observe(wrapper);

          const thumbImg = img.cloneNode(true);
          thumbImg.className = "custom-fs-thumb-img";
          if (thumbImg.hasAttribute("srcset")) {
            thumbImg.removeAttribute("sizes");
          }
          const thumbWrapper = document.createElement("button");
          thumbWrapper.classList.add("custom-fs-thumb");
          thumbWrapper.dataset.index = index;
          if (index === 0) thumbWrapper.classList.add("active");
          thumbWrapper.appendChild(thumbImg);

          thumbWrapper.addEventListener("click", () => {
            wrapper.scrollIntoView({ behavior: "smooth", block: "start" });
          });
          thumbnailsContainer.appendChild(thumbWrapper);
        });

        // Store the filtered media items so the delegated click listener can find the index
        this.currentModalMediaItems = mediaItems;

        this.fullscreenModal
          .querySelector(".custom-fs-close")
          .addEventListener("click", () => this.closeFullScreen());

        document.addEventListener("keydown", (e) => {
          if (
            e.key === "Escape" &&
            this.fullscreenModal.classList.contains("is-open")
          ) {
            this.closeFullScreen();
          }
        });
        
        this.isFetchingModal = false;

        // If the user clicked an image while the modal was loading, open it now!
        if (this.pendingOpenSrc) {
           document.body.style.cursor = "";
           let pendingIndex = 0;
           const foundPendingIndex = this.currentModalMediaItems.findIndex(m => m.src === this.pendingOpenSrc);
           if (foundPendingIndex !== -1) pendingIndex = foundPendingIndex;
           
           this.openFullScreen(pendingIndex);
           this.pendingOpenSrc = null;
        }
      }

      openFullScreen(index) {
        this.fullscreenModal.classList.add("is-open");
        document.body.style.overflow = "hidden";

        requestAnimationFrame(() => {
          const slides =
            this.fullscreenModal.querySelectorAll(".custom-fs-slide");
          if (slides[index]) {
            slides[index].scrollIntoView({
              behavior: "instant",
              block: "start",
            });
          }
        });
      }

      closeFullScreen() {
        this.fullscreenModal.classList.remove("is-open");
        document.body.style.overflow = "";
      }

      onSlideChanged(event) {
        const thumbnail = this.elements.thumbnails.querySelector(
          `[data-target="${event.detail.currentElement.dataset.mediaId}"]`,
        );
        this.setActiveThumbnail(thumbnail);
      }

      setActiveMedia(mediaId, prepend) {
        const activeMedia =
          this.elements.viewer.querySelector(`[data-media-id="${mediaId}"]`) ||
          this.elements.viewer.querySelector("[data-media-id]");
        if (!activeMedia) {
          return;
        }
        this.elements.viewer
          .querySelectorAll("[data-media-id]")
          .forEach((element) => {
            element.classList.remove("is-active");
          });
        activeMedia?.classList?.add("is-active");

        if (prepend) {
          activeMedia.parentElement.firstChild !== activeMedia &&
            activeMedia.parentElement.prepend(activeMedia);

          if (this.elements.thumbnails) {
            const activeThumbnail = this.elements.thumbnails.querySelector(
              `[data-target="${mediaId}"]`,
            );
            activeThumbnail.parentElement.firstChild !== activeThumbnail &&
              activeThumbnail.parentElement.prepend(activeThumbnail);
          }

          if (this.elements.viewer.slider) this.elements.viewer.resetPages();
        }

        this.preventStickyHeader();
        window.setTimeout(() => {
          if (!this.mql.matches || this.elements.thumbnails) {
            activeMedia.parentElement.scrollTo({
              left: activeMedia.offsetLeft,
            });
          }
          const activeMediaRect = activeMedia.getBoundingClientRect();
          if (activeMediaRect.top > -0.5) return;
          const top = activeMediaRect.top + window.scrollY;
          window.scrollTo({ top: top, behavior: "smooth" });
        });
        this.playActiveMedia(activeMedia);
        
        // Ensure the modal reflects the current variant (handles DOM replacement on variant change)
        this.initFullscreenScroll();

        if (!this.elements.thumbnails) return;
        const activeThumbnail = this.elements.thumbnails.querySelector(
          `[data-target="${mediaId}"]`,
        );
        this.setActiveThumbnail(activeThumbnail);
        this.announceLiveRegion(
          activeMedia,
          activeThumbnail.dataset.mediaPosition,
        );
      }

      setActiveThumbnail(thumbnail) {
        if (!this.elements.thumbnails || !thumbnail) return;

        this.elements.thumbnails
          .querySelectorAll("button")
          .forEach((element) => element.removeAttribute("aria-current"));
        thumbnail.querySelector("button").setAttribute("aria-current", true);
        if (this.elements.thumbnails.isSlideVisible(thumbnail, 10)) return;

        this.elements.thumbnails.slider.scrollTo({
          left: thumbnail.offsetLeft,
        });
      }

      announceLiveRegion(activeItem, position) {
        const image = activeItem.querySelector(
          ".product__modal-opener--image img",
        );
        if (!image) return;
        image.onload = () => {
          this.elements.liveRegion.setAttribute("aria-hidden", false);
          this.elements.liveRegion.innerHTML =
            window.accessibilityStrings.imageAvailable.replace(
              "[index]",
              position,
            );
          setTimeout(() => {
            this.elements.liveRegion.setAttribute("aria-hidden", true);
          }, 2000);
        };
        image.src = image.src;
      }

      playActiveMedia(activeItem) {
        window.pauseAllMedia();
        const deferredMedia = activeItem.querySelector(".deferred-media");
        if (deferredMedia) deferredMedia.loadContent(false);
      }

      preventStickyHeader() {
        this.stickyHeader =
          this.stickyHeader || document.querySelector("sticky-header");
        if (!this.stickyHeader) return;
        this.stickyHeader.dispatchEvent(new Event("preventHeaderReveal"));
      }

      removeListSemantic() {
        if (!this.elements.viewer.slider) return;
        this.elements.viewer.slider.setAttribute("role", "presentation");
        this.elements.viewer.sliderItems.forEach((slide) =>
          slide.setAttribute("role", "presentation"),
        );
      }
    },
  );
}
