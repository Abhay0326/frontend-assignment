// Renders the "All work" page from data/work-items.json.
// This is the starting point of the assignment: change anything you like.

const STATUS_LABELS = {
  todo: "To do",
  in_progress: "In progress",
  client_review: "Client review",
  blocked: "Blocked",
  done: "Done",
};

const headerRow = [
  { label: "ID", column: "id" },
  { label: "Title", column: "title" },
  { label: "Client", column: "client" },
  { label: "Brand", column: "brand" },
  { label: "Type", column: "type" },
  { label: "Status", column: "status" },
  { label: "Priority", column: "priority" },
  { label: "Owners", column: "owners" },
  { label: "Due", column: "due" },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const themeToggle = document.getElementById("theme-toggle");
const systemThemeOption = document.getElementById("theme-system");
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");

function applyTheme(theme) {
  const resolvedTheme =
    theme === "system" ? (systemTheme.matches ? "dark" : "light") : theme;

  document.documentElement.dataset.theme = resolvedTheme;
  themeToggle.checked = resolvedTheme === "dark";
  systemThemeOption.checked = theme === "system";
}

const savedTheme = localStorage.getItem("theme") || "system";
applyTheme(savedTheme);

themeToggle.addEventListener("change", () => {
  const theme = themeToggle.checked ? "dark" : "light";
  systemThemeOption.checked = false;
  localStorage.setItem("theme", theme);
  applyTheme(theme);
});

systemThemeOption.addEventListener("change", () => {
  if (systemThemeOption.checked) {
    localStorage.setItem("theme", "system");
    applyTheme("system");
  }
});

systemTheme.addEventListener("change", () => {
  if (systemThemeOption.checked) applyTheme("system");
});

function formatDue(iso) {
  const [, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// This Funtion will used to render the header of the table by passing a list of all the rows.
function renderHeader(headerRow){
  document.getElementById("tableHeader").innerHTML= headerRow.map(({ label, column })=>{
    return `<th data-column="${column}" tabindex="0" role="button" aria-label="Sort by ${label}">${label}
        <svg class="caret" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M7 10l5 5 5-5z" />
      </svg>
    </th> `
  }).join(" ");
}

// This function will sort all the rows on the basis of specific column in ascending/decending order.
function sortRowsBy(items,columnName,order=1){
  return [...items].sort((a,b)=>{
    const valA=a[columnName];
    const valB=b[columnName];

    // Push null or undefined values to the end
    if (valA == null && valB == null) return 0;
    if (valA == null) return 1;
    if (valB == null) return -1;

    // Numbers
    if (typeof valA === "number" && typeof valB === "number") {
      return (valA - valB) * order;
    }

    // Strings (case-insensitive; handles "item2" before "item10")
    if (typeof valA === "string" && typeof valB === "string") {
      return valA.localeCompare(valB, undefined, {
        numeric: true,
        sensitivity: "base",
      }) * order;
    }

    // Booleans, Date objects, or fallback
    if (valA < valB) return -1 * order;
    if (valA > valB) return 1 * order;
    return 0;
  })
}

// This is a enent handler to handle the click event on the column block so, that it sort rows on basis of that column.
const handleSortingEvent = (e, items, today) => {
  const parent= e.currentTarget;
  const columnName = parent.dataset.column;
  const svg= parent.querySelector("svg");
  svg.classList.toggle("rotated");
  const order = Number(parent.dataset.order) || 1;
  parent.dataset.order = String(order * -1);
  const rows = sortRowsBy(items, columnName, order);
  document.getElementById("rows").innerHTML = rows.map((item) => renderRow(item, today)).join("");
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

async function main() {
  const res = await fetch("data/work-items.json");
  let { today, items } = await res.json();

  items=sortRowsBy(items,"priority",-1);
  let filteredItems = items;
  const clients = [...new Set(items.map((i) => i.client))];
  document.getElementById("subtitle").textContent = `${items.length} items across ${clients.length} clients`;
  document.getElementById("client-links").innerHTML = clients
    .map((c) => `<a class="nav-link" href="#">${escapeHtml(c)}</a>`)
    .join("");
  renderHeader(headerRow);
  document.querySelectorAll("#tableHeader th").forEach((header) => {
    header.addEventListener("click", (event) => handleSortingEvent(event, filteredItems, today));
    header.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleSortingEvent({ currentTarget: header }, filteredItems, today);
      }
    });
  });

  const columnSelect = document.getElementById("filter-column");
  const valueSelect = document.getElementById("filter-value");
  const textInput = document.getElementById("filter-text");
  const dueFilter = document.getElementById("due-filter");
  const dueMonthInput = document.getElementById("due-month");
  const dueDateInput = document.getElementById("due-date");
  const valueSelectWrapper = valueSelect.closest(".custom-select");
  const textColumns = new Set(["title", "id", "owners"]);

  function setupCustomSelect(select) {
    const wrapper = select.closest(".custom-select");
    const button = wrapper.querySelector(".select-button");
    const label = button.querySelector("span");
    const menu = wrapper.querySelector(".select-menu");

    function syncMenu() {
      const selectedOption = select.options[select.selectedIndex];
      label.textContent = selectedOption ? selectedOption.textContent : "";
      button.disabled = select.disabled;
      menu.innerHTML = [...select.options].map((option) =>
        `<li role="option" aria-selected="${option.value === select.value}" data-value="${escapeHtml(option.value)}">${escapeHtml(option.textContent)}</li>`
      ).join("");
    }

    function closeMenu() {
      menu.classList.remove("is-open");
      button.setAttribute("aria-expanded", "false");
    }

    syncMenu();

    button.addEventListener("click", () => {
      const isOpen = menu.classList.toggle("is-open");
      button.setAttribute("aria-expanded", String(isOpen));
      if (isOpen) {
        document.querySelectorAll(".select-menu.is-open").forEach((openMenu) => {
          if (openMenu !== menu) openMenu.classList.remove("is-open");
        });
        menu.querySelector('[aria-selected="true"]')?.classList.add("is-selected");
        button.setAttribute("aria-expanded", "true");
      }
    });

    menu.addEventListener("click", (event) => {
      const option = event.target.closest("[data-value]");
      if (!option) return;
      select.value = option.dataset.value;
      syncMenu();
      closeMenu();
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });

    button.addEventListener("keydown", (event) => {
      if (event.key === "Escape" || event.key === "Enter" || event.key === " ") {
        if (event.key === "Escape") closeMenu();
        else {
          event.preventDefault();
          button.click();
        }
      }
    });

    return syncMenu;
  }

  const syncColumnMenu = setupCustomSelect(columnSelect);
  const syncValueMenu = setupCustomSelect(valueSelect);

  document.addEventListener("click", (event) => {
    document.querySelectorAll(".custom-select").forEach((wrapper) => {
      if (!wrapper.contains(event.target)) {
        wrapper.querySelector(".select-menu").classList.remove("is-open");
        wrapper.querySelector(".select-button").setAttribute("aria-expanded", "false");
      }
    });
  });

  function renderRows() {
    document.getElementById("rows").innerHTML =
      filteredItems.length
        ? filteredItems.map((item) => renderRow(item, today)).join("")
        : '<tr><td colspan="9" class="no-results">No matching work items</td></tr>';
  }

  function updateFilterOptions(column) {
    valueSelect.innerHTML = '<option value="">Select a value</option>';
    syncValueMenu();
    syncColumnMenu();

    if (!column) {
      valueSelectWrapper.hidden = false;
      textInput.hidden = true;
      dueFilter.hidden = true;
      textInput.value = "";
      dueMonthInput.value = "";
      dueDateInput.value = "";
      valueSelect.disabled = true;
      syncValueMenu();
      filteredItems = items;
      renderRows();
      document.getElementById("subtitle").textContent = `${items.length} items across ${clients.length} clients`;
      return;
    }

    if (textColumns.has(column)) {
      valueSelectWrapper.hidden = true;
      textInput.hidden = false;
      dueFilter.hidden = true;
      textInput.value = "";
      dueMonthInput.value = "";
      dueDateInput.value = "";
      textInput.placeholder = {
        title: "Enter title",
        id: "Enter ID",
        owners: "Enter owner",
      }[column];
      textInput.focus();
      filteredItems = items;
      renderRows();
      document.getElementById("subtitle").textContent = `${items.length} items across ${clients.length} clients`;
      return;
    }

    if (column === "due") {
      valueSelectWrapper.hidden = true;
      textInput.hidden = true;
      dueFilter.hidden = false;
      dueMonthInput.value = "";
      dueDateInput.value = "";
      dueMonthInput.focus();
      filteredItems = items;
      renderRows();
      document.getElementById("subtitle").textContent = `${items.length} items across ${clients.length} clients`;
      return;
    }

    valueSelectWrapper.hidden = false;
    textInput.hidden = true;
    dueFilter.hidden = true;
    textInput.value = "";
    dueMonthInput.value = "";
    dueDateInput.value = "";
    const values = [...new Set(items.map((item) => item[column]).filter((value) => value != null))]
      .sort((a, b) => String(a).localeCompare(String(b), undefined, { sensitivity: "base" }));

    valueSelect.innerHTML += values.map((value) => {
      const label = column === "status" ? (STATUS_LABELS[value] || value) : value;
      return `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`;
    }).join("");
    valueSelect.disabled = false;
    syncValueMenu();
  }

  columnSelect.addEventListener("change", () => {
    updateFilterOptions(columnSelect.value);
  });

  valueSelect.addEventListener("change", () => {
    const column = columnSelect.value;
    const value = valueSelect.value;

    filteredItems = value
      ? items.filter((item) => String(item[column]) === value)
      : items;

    renderRows();
    document.getElementById("subtitle").textContent =
      `${filteredItems.length} of ${items.length} items`;
  });

  textInput.addEventListener("input", () => {
    const column = columnSelect.value;
    const search = textInput.value.trim().toLowerCase();

    filteredItems = search
      ? items.filter((item) => {
          if (column === "owners") {
            return item.owners.some((owner) => String(owner).toLowerCase().includes(search));
          }
          return String(item[column] ?? "").toLowerCase().includes(search);
        })
      : items;

    renderRows();
    document.getElementById("subtitle").textContent =
      search
        ? `${filteredItems.length} of ${items.length} items`
        : `${items.length} items across ${clients.length} clients`;
  });

  function applyDueFilter() {
    const month = dueMonthInput.value.trim().toLowerCase();
    const date = dueDateInput.value.trim();

    const matchesMonth = (iso) => {
      if (!month) return true;
      const [, monthNumber, day] = iso.split("-").map(Number);
      const monthName = MONTHS[monthNumber - 1].toLowerCase();
      return monthName === month ||
        monthName.startsWith(month) ||
        String(monthNumber) === month ||
        String(monthNumber).padStart(2, "0") === month;
    };

    filteredItems = (month || date)
      ? items.filter((item) => {
          const [, , day] = item.due.split("-").map(Number);
          return matchesMonth(item.due) && (!date || String(day) === date);
        })
      : items;

    renderRows();
    document.getElementById("subtitle").textContent =
      month || date
        ? `${filteredItems.length} of ${items.length} items`
        : `${items.length} items across ${clients.length} clients`;
  }

  dueMonthInput.addEventListener("input", applyDueFilter);
  dueDateInput.addEventListener("input", applyDueFilter);

  renderRows();
}

//Devloped BY @Abhay0326
main();
