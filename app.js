// Renders the "All work" page from data/work-items.json.
// This is the starting point of the assignment: change anything you like.

const STATUS_LABELS = {
  todo: "To do",
  in_progress: "In progress",
  client_review: "Client review",
  blocked: "Blocked",
  done: "Done",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDue(iso) {
  const [, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function renderRow(item, today) {
  const done = item.status === "done";
  const overdue = !done && item.due < today;
  return `
    <tr class="${done ? "is-done" : ""}">
      <td class="id">${escapeHtml(item.id)}</td>
      <td class="title">${escapeHtml(item.title)}</td>
      <td class="client">${escapeHtml(item.client)}</td>
      <td class="brand-cell">${escapeHtml(item.brand)}</td>
      <td class="type">${escapeHtml(item.type)}</td>
      <td><span class="status ${item.status === "todo" ? "todo" : done ? "done" : ""}">${STATUS_LABELS[item.status]}</span></td>
      <td><span class="priority ${item.priority}">${escapeHtml(item.priority)}</span></td>
      <td class="owners">${item.owners.map(escapeHtml).join(" · ")}</td>
      <td class="due ${overdue ? "is-overdue" : ""}">${formatDue(item.due)}</td>
    </tr>`;
}

// The next weekday after today (from a Friday, that's Monday).
function nextWorkingDay(today) {
  const d = new Date(today + "T00:00:00Z");
  do {
    d.setUTCDate(d.getUTCDate() + 1);
  } while (d.getUTCDay() === 0 || d.getUTCDay() === 6);
  return d.toISOString().slice(0, 10);
}

function renderAnswers(items, today) {
  const open = items.filter((i) => i.status !== "done");
  const isStuck = (i) => i.status === "blocked" || i.status === "client_review";
  const limit = nextWorkingDay(today);

  const late = open.filter((i) => i.due < today);
  const stuck = open.filter(isStuck);
  const soon = open.filter((i) => !isStuck(i) && i.due >= today && i.due <= limit);

  const cards = [
    ["late", late.length, "late"],
    ["stuck", stuck.length, "stuck"],
    ["soon", soon.length, "due by Monday"],
  ];

  document.getElementById("answers").innerHTML = cards
    .map(([type, count, label]) => `<div class="answer ${type}"><b>${count}</b> ${label}</div>`)
    .join("");
}

let showAll = false; // "Do these first" shows 12 jobs until asked for more

function renderFirst(items, today, people) {
  const rank = { urgent: 0, high: 1, normal: 2, low: 3 };
  const limit = nextWorkingDay(today);
  const nameOf = (initials) => people.find((p) => p.initials === initials)?.name ?? initials;
  const daysLate = (item) => Math.round((new Date(today) - new Date(item.due)) / 86400000);

  const list = items
    .filter((i) => i.status !== "done")
    .filter((i) => i.due < today || (i.priority === "urgent" && i.due <= limit))
    .sort((a, b) =>
      (b.due < today) - (a.due < today) || // late jobs come first
      rank[a.priority] - rank[b.priority] || // then by priority
      a.due.localeCompare(b.due)); // then oldest first

  const more = document.getElementById("show-more");
  more.hidden = list.length <= 12;
  more.textContent = showAll ? "Show fewer" : `Show all ${list.length}`;

  document.getElementById("first-list").innerHTML = list
    .slice(0, showAll ? list.length : 12)
    .map((item) => {
      const late = item.due < today;
      return `
        <li class="job ${late ? "is-late" : ""}">
          <span class="when">${late ? `${daysLate(item)}d late` : formatDue(item.due)}</span>
          <span class="what">
            <b>${escapeHtml(item.title)}</b>
            <small>${item.priority === "urgent" ? "<em>Urgent</em> " : ""}${escapeHtml(item.brand)}</small>
          </span>
          <span class="state">${STATUS_LABELS[item.status]}</span>
          <span class="who">${escapeHtml(item.owners.map(nameOf).join(", "))}</span>
        </li>`;
    })
    .join("");
}

function renderTimeline(items, today, people, onlyPerson) {
  const open = items.filter((i) => i.status !== "done");
  const nameOf = (initials) => people.find((p) => p.initials === initials)?.name ?? initials;

  // One column for every day, from the oldest due date to the latest.
  const dates = [today, ...open.map((i) => i.due)].sort();
  const days = [];
  for (const d = new Date(dates[0]); d <= new Date(dates.at(-1)); d.setUTCDate(d.getUTCDate() + 1)) {
    days.push(d.toISOString().slice(0, 10));
  }

  const clip = (item) => {
    const classes = ["clip"];
    if (item.due < today) classes.push("late");
    if (item.status === "blocked" || item.status === "client_review") classes.push("stuck");
    const label = `${item.title}, due ${formatDue(item.due)}, ${STATUS_LABELS[item.status]}`;
    return `<button type="button" class="${classes.join(" ")}" data-id="${escapeHtml(item.id)}" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}"></button>`;
  };

  const column = (day) => `${day === today ? "is-today" : ""} ${[0, 6].includes(new Date(day).getUTCDay()) ? "is-weekend" : ""}`;

  const head = `<div class="track head"><span class="person"></span>${days
    .map((day) => `<span class="day ${column(day)}">${day === today ? "Today" : Number(day.slice(8))}</span>`)
    .join("")}</div>`;

  // The person with the most late jobs goes on top.
  const rows = people
    .filter((person) => !onlyPerson || person.initials === onlyPerson)
    .map((person) => {
      const jobs = open.filter((i) => i.owners.includes(person.initials));
      return { person, jobs, late: jobs.filter((i) => i.due < today).length };
    })
    .filter((row) => row.jobs.length)
    .sort((a, b) => b.late - a.late || b.jobs.length - a.jobs.length)
    .map(({ person, jobs, late }) => `
      <div class="track">
        <span class="person">${escapeHtml(person.name.split(" ")[0])}${late ? ` <em>${late} late</em>` : ""}</span>
        ${days.map((day) => `<span class="day ${column(day)}">${jobs.filter((i) => i.due === day).map(clip).join("")}</span>`).join("")}
      </div>`)
    .join("");

  const timeline = document.getElementById("timeline");
  timeline.style.setProperty("--days", days.length);
  timeline.innerHTML = head + rows;

  timeline.onclick = (event) => {
    const button = event.target.closest("[data-id]");
    if (!button) return;
    const item = items.find((i) => i.id === button.dataset.id);
    timeline.querySelectorAll(".is-picked").forEach((el) => el.classList.remove("is-picked"));
    timeline.querySelectorAll(`[data-id="${item.id}"]`).forEach((el) => el.classList.add("is-picked"));
    document.getElementById("clip-detail").innerHTML = `
      <b>${escapeHtml(item.title)}</b><br>
      ${escapeHtml(item.id)}, ${escapeHtml(item.client)} (${escapeHtml(item.brand)}), ${escapeHtml(item.type)}<br>
      ${STATUS_LABELS[item.status]}, ${escapeHtml(item.priority)} priority, due ${formatDue(item.due)}.
      Owners: ${escapeHtml(item.owners.map(nameOf).join(", "))}`;
  };
}

// Fill each dropdown with the values found in the data.
function fillFilters(form, items, people) {
  const add = (name, pairs) => pairs.forEach(([value, label]) => form.elements[name].add(new Option(label, value)));
  const unique = (field) => [...new Set(items.map((i) => i[field]))].sort().map((v) => [v, v]);

  add("owner", people.map((p) => [p.initials, p.name]));
  add("client", unique("client"));
  add("type", unique("type"));
  add("status", Object.entries(STATUS_LABELS));
  add("priority", ["urgent", "high", "normal", "low"].map((p) => [p, p[0].toUpperCase() + p.slice(1)]));
}

function applyFilters(form, items) {
  const f = Object.fromEntries(new FormData(form));
  const q = f.q.trim().toLowerCase();
  return items.filter((i) =>
    (!q || `${i.id} ${i.title}`.toLowerCase().includes(q)) &&
    (!f.owner || i.owners.includes(f.owner)) &&
    (!f.client || i.client === f.client) &&
    (!f.type || i.type === f.type) &&
    (!f.status || i.status === f.status) &&
    (!f.priority || i.priority === f.priority));
}

// Demo data for the "5x" state: four extra copies with new IDs and shifted dates.
function overload(items) {
  return [0, -2, 1, 3, 6].flatMap((shift, copy) =>
    items.map((item) => {
      if (copy === 0) return item;
      const due = new Date(item.due);
      due.setUTCDate(due.getUTCDate() + shift);
      return { ...item, id: `${item.id}-${copy + 1}`, due: due.toISOString().slice(0, 10) };
    }));
}

// The theme follows the device until the person picks one.
function setUpTheme() {
  const root = document.documentElement;
  const button = document.getElementById("theme");
  const isDark = () => (root.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark";
  const label = () => { button.textContent = isDark() ? "Light theme" : "Dark theme"; };

  try { const saved = localStorage.getItem("theme"); if (saved) root.dataset.theme = saved; } catch {}
  label();
  button.addEventListener("click", () => {
    root.dataset.theme = isDark() ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch {}
    label();
  });
}

async function main() {
  setUpTheme();
  const res = await fetch("data/work-items.json");
  const data = await res.json();
  const today = data.today;
  const demo = new URLSearchParams(location.search).get("state") || "normal";
  const items = demo === "empty" ? [] : demo === "overloaded" ? overload(data.items) : data.items;
  document.querySelector(`[data-state="${CSS.escape(demo)}"]`)?.setAttribute("aria-current", "true");
  const { people } = await (await fetch("data/people-and-clients.json")).json();
  const form = document.getElementById("filters");

  const clients = [...new Set(items.map((i) => i.client))];
  document.getElementById("client-links").innerHTML = clients
    .map((c) => `<a class="nav-link" href="#" data-client="${escapeHtml(c)}">${escapeHtml(c)}</a>`)
    .join("");

  // Redraw everything from the filtered jobs.
  function render() {
    const shown = applyFilters(form, items);
    document.getElementById("subtitle").textContent =
      shown.length === items.length
        ? `${items.length} items across ${clients.length} clients`
        : `${shown.length} of ${items.length} items match`;
    document.getElementById("no-match").hidden = shown.length > 0;
    document.getElementById("clip-detail").textContent = "Select a block to see the job.";
    renderAnswers(shown, today);
    renderTimeline(shown, today, people, form.elements.owner.value);
    renderFirst(shown, today, people);
    document.getElementById("rows").innerHTML = shown.map((item) => renderRow(item, today)).join("");
  }

  if (!items.length) {
    document.getElementById("subtitle").textContent = "No jobs yet";
    document.getElementById("empty").hidden = false;
    document.getElementById("content").hidden = true;
    return;
  }

  fillFilters(form, items, people);
  document.getElementById("show-more").addEventListener("click", () => {
    showAll = !showAll;
    render();
  });
  form.addEventListener("input", render);
  form.addEventListener("submit", (event) => event.preventDefault());
  // The form clears itself after this event, so redraw a moment later.
  form.addEventListener("reset", () => setTimeout(render));
  document.getElementById("client-links").addEventListener("click", (event) => {
    const link = event.target.closest("[data-client]");
    if (!link) return;
    event.preventDefault();
    form.elements.client.value = link.dataset.client;
    render();
  });

  render();
}

main();