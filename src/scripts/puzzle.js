/* global document, window, Worker */
// Keeps bots out of the forms (cyc-seattle/platform's docs/newsletter.md). The server gives the page an ALTCHA puzzle
// (https://altcha.org), the browser solves it by itself, and the form sends the answer. If it can't get or solve one,
// the form goes without an answer, and the server decides.

// The server takes an answer for 5 minutes, so an older one is solved again.
var FRESH_MS = 4 * 60 * 1000;

async function solve(url) {
  var response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("No puzzle: " + response.status);
  var puzzle = await response.json();
  var worker = new Worker(new URL("./solve.js", import.meta.url), { type: "module" });
  try {
    var number = await new Promise(function (resolve, reject) {
      worker.onmessage = function (event) {
        if (event.data === null) reject(new Error("The puzzle has no answer."));
        else resolve(event.data);
      };
      worker.onerror = reject;
      worker.postMessage(puzzle);
    });
    return btoa(
      JSON.stringify({
        algorithm: puzzle.algorithm,
        challenge: puzzle.challenge,
        number: number,
        salt: puzzle.salt,
        signature: puzzle.signature,
      }),
    );
  } finally {
    worker.terminate();
  }
}

document.querySelectorAll("form[data-puzzle]").forEach(function (form) {
  var button = form.querySelector("button[type=submit]");
  var label = button.textContent;
  var answer = null;
  var started = 0;
  var sending = false;

  function start() {
    if (!answer || Date.now() - started > FRESH_MS) {
      started = Date.now();
      answer = solve(form.dataset.puzzle).catch(function () {
        return "";
      });
    }
    return answer;
  }

  // Starts as the visitor starts to type, so it's usually done before they send.
  form.addEventListener("focusin", start, { once: true });
  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (sending) return;
    sending = true;
    // Not `disabled`, which would drop the keyboard's place on the page.
    button.setAttribute("aria-disabled", "true");
    button.textContent = "Sending…";
    form.elements.altcha.value = await start();
    form.submit();
  });

  // The Back button can bring the page back as it was left, with an answer already used.
  window.addEventListener("pageshow", function (event) {
    if (!event.persisted) return;
    answer = null;
    sending = false;
    button.removeAttribute("aria-disabled");
    button.textContent = label;
  });
});
