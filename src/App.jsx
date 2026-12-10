import { useEffect, useState } from 'react';
import './App.css';

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const money = value =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(value || 0);

export default function App() {
  const [entries, setEntries] = useState(() =>
    JSON.parse(localStorage.getItem('nakshatra-entries') || '[]')
  );
  const [page, setPage] = useState('dashboard');
  const [period, setPeriod] = useState('month');
  const [selectedDate, setSelectedDate] = useState(today());
  const [business, setBusiness] = useState('');
  const [expenses, setExpenses] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    localStorage.setItem('nakshatra-entries', JSON.stringify(entries));
  }, [entries]);

  const savedForDate = entries.find(entry => entry.date === selectedDate);

  useEffect(() => {
    setBusiness(savedForDate?.business ?? '');
    setExpenses(savedForDate?.expenses ?? '');
    setNotes(savedForDate?.notes ?? '');
  }, [selectedDate, entries]);

  function saveEntry(event) {
    event.preventDefault();

    const newEntry = {
      date: selectedDate,
      business: Number(business) || 0,
      expenses: Number(expenses) || 0,
      notes
    };

    setEntries(current => [
      ...current.filter(entry => entry.date !== selectedDate),
      newEntry
    ].sort((a, b) => b.date.localeCompare(a.date)));

    setPage('dashboard');
  }

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));

  const visibleEntries = entries.filter(entry => {
    const date = new Date(`${entry.date}T00:00:00`);
    return period === 'month'
      ? date >= monthStart && date <= now
      : date >= monday && date <= now;
  });

  const totalBusiness = visibleEntries.reduce((sum, entry) => sum + entry.business, 0);
  const totalExpenses = visibleEntries.reduce((sum, entry) => sum + entry.expenses, 0);
  const profit = totalBusiness - totalExpenses;

  const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const entry = entries.find(item => item.date === key);
    return {
      label: date.toLocaleDateString('en-IN', { weekday: 'short' }),
      business: entry?.business ?? 0
    };
  });

  const highestBar = Math.max(...lastSevenDays.map(day => day.business), 1);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-mark">N</div>
        <div className="brand-name">NAKSHATRA<span>HOTEL MANAGEMENT</span></div>

        <p className="nav-label">MENU</p>
        <button className={page === 'dashboard' ? 'nav-item active' : 'nav-item'} onClick={() => setPage('dashboard')}>
          <span>▦</span> Dashboard
        </button>
        <button className={page === 'entry' ? 'nav-item active' : 'nav-item'} onClick={() => setPage('entry')}>
          <span>＋</span> Daily entry
        </button>

        <div className="sidebar-bottom">Daily records, made simple.</div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <p className="eyebrow">NAKSHATRA HOTEL</p>
            <h1>{page === 'dashboard' ? 'Business overview' : 'Daily business entry'}</h1>
          </div>
          <button className="primary-button" onClick={() => {
            setSelectedDate(today());
            setPage('entry');
          }}>＋ Add today’s entry</button>
        </header>

        {page === 'entry' ? (
          <section className="panel entry-panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">DAILY RECORD</p>
                <h2>{savedForDate ? 'Edit this day’s entry' : 'Enter today’s business'}</h2>
              </div>
              {savedForDate && <span className="saved-badge">Saved entry</span>}
            </div>

            <form onSubmit={saveEntry}>
              <label htmlFor="entry-date">Business date</label>
              <input id="entry-date" type="date" value={selectedDate} onChange={event => setSelectedDate(event.target.value)} required />

              <div className="form-grid">
                <div>
                  <label htmlFor="business">Total business (₹)</label>
                  <input id="business" type="number" min="0" step="1" value={business} onChange={event => setBusiness(event.target.value)} placeholder="For example, 25000" required />
                </div>
                <div>
                  <label htmlFor="expenses">Total expenses (₹)</label>
                  <input id="expenses" type="number" min="0" step="1" value={expenses} onChange={event => setExpenses(event.target.value)} placeholder="For example, 8000" required />
                </div>
              </div>

              <label htmlFor="notes">Notes <span className="optional">(optional)</span></label>
              <textarea id="notes" value={notes} onChange={event => setNotes(event.target.value)} placeholder="Add a note about this day…" rows="4" />

              <div className="form-actions">
                <button type="button" className="secondary-button" onClick={() => setPage('dashboard')}>Cancel</button>
                <button type="submit" className="primary-button">Save daily entry</button>
              </div>
            </form>
          </section>
        ) : (
          <>
            <section className="welcome-row">
              <div>
                <h2>Your hotel, at a glance</h2>
                <p>Review business and expenses for the selected period.</p>
              </div>
              <div className="period-switch">
                <button className={period === 'week' ? 'selected' : ''} onClick={() => setPeriod('week')}>This week</button>
                <button className={period === 'month' ? 'selected' : ''} onClick={() => setPeriod('month')}>This month</button>
              </div>
            </section>

            <section className="stats-grid">
              <article className="stat-card">
                <p>Total business</p><span className="stat-icon blue">↗</span>
                <strong>{money(totalBusiness)}</strong><small>Income for this {period}</small>
              </article>
              <article className="stat-card">
                <p>Total expenses</p><span className="stat-icon orange">↘</span>
                <strong>{money(totalExpenses)}</strong><small>Expenses for this {period}</small>
              </article>
              <article className="stat-card">
                <p>Net profit</p><span className="stat-icon green">₹</span>
                <strong>{money(profit)}</strong><small>Business minus expenses</small>
              </article>
              <article className="stat-card">
                <p>Days recorded</p><span className="stat-icon purple">▤</span>
                <strong>{visibleEntries.length}</strong><small>Daily entries this {period}</small>
              </article>
            </section>

            <section className="content-grid">
              <article className="panel chart-panel">
                <div className="section-heading">
                  <div><h2>Business trend</h2><p>Daily business for the last 7 days</p></div>
                </div>
                <div className="chart">
                  {lastSevenDays.map(day => (
                    <div className="bar-column" key={day.label}>
                      <span className="bar-value">{day.business ? `${Math.round(day.business / 1000)}k` : ''}</span>
                      <div className="bar-track">
                        <div className="bar" style={{ height: `${Math.max((day.business / highestBar) * 100, day.business ? 8 : 0)}%` }} />
                      </div>
                      <span className="bar-label">{day.label}</span>
                    </div>
                  ))}
                </div>
              </article>

              <article className="panel recent-panel">
                <div className="section-heading">
                  <div><h2>Recent entries</h2><p>Your latest daily records</p></div>
                  <button className="text-button" onClick={() => setPage('entry')}>Add entry</button>
                </div>
                {entries.length === 0 ? (
                  <div className="empty-state"><span>▤</span><p>No entries yet</p><small>Add your first business day to see it here.</small></div>
                ) : (
                  <div className="entry-list">
                    {entries.slice(0, 5).map(entry => (
                      <button className="entry-row" key={entry.date} onClick={() => {
                        setSelectedDate(entry.date);
                        setPage('entry');
                      }}>
                        <span className="entry-date">{new Date(`${entry.date}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>
                        <span className="entry-numbers"><strong>{money(entry.business)}</strong><small>Expenses {money(entry.expenses)}</small></span>
                        <span className="edit-arrow">›</span>
                      </button>
                    ))}
                  </div>
                )}
              </article>
            </section>
          </>
        )}
      </main>
    </div>
  );
}