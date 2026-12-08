// Consistent MediSlot status pill colour mapping
export const STATUS_COLOUR_MAP = {
  booked: {
    backgroundColor: '#eff6ff',
    color: '#1d4ed8',
    borderColor: '#bfdbfe',
  },
  'checked-in': {
    backgroundColor: '#e8f6f2',
    color: '#087568',
    borderColor: '#b6e3d8',
  },
  'in-consultation': {
    backgroundColor: '#fff7ed',
    color: '#c2410c',
    borderColor: '#fed7aa',
  },
  completed: {
    backgroundColor: '#f0fdf4',
    color: '#166534',
    borderColor: '#bbf7d0',
  },
  cancelled: {
    backgroundColor: '#f1f5f9',
    color: '#475569',
    borderColor: '#cbd5e1',
  },
};

/**
 * Formats an ISO/Date value as DD/MM/YYYY using UTC components so midnight UTC
 * appointment dates never shift across local timezones.
 */
export function formatDateDDMMYYYY(rawDate) {
  if (!rawDate) return '-';
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return '-';
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}
