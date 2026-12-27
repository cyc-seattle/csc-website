/* global document, location, HTMLImageElement */
// Reports that a visitor landed on the "not found" page, and from where, so Sail Team's Problems lists the old and broken
// links people follow (cyc-seattle/platform's docs/website.md). Hosting's log holds every 404, but nearly all are bots'.
// Bots skip a page's pictures, so this waits until one of the site's has loaded. A visitor with pictures off isn't
// reported, nor is a missing file that a program asks for, such as a calendar app.
(function () {
  var reported = false;

  function withoutQuery(url) {
    return String(url).split(/[?#]/)[0].slice(0, 200);
  }

  function check(picture) {
    if (reported || !(picture instanceof HTMLImageElement) || picture.naturalWidth === 0) return;
    if (picture.currentSrc.indexOf(location.origin + "/") !== 0) return;
    reported = true;
    // The paths alone, never a query, which could hold something typed into a form.
    var query = "kind=not-found&page=" + encodeURIComponent(withoutQuery(location.pathname));
    if (document.referrer) query += "&referrer=" + encodeURIComponent(withoutQuery(document.referrer));
    fetch("/client-error.txt?" + query, { keepalive: true, cache: "no-store" }).catch(function () {});
  }

  // A picture's load doesn't bubble, so this listens on the way down. One in the browser's cache may have loaded already.
  document.addEventListener(
    "load",
    function (event) {
      check(event.target);
    },
    true,
  );
  Array.prototype.forEach.call(document.images, check);
})();
