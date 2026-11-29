/* global document, location, history */
// The calendar (src/components/CalendarView.astro): one month at a time, with buttons to step through them. It opens
// at the month in the address, such as #m-2027-06, or the first. Without this script, every month is on the page.
var calendar = document.querySelector("[data-calendar]");
var months = calendar ? Array.from(calendar.querySelectorAll("[data-month]")) : [];

function show(index, push) {
  months.forEach(function (month, i) {
    month.hidden = i !== index;
  });
  if (push) history.replaceState(null, "", "#m-" + months[index].dataset.month);
}

function opening() {
  var id = decodeURIComponent(location.hash.slice(1));
  // A day's address, #d-2027-06-21, opens its month.
  var month = id.replace(/^d-(\d{4}-\d{2})-\d{2}$/, "m-$1");
  var i = months.findIndex(function (m) {
    return m.id === month;
  });
  return Math.max(0, i);
}

if (months.length > 0) {
  var current = opening();
  show(current, false);
  calendar.querySelectorAll("[data-month-step]").forEach(function (button) {
    button.hidden = false;
    button.addEventListener("click", function () {
      current = Math.max(0, Math.min(months.length - 1, current + Number(button.dataset.monthStep)));
      show(current, true);
      months[current].scrollIntoView({ block: "start" });
    });
  });
}
