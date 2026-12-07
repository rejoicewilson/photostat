export function day(value = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(value);
}

export function stamp(value) {
  return new Date(value).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short',
  });
}

export const money = value => '₹' + (Number(value) || 0).toLocaleString('en-IN', {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});
const cents = value => Math.round(Number(value) * 100);
export const sum = rows => rows.reduce((total, row) => total + cents(row.amount), 0) / 100;

export function group(rows, key) {
  return Object.entries(rows.reduce((totals, row) => {
    totals[row[key]] = (totals[row[key]] || 0) + cents(row.amount);
    return totals;
  }, {})).map(([id, total]) => ({id, total: total / 100}));
}

export function dateLabel(value) {
  return new Date(value + 'T12:00:00+05:30').toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric',
  });
}

export const dateRange = filters => filters ? `${dateLabel(filters.start)} – ${dateLabel(filters.end)}` : '';
