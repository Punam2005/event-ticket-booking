/**
 * Client-side mirrors of the server's booking rules, used only to shape the UI
 * (disable buttons, cap pickers). The server remains the source of truth.
 */
export const MAX_TICKETS_PER_ORDER = 10;

export const isSoldOut = (event) => event.seatsAvailable <= 0;

export const hasStarted = (event, now = new Date()) => new Date(event.dateTime).getTime() <= now.getTime();

/** @returns {'started' | 'sold-out' | null} why the event cannot be booked, if it can't. */
export const bookingBlockReason = (event, now = new Date()) => {
  if (hasStarted(event, now)) return 'started';
  if (isSoldOut(event)) return 'sold-out';
  return null;
};

export const maxTicketsFor = (event) => Math.min(event.seatsAvailable, MAX_TICKETS_PER_ORDER);
