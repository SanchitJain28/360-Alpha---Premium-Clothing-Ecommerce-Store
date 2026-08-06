(function ($) {
  $.fn.simpleMobileMenu = function (options) {
    const defaults = {
      submenuClass: "submenu",
      menuStyle: "slide",               // only "slide" is supported in drawer
      onMenuLoad: () => true,
      onMenuToggle: () => true,
      drawerWrapper: ".noir_drawer_wrapper",   // the drawer that already exists
      drawerCloseBtn: ".noir_close-btn"
    };

    const settings = $.extend({}, defaults, options);
    const $menu = this;                     // <ul class="mobile_menu">
    const $drawer = $(settings.drawerWrapper);
    const $closeBtn = $drawer.find(settings.drawerCloseBtn);

    /* --------------------------------------------------------------
       1. Create “back” links for every submenu
       -------------------------------------------------------------- */
    const createBackButtons = () => {
      $drawer.find(`ul.${settings.submenuClass}`).each(function () {
        const $submenu = $(this);
        const $parentLi = $submenu.closest("li");
        const $firstAnchor = $parentLi.children("a").eq(0);
        const backText = $firstAnchor.text() || "Back";

        const $backLink = $(`<li class="back"><a href="#">${backText}</a></li>`);
        $parentLi.addClass("hasChild");
        $backLink.prependTo($submenu);
      });
    };

    /* --------------------------------------------------------------
       2. Open a submenu (slide style)
       -------------------------------------------------------------- */
    const openSubmenu = function (e) {
      e.preventDefault();
      const $li = $(this).parent();                 // <li>
      $li.addClass("active").siblings().removeClass("active");

      const $submenu = $li.children(`ul.${settings.submenuClass}`);
      const submenuTop = $submenu.offset().top - $drawer.offset().top + $drawer.scrollTop();

      $drawer.scrollTop(submenuTop);
    };

    /* --------------------------------------------------------------
       3. Go back one level
       -------------------------------------------------------------- */
    const goBack = function (e) {
      e.preventDefault();
      $(this).closest(`ul.${settings.submenuClass}`).parent().removeClass("active");
    };

    /* --------------------------------------------------------------
       4. Open / close the whole drawer
       -------------------------------------------------------------- */
    const toggleDrawer = function (open) {
      $drawer.toggleClass("active", open);
      $("body").toggleClass("mmactive", open);
      settings.onMenuToggle($menu, open);
    };

    /* --------------------------------------------------------------
       5. Init
       -------------------------------------------------------------- */
    createBackButtons();

    // Open sub-menu
    $drawer.on("click", "li.hasChild > a", openSubmenu);

    // Back button
    $drawer.on("click", "li.back a", goBack);

    // Close drawer with your existing button
    $closeBtn.off("click.simpleMobileMenu").on("click.simpleMobileMenu", function () {
      toggleDrawer(false);
    });

    // Public methods you can call from outside
    $menu.data("simpleMobileMenu", {
      open: () => toggleDrawer(true),
      close: () => toggleDrawer(false),
      toggle: () => toggleDrawer(!$drawer.hasClass("active"))
    });

    // Callback
    settings.onMenuLoad($menu);
    return this;
  };
})(jQuery);