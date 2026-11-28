/* global document, requestAnimationFrame */
// The photo albums (src/components/Album.astro): a card opens its album scrolled to its own photo, the count follows
// the scroll, and the up and down arrow keys step a photo at a time. The dialog opens and closes without this script.
function slides(dialog) {
  return Array.from(dialog.querySelectorAll("[data-album-slide]"));
}

function show(dialog, i) {
  dialog.dataset.index = String(i);
  dialog.querySelector("[data-album-count]").textContent = i + 1 + " / " + slides(dialog).length;
}

function go(dialog, index, behavior) {
  var all = slides(dialog);
  var i = Math.max(0, Math.min(all.length - 1, index));
  all[i].scrollIntoView({ behavior: behavior || "smooth", block: "start" });
  show(dialog, i);
}

// The photo whose top is nearest the top of the album. At the bottom, the last ones can't reach the top.
function nearest(dialog, track) {
  var all = slides(dialog);
  if (track.scrollTop + track.clientHeight >= track.scrollHeight - 1) return all.length - 1;
  var top = track.getBoundingClientRect().top;
  var gaps = all.map(function (slide) {
    return Math.abs(slide.getBoundingClientRect().top - top);
  });
  return gaps.indexOf(Math.min.apply(null, gaps));
}

document.querySelectorAll("dialog[data-album]").forEach(function (dialog) {
  var track = dialog.querySelector("[data-album-track]");
  var pending = false;
  track.addEventListener("scroll", function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () {
      pending = false;
      show(dialog, nearest(dialog, track));
    });
  });

  dialog.addEventListener("keydown", function (event) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    go(dialog, Number(dialog.dataset.index || 0) + (event.key === "ArrowDown" ? 1 : -1));
  });
});

document.querySelectorAll("[data-album-open]").forEach(function (button) {
  button.addEventListener("click", function () {
    var dialog = document.getElementById(button.getAttribute("commandfor"));
    if (!dialog.open) dialog.showModal();
    go(dialog, Number(button.dataset.albumOpen), "instant");
  });
});
