/* global window, location */
// Reports what breaks in a visitor's browser: a script that fails, a file of the site's that won't load, or something
// the security header blocks. Each report is a request for /client-error.txt, so it lands in Hosting's request log, where
// platform's `website-browser-errors` counts it and sends the alert (cyc-seattle/platform's docs/website.md).
// Base.astro runs it first on every page, so it sees the other scripts and the pictures fail.
(function () {
  // A page that fails in a loop still sends only a few.
  var left = 5;
  var sent = {};

  function report(kind, message, source) {
    var key = kind + message + source;
    if (left === 0 || sent[key]) return;
    left -= 1;
    sent[key] = true;
    // The page's path, never its query, which could hold something typed into a form.
    var fields = { kind: kind, page: location.pathname, message: message, source: source };
    var query = Object.keys(fields)
      .map(function (name) {
        return name + "=" + encodeURIComponent(String(fields[name]).slice(0, 200));
      })
      .join("&");
    // keepalive sends it even as the visitor leaves the page. A report that fails is dropped, not reported.
    fetch("/client-error.txt?" + query, { keepalive: true, cache: "no-store" }).catch(function () {});
  }

  // Visitors' extensions break things too, and an ad blocker stops Google Analytics. Only the site's own files count.
  function own(url) {
    return String(url).indexOf(location.origin + "/") === 0;
  }

  function path(url) {
    return String(url).slice(location.origin.length).split(/[?#]/)[0];
  }

  // A file that won't load doesn't bubble, so this listens on the way down.
  window.addEventListener(
    "error",
    function (event) {
      var target = event.target;
      if (target && target !== window) {
        var url = target.currentSrc || target.src || target.href;
        if (url && own(url)) report("file", "didn't load", path(url));
      } else if (own(event.filename)) {
        report("script", event.message, path(event.filename) + ":" + event.lineno + ":" + event.colno);
      }
    },
    true,
  );

  window.addEventListener("unhandledrejection", function (event) {
    var reason = event.reason;
    var stack = String((reason && reason.stack) || "");
    // Without a stack that names the site, it may be an extension's.
    if (stack.indexOf(location.origin + "/") !== -1) report("script", (reason && reason.message) || reason, "promise");
  });

  // Google Analytics' tag also tries to tell Google Ads about each visit, which the security header blocks on purpose.
  var ads = /^https:\/\/([^/]+\.)?(google|doubleclick|googleadservices|googlesyndication)(\.[a-z]{2,3}){1,2}(\/|$)/;

  // Only what the page itself asked for: an extension's request is blocked under its own address or file.
  window.addEventListener("securitypolicyviolation", function (event) {
    var blocked = event.blockedURI;
    var web = /^https?:/.test(blocked) || blocked === "inline" || blocked === "eval";
    if (
      web &&
      !ads.test(blocked) &&
      (event.sourceFile === "" || own(event.sourceFile) || event.sourceFile === location.origin)
    )
      report("blocked", event.effectiveDirective, blocked.split(/[?#]/)[0]);
  });
})();
