export function formatCurrency(amount: number | null | undefined, currency = 'PKR'): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return '0.00 ' + currency;
  }
  return `${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

export function formatOdometer(km: number | null | undefined): string {
  if (km === null || km === undefined || isNaN(km)) {
    return '0 km';
  }
  return `${km.toLocaleString()} km`;
}

export function formatDate(dateString: string | undefined, format = 'YYYY-MM-DD'): string {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;

    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');

    if (format === 'DD/MM/YYYY') {
      return `${dd}/${mm}/${yyyy}`;
    }
    if (format === 'MM/DD/YYYY') {
      return `${mm}/${dd}/${yyyy}`;
    }
    return `${yyyy}-${mm}-${dd}`;
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString: string | undefined): string {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateString;
  }
}
