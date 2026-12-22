// CPCB (India) AQI categories -> Tailwind badge classes.
// Variant 'soft' is used on the live card, 'badge' in the history table.
const STYLES = {
  'good':         { soft: 'bg-emerald-50 text-emerald-600 border-emerald-200', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  'satisfactory': { soft: 'bg-lime-50 text-lime-700 border-lime-200',          badge: 'bg-lime-100 text-lime-800 border-lime-200' },
  'moderate':     { soft: 'bg-yellow-50 text-yellow-600 border-yellow-200',    badge: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  'poor':         { soft: 'bg-orange-50 text-orange-600 border-orange-200',    badge: 'bg-orange-100 text-orange-800 border-orange-200' },
  'very poor':    { soft: 'bg-red-50 text-red-600 border-red-200',             badge: 'bg-red-100 text-red-800 border-red-200' },
  'severe':       { soft: 'bg-rose-50 text-rose-800 border-rose-200',          badge: 'bg-rose-100 text-rose-900 border-rose-200' },
};

const FALLBACK = {
  soft: 'bg-gray-100 text-gray-600 border-gray-200',
  badge: 'bg-gray-100 text-gray-800 border-gray-200',
};

export function getAqiColor(category, variant = 'soft') {
  const style = category ? STYLES[category.trim().toLowerCase()] : null;
  return (style || FALLBACK)[variant];
}
