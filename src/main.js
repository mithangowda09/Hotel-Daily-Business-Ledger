const API_URL = 'http://localhost:5000/api/entries';

const money = amount =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount || 0);

const dateKey = date => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const today = dateKey(new Date());

let records = [];
let selectedPeriod = 'month';
let draftItems = [];

const dashboard = document.querySelector('#dashboard');
const entryPage = document.querySelector('#entry-page');
const rowsElement = document.querySelector('#item-rows');
const dateInput = document.querySelector('#entry-date');
const notice = document.querySelector('#notice');

function total(items) {
  return items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
}

function showPage(page) {
  const isEntry = page === 'entry';
  dashboard.classList.toggle('hidden', isEntry);
  entryPage.classList.toggle('hidden', !isEntry);
  document.querySelector('#dashboard-tab').classList.toggle('active', !isEntry);
  document.querySelector('#entry-tab').classList.toggle('active', isEntry);
}

function openEntry(date = today) {
  dateInput.value = date;
  notice.textContent = '';

  const saved = records.find(record => record.date === date);

  draftItems = saved
    ? [...saved.items.map(item => ({ ...item })), { name: '', amount: '' }]
    : Array.from({ length: 4 }, () => ({ name: '', amount: '' }));

  renderRows();
  showPage('entry');
}

