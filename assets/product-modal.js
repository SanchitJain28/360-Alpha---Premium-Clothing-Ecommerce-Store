if (!customElements.get("product-modal")) {
  customElements.define(
    "product-modal",
    class ProductModal extends ModalDialog {
      constructor() {
        super();
      }

      connectedCallback() {
        if (super.connectedCallback) super.connectedCallback();
        this.setupThumbnails();
      }

      setupThumbnails() {
        const thumbnails = this.querySelectorAll(
          ".product-media-modal__thumbnail",
        );
        const content = this.querySelector(".product-media-modal__content");
        if (!content || thumbnails.length === 0) return;

        thumbnails.forEach((thumb) => {
          thumb.addEventListener("click", () => {
            const mediaId = thumb.getAttribute("data-media-id");
            const media = this.querySelector(
              `[data-media-id="${mediaId}"]:not(.product-media-modal__thumbnail)`,
            );
            if (media) {
              media.scrollIntoView({ behavior: "smooth" });
            }
          });
        });

        const observer = new IntersectionObserver(
          (entries) => {
            let intersectingEntry = entries.find(
              (entry) => entry.isIntersecting,
            );
            if (intersectingEntry) {
              const mediaId =
                intersectingEntry.target.getAttribute("data-media-id");
              thumbnails.forEach((thumb) => {
                if (thumb.getAttribute("data-media-id") === mediaId) {
                  thumb.classList.add("active");
                  thumb.scrollIntoView({
                    behavior: "smooth",
                    block: "nearest",
                  });
                } else {
                  thumb.classList.remove("active");
                }
              });
            }
          },
          {
            root: content,
            rootMargin: "0px",
            threshold: 0.5,
          },
        );

        this.querySelectorAll(".product-media-modal__content > *").forEach(
          (media) => {
            if (media.hasAttribute("data-media-id")) {
              observer.observe(media);
            }
          },
        );
      }

      hide() {
        super.hide();
      }

      show(opener) {
        super.show(opener);
        this.showActiveMedia();
      }

      showActiveMedia() {
        this.querySelectorAll(
          `[data-media-id]:not([data-media-id="${this.openedBy.getAttribute("data-media-id")}"])`,
        ).forEach((element) => {
          element.classList.remove("active");
        });

        const activeMedias = this.querySelectorAll(
          `[data-media-id="${this.openedBy.getAttribute("data-media-id")}"]`,
        );
        activeMedias.forEach((activeMedia) => {
          activeMedia.classList.add("active");
          if (
            activeMedia.classList.contains("product-media-modal__thumbnail")
          ) {
            activeMedia.scrollIntoView({
              behavior: "smooth",
              block: "nearest",
            });
          } else {
            activeMedia.scrollIntoView();
            const activeMediaTemplate = activeMedia.querySelector("template");
            const activeMediaContent = activeMediaTemplate
              ? activeMediaTemplate.content
              : null;
            if (
              activeMedia.nodeName == "DEFERRED-MEDIA" &&
              activeMediaContent &&
              activeMediaContent.querySelector(".js-youtube")
            ) {
              activeMedia.loadContent();
            }
          }
        });

        const container = this.querySelector('[role="document"]');
        const mainActiveMedia = this.querySelector(
          `[data-media-id="${this.openedBy.getAttribute("data-media-id")}"]:not(.product-media-modal__thumbnail)`,
        );
        if (mainActiveMedia) {
          container.scrollLeft =
            (mainActiveMedia.width - container.clientWidth) / 2;
        }
      }
    },
  );
}
