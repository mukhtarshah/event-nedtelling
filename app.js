const STORAGE_KEY = "nedtelling.events.v1";

const starterEvents = [
  { id: "stavanger-trip", title: "Stavanger", date: "2026-12-18" },
  { id: "goteborg-trip", title: "Göteborg", date: "2026-12-30" },
];

const form = document.querySelector("#eventForm");
const titleInput = document.querySelector("#eventTitle");
const dateInput = document.querySelector("#eventDate");
const formStatus = document.querySelector("#formStatus");
const eventsGrid = document.querySelector("#eventsGrid");
const emptyState = document.querySelector("#emptyState");
const eventCount = document.querySelector("#eventCount");
const pageStatus = document.querySelector("#pageStatus");
const eventDialog = document.querySelector("#eventDialog");
const openEventDialogButton = document.querySelector("#openEventDialog");
const closeEventDialogButton = document.querySelector("#closeEventDialog");

const dateFormatter = new Intl.DateTimeFormat("nb-NO", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const countdownLabels = [
  ["days", "dager"],
  ["hours", "timer"],
  ["minutes", "min"],
  ["seconds", "sek"],
];

let storageNotice = "";
let events = loadEvents();

dateInput.min = getLocalDateString(new Date());
render();
window.setInterval(updateCountdowns, 1000);

openEventDialogButton.addEventListener("click", () => {
  eventDialog.showModal();
  showStatus(storageNotice);
  titleInput.focus();
});

closeEventDialogButton.addEventListener("click", () => eventDialog.close());

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = titleInput.value.trim();
  const date = dateInput.value;
  if (!title || !date) return;

  if (!isValidDateString(date)) {
    showStatus("Velg en gyldig dato.");
    dateInput.focus();
    return;
  }

  if (date < getLocalDateString(new Date())) {
    showStatus("Datoen må være i dag eller senere.");
    dateInput.focus();
    return;
  }

  events.push({ id: createId(), title, date });
  sortEvents();
  saveEvents();
  form.reset();
  dateInput.min = getLocalDateString(new Date());
  render();
  if (!storageNotice) {
    const message = `«${title}» er lagt til.`;
    showStatus(message, true);
    showPageStatus(message, true);
  }
  titleInput.focus();
});

eventsGrid.addEventListener("click", (event) => {
  const removeButton = event.target.closest("[data-remove-id]");
  if (!removeButton) return;

  const removedEvent = events.find((item) => item.id === removeButton.dataset.removeId);
  if (!removedEvent) return;

  events = events.filter((item) => item.id !== removedEvent.id);
  saveEvents();
  render();
  if (!storageNotice) showPageStatus(`«${removedEvent.title}» er fjernet.`, true);
  const nextRemoveButton = eventsGrid.querySelector(".remove-event");
  (nextRemoveButton ?? openEventDialogButton).focus();
});

function loadEvents() {
  let savedValue;
  try {
    savedValue = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    storageNotice = "Nettleseren tillater ikke lokal lagring. Endringene kan forsvinne når du lukker siden.";
    return [...starterEvents];
  }

  if (savedValue === null) return [...starterEvents];

  try {
    const parsedEvents = JSON.parse(savedValue);
    if (!Array.isArray(parsedEvents)) throw new TypeError("Eventlisten er ikke en liste.");

    const validEvents = parsedEvents.filter(isValidEvent);
    if (validEvents.length !== parsedEvents.length) {
      storageNotice = "Noen ugyldige, lagrede eventer ble hoppet over.";
    }
    return validEvents;
  } catch {
    storageNotice = "De lagrede eventene kunne ikke leses. Standardeventene vises i stedet.";
    return [...starterEvents];
  }
}

function isValidEvent(item) {
  return (
    item !== null &&
    typeof item === "object" &&
    typeof item.id === "string" &&
    item.id.length > 0 &&
    typeof item.title === "string" &&
    item.title.trim().length > 0 &&
    typeof item.date === "string" &&
    isValidDateString(item.date)
  );
}