function escapeText(text) {
  return String(text).replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function renderRows() {
  rowsElement.innerHTML = draftItems.map((item, index) => `
    <tr>
      <td>
        <input
          data-index="${index}"
          data-field="name"
          value="${escapeText(item.name)}"
          placeholder="e.g. Rotti"
        >
      </td>
      <td class="amount">
        <input
          data-index="${index}"
          data-field="amount"
          type="number"
          min="0"
          step="1"
          value="${escapeText(item.amount)}"
          placeholder="0"
        >
      </td>
      <td>
        <button class="remove" data-remove="${index}" aria-label="Remove row">×</button>
      </td>
    </tr>
  `).join('');

  updateDailyTotal();
}

function updateDailyTotal() {
  const filledItems = draftItems.filter(item => item.name.trim());
  document.querySelector('#daily-total').textContent = money(total(filledItems));
}

async function saveEntry() {
  const items = draftItems
    .filter(item => item.name.trim())
    .map(item => ({
      name: item.name.trim(),
      amount: Number(item.amount) || 0
    }));

  if (!items.length) {
    notice.textContent = 'Add at least one item before saving.';
    return;
  }

  const date = dateInput.value;

  try {
    const response = await fetch(
      `${API_URL}/${encodeURIComponent(date)}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items })
      }
    );

    const savedRecord = await response.json();

    if (!response.ok) {
      throw new Error(savedRecord.message || 'The server could not save this day.');
    }

    records = [
      ...records.filter(record => record.date !== date),
      savedRecord
    ].sort((a, b) => b.date.localeCompare(a.date));

    renderDashboard();
    showPage('dashboard');
  } catch (error) {
    notice.textContent = `Could not save: ${error.message}`;
  }
}

function periodDates() {
  const end = new Date();
  const start = new Date(end.getFullYear(), end.getMonth(), 1);

  if (selectedPeriod === 'week') {
    start.setDate(end.getDate() - ((end.getDay() + 6) % 7));
  }

  const dates = [];

  for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
    dates.push(dateKey(date));
  }

  return dates;
}

function renderDashboard() {
  const dates = periodDates();
  const dateSet = new Set(dates);
  const shownRecords = records.filter(record => dateSet.has(record.date));
  const businessTotal = shownRecords.reduce(
    (sum, record) => sum + total(record.items),
    0
  );

  document.querySelector('#total-business').textContent = money(businessTotal);
  document.querySelector('#days-recorded').textContent = shownRecords.length;
  document.querySelector('#average-business').textContent = money(
    shownRecords.length ? businessTotal / shownRecords.length : 0
  );

  document.querySelector('#chart-caption').textContent =
    selectedPeriod === 'week'
      ? 'Business total for each day this week'
      : 'Business total for each day this month';

  renderChart(dates);
  renderRecentEntries();
}

function renderChart(dates) {
  const svg = document.querySelector('#trend-chart');

  const values = dates.map(date => {
    const record = records.find(item => item.date === date);
    return record ? total(record.items) : 0;
  });

  const max = Math.max(...values, 1);
  const left = 52;
  const right = 740;
  const top = 24;
  const bottom = 220;

  const points = values.map((value, index) => {
    const x = left + (
      dates.length === 1
        ? 0
        : index * (right - left) / (dates.length - 1)
    );
    const y = bottom - (value / max) * (bottom - top);

    return { x, y, value, date: dates[index] };
  });

  const grid = [0, 0.5, 1].map(fraction => {
    const y = bottom - fraction * (bottom - top);
    const label = Math.round(max * fraction).toLocaleString('en-IN');

    return `
      <line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="#e8ecf2" />
      <text x="4" y="${y + 4}" fill="#7d8797" font-size="11">${label}</text>
    `;
  }).join('');

  const line = points.map(point => `${point.x},${point.y}`).join(' ');

  const dots = points.map(point => `
    <circle cx="${point.x}" cy="${point.y}" r="3.5" fill="#344b85">
      <title>${point.date}: ${money(point.value)}</title>
    </circle>
  `).join('');

  const labelStep = Math.max(1, Math.ceil(points.length / 6));

  const labels = points.map((point, index) => {
    if (index % labelStep !== 0 && index !== points.length - 1) {
      return '';
    }

    return `
      <text
        x="${point.x}"
        y="250"
        text-anchor="middle"
        fill="#7d8797"
        font-size="10"
      >${point.date.slice(8)}</text>
    `;
  }).join('');

  svg.innerHTML = `
    ${grid}
    <polyline
      points="${line}"
      fill="none"
      stroke="#526eaf"
      stroke-width="3"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    ${dots}
    ${labels}
  `;
}

function renderRecentEntries() {
  const target = document.querySelector('#recent-entries');
  const recent = [...records]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 7);

  if (!recent.length) {
    target.innerHTML = '<p>No saved days yet. Add your first entry.</p>';
    return;
  }

  target.innerHTML = recent.map(record => `
    <div class="recent-row">
      <span>
        ${escapeText(record.date)} ·
        ${record.items.map(item => escapeText(item.name)).join(', ')}
      </span>
      <span>
        ${money(total(record.items))}
        <button data-edit="${escapeText(record.date)}">Edit</button>
      </span>
    </div>
  `).join('');
}

async function loadRecords() {
  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error('The server could not load entries.');
    }

    records = await response.json();
    renderDashboard();
  } catch (error) {
    console.error(error);
    alert('Could not load entries. Make sure the backend server is running.');
  }
}

document.querySelector('#dashboard-tab').addEventListener('click', () => {
  renderDashboard();
  showPage('dashboard');
});

document.querySelector('#entry-tab').addEventListener('click', () => {
  openEntry();
});

document.querySelector('#today-button').addEventListener('click', () => {
  openEntry();
});

document.querySelector('#add-row').addEventListener('click', () => {
  draftItems.push({ name: '', amount: '' });
  renderRows();
});

document.querySelector('#save-entry').addEventListener('click', saveEntry);

document.querySelector('#cancel-entry').addEventListener('click', () => {
  showPage('dashboard');
});

dateInput.addEventListener('change', () => {
  if (dateInput.value) {
    openEntry(dateInput.value);
  }
});

rowsElement.addEventListener('input', event => {
  const input = event.target;

  if (input.dataset.index === undefined) return;

  draftItems[Number(input.dataset.index)][input.dataset.field] = input.value;
  updateDailyTotal();
});

rowsElement.addEventListener('click', event => {
  const index = event.target.dataset.remove;

  if (index === undefined) return;

  draftItems.splice(Number(index), 1);
  renderRows();
});

document.querySelector('#recent-entries').addEventListener('click', event => {
  const date = event.target.dataset.edit;

  if (date) {
    openEntry(date);
  }
});

document.querySelectorAll('[data-period]').forEach(button => {
  button.addEventListener('click', () => {
    selectedPeriod = button.dataset.period;

    document.querySelectorAll('[data-period]').forEach(periodButton => {
      periodButton.classList.remove('active');
    });

    button.classList.add('active');
    renderDashboard();
  });
});

loadRecords();