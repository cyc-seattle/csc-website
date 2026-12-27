/* global self */
// Solves an ALTCHA puzzle off the page's own thread, so the page stays responsive: finds the number that, after the
// salt, hashes to the challenge. src/scripts/puzzle.js starts it.
self.onmessage = async function (event) {
  var puzzle = event.data;
  var encoder = new TextEncoder();
  for (var number = 0; number <= puzzle.maxNumber; number++) {
    var hash = await crypto.subtle.digest(puzzle.algorithm, encoder.encode(puzzle.salt + number));
    var hex = Array.from(new Uint8Array(hash), function (byte) {
      return byte.toString(16).padStart(2, "0");
    }).join("");
    if (hex === puzzle.challenge) return self.postMessage(number);
  }
  self.postMessage(null);
};