function isValidDateString(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function getLocalDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createId() {
  if (typeof window.crypto?.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function saveEvents() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
    storageNotice = "";
  } catch {
    storageNotice =
      "Endringen vises nå, men kunne ikke lagres i nettleseren. Prøv å gi nettleseren tilgang til lokal lagring.";
  }
}

function sortEvents() {
  const today = getLocalDateString(new Date());
  events.sort((first, second) => {
    const firstUpcoming = first.date >= today;
    const secondUpcoming = second.date >= today;
    if (firstUpcoming !== secondUpcoming) return firstUpcoming ? -1 : 1;
    return firstUpcoming
      ? first.date.localeCompare(second.date)
      : second.date.localeCompare(first.date);
  });
}

function showStatus(message, success = false) {
  formStatus.textContent = message;
  formStatus.classList.toggle("is-success", success);
}

function showPageStatus(message, success = false) {
  pageStatus.textContent = message;
  pageStatus.classList.toggle("is-success", success);
}

function render() {
  sortEvents();
  eventsGrid.replaceChildren(...events.map(createEventCard));
  emptyState.hidden = events.length > 0;
  eventCount.textContent = `${events.length} ${events.length === 1 ? "event" : "eventer"}`;
  updateCountdowns();
  showPageStatus(storageNotice);
  showStatus(storageNotice);
}

function createEventCard(item) {
  const card = document.createElement("article");
  card.className = "event-card";

  const top = document.createElement("div");
  top.className = "event-card-top";

  const position = document.createElement("span");
  position.className = "event-position";
  position.dataset.eventPosition = item.id;
  position.textContent = "NESTE PÅ PLANEN";

  const status = document.createElement("span");
  status.className = "event-status";
  status.dataset.eventStatus = item.id;
  status.textContent = "Snart";
  top.append(position, status);

  const heading = document.createElement("h3");
  heading.textContent = item.title;

  const eventDate = document.createElement("p");
  eventDate.className = "event-card-date";
  const dateText = document.createElement("span");
  dateText.className = "event-card-date-text";
  dateText.textContent = formatEventDate(item.date);
  eventDate.append(dateText);

  const units = document.createElement("div");
  units.className = "countdown-units";
  units.setAttribute("aria-label", `Nedtelling til ${item.title}`);
  units.dataset.countdownId = item.id;
  for (const [unit, label] of countdownLabels) {
    const unitContainer = document.createElement("div");
    unitContainer.className = "countdown-unit";
    const value = document.createElement("span");
    value.className = "countdown-value";
    value.dataset.unit = unit;
    value.textContent = "00";
    const unitLabel = document.createElement("span");
    unitLabel.className = "countdown-label";
    unitLabel.textContent = label;
    unitContainer.append(value, unitLabel);
    units.append(unitContainer);
  }

  const footer = document.createElement("div");
  footer.className = "event-card-footer";
  const removeButton = document.createElement("button");
  removeButton.className = "remove-event";
  removeButton.type = "button";
  removeButton.dataset.removeId = item.id;
  removeButton.setAttribute("aria-label", `Fjern ${item.title}`);
  const removeIcon = document.createElement("span");
  removeIcon.setAttribute("aria-hidden", "true");
  removeIcon.textContent = "×";
  removeButton.append(removeIcon, document.createTextNode("Fjern"));
  footer.append(removeButton);

  card.append(top, heading, eventDate, units, footer);
  return card;
}

function formatEventDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return dateFormatter.format(new Date(year, month - 1, day));
}

function updateCountdowns() {
  const today = getLocalDateString(new Date());
  const pending = events.filter((item) => item.date >= today);
  const upcomingPositions = new Map(pending.map((item, index) => [item.id, index]));

  for (const item of events) {
    const countdown = getCountdown(item.date, today);
    const container = eventsGrid.querySelector(`[data-countdown-id="${CSS.escape(item.id)}"]`);
    const status = eventsGrid.querySelector(`[data-event-status="${CSS.escape(item.id)}"]`);
    const position = eventsGrid.querySelector(`[data-event-position="${CSS.escape(item.id)}"]`);
    if (!container || !status || !position) continue;

    for (const [unit, value] of Object.entries(countdown.values)) {
      const valueElement = container.querySelector(`[data-unit="${unit}"]`);
      if (valueElement) valueElement.textContent = String(value).padStart(2, "0");
    }

    status.textContent = countdown.past ? "Gjennomført" : countdown.today ? "I dag" : "Snart";
    status.classList.toggle("is-today", countdown.today);
    status.classList.toggle("is-past", countdown.past);
    const upcomingIndex = upcomingPositions.get(item.id);
    position.textContent =
      upcomingIndex === undefined
        ? "TIDLIGERE EVENT"
        : upcomingIndex === 0
          ? "NESTE PÅ PLANEN"
          : `DERETTER · NR. ${upcomingIndex + 1}`;
  }

}

function getCountdown(dateString, today) {
  if (dateString < today) {
    return { past: true, today: false, values: { days: 0, hours: 0, minutes: 0, seconds: 0 } };
  }
  if (dateString === today) {
    return { past: false, today: true, values: { days: 0, hours: 0, minutes: 0, seconds: 0 } };
  }

  const [year, month, day] = dateString.split("-").map(Number);
  const target = new Date(year, month - 1, day).getTime();
  let remaining = Math.max(0, target - Date.now());
  const days = Math.floor(remaining / 86_400_000);
  remaining %= 86_400_000;
  const hours = Math.floor(remaining / 3_600_000);
  remaining %= 3_600_000;
  const minutes = Math.floor(remaining / 60_000);
  const seconds = Math.floor((remaining % 60_000) / 1000);
  return { past: false, today: false, values: { days, hours, minutes, seconds } };
}
