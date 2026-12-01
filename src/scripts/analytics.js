/* global window */
// Google Analytics' gtag, set up as Google's snippet does, from a file the security header allows
// (cyc-seattle/csc-website#10). Base.astro loads it, and gtag.js from Google, only on prod's build.
window.dataLayer = window.dataLayer || [];
window.gtag = function () {
  // gtag.js reads each call's arguments object, not an array.
  window.dataLayer.push(arguments);
};
window.gtag("js", new Date());
window.gtag("config", import.meta.env.PUBLIC_GA_MEASUREMENT_ID);
