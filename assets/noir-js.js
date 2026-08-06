document.addEventListener("DOMContentLoaded", () => {
  const header = document.getElementById("site-header") || document.querySelector(".header");
  const searchIcon = document.querySelector(".header__icon--search");
  const searchWrapper = document.querySelector(".noir_search_wrapper"); 
  const searchArea = document.querySelector(".noir_search"); // the hoverable search dropdown
  const megaMenuItems = document.querySelectorAll(".mega-menu");
  const scrollTrigger = 10;
  const addShowLogo = () => header.classList.add("show_logo");
  const removeShowLogo = () => header.classList.remove("show_logo");

  if (!header) return;

  const addBlocker = () => document.body.classList.add("blocker_active");
  const removeBlocker = () => document.body.classList.remove("blocker_active");
  const forceScrolled = () => header.classList.add("scrolled");

  // Smart remove: only if at top + not hovering header + no blocker
  const tryRemoveScrolled = () => {
    if (
      window.scrollY < scrollTrigger &&
      !document.body.classList.contains("blocker_active") &&
      !header.matches(":hover")
    ) {
      header.classList.remove("scrolled");
    }
  };

  // === 1. Header hover → always show dark ===
  /*
  header.addEventListener("mouseenter", forceScrolled);
  header.addEventListener("mouseleave", tryRemoveScrolled);
  */
  // === 2. Scroll behavior ===
  window.addEventListener("scroll", () => {
    if (window.scrollY >= scrollTrigger) {
      forceScrolled();
       addShowLogo();
       header.classList.add("window-scrolled");
    } else {
      tryRemoveScrolled();
      removeShowLogo();
      header.classList.remove("window-scrolled");
    }
  });

  // === 3. Desktop: Mega Menu + Search Dropdown → hover locks scroll ===
  const updateDesktopHover = () => {
    const isDesktop = window.innerWidth >= 768;

    // Mega menus
    megaMenuItems.forEach(item => {
      item[isDesktop ? "addEventListener" : "removeEventListener"]("mouseenter", addBlocker);
      item[isDesktop ? "addEventListener" : "removeEventListener"]("mouseleave", removeBlocker);
      item[isDesktop ? "addEventListener" : "removeEventListener"]("mouseenter", forceScrolled);
    });


  };

  updateDesktopHover();
  window.addEventListener("resize", updateDesktopHover);



  // === 5. Click outside → close everything ===
  document.addEventListener("click", (e) => {
    const isInsideHeader = e.target.closest("#site-header") || e.target.closest(".header");
    if (!isInsideHeader) {
      removeBlocker();
      if (searchWrapper) searchWrapper.classList.remove("active");
      tryRemoveScrolled();
    }
  });

  // === Bonus: ESC key closes everything ===
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      removeBlocker();
      if (searchWrapper) searchWrapper.classList.remove("active");
      tryRemoveScrolled();
    }
  });
});