const rupees = (fractionDigits) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });

const wholeRupees = rupees(0);
const exactRupees = rupees(2);

/** ₹1,49,999 for whole amounts, ₹249.50 when there are paise, "Free" for zero. */
export const formatPrice = (amount) => {
  if (amount === 0) return 'Free';
  return Number.isInteger(amount) ? wholeRupees.format(amount) : exactRupees.format(amount);
};

/** Pieces of a date laid out on the ticket stub. */
export const formatDateParts = (value, timeZone) => {
  const date = new Date(value);
  const part = (options) => new Intl.DateTimeFormat('en-IN', { timeZone, ...options }).format(date);
  return {
    day: part({ day: 'numeric' }),
    month: part({ month: 'short' }),
    weekday: part({ weekday: 'short' }),
    year: part({ year: 'numeric' }),
    time: part({ hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase(),
  };
};

/** A full, readable date and time, e.g. "Fri, 1 Feb 2030, 6:30 pm". */
export const formatDateTime = (value) =>
  new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

/** ISO string -> value for <input type="datetime-local"> in the user's time zone. */
export const toDateTimeLocal = (value) => {
  const date = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
