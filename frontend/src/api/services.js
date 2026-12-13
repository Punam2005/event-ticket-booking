import { createApiClient } from './client';
import { session } from '../lib/session';
import { PAGE_SIZE } from '../lib/pagination';

const pageResult = (response, key) => ({
  items: response[key],
  nextCursor: response.nextCursor,
  hasMore: response.hasMore,
});

/**
 * Resource-specific API functions. Pages depend on these shapes (via
 * ServicesContext), not on fetch, so tests can inject fakes.
 */
export const createServices = (client) => ({
  authApi: {
    login: (credentials) => client.post('/api/auth/login', credentials),
    register: (details) => client.post('/api/auth/register', details),
    me: () => client.get('/api/auth/me').then((r) => r.user),
  },
  eventsApi: {
    list: () => client.get('/api/events').then((r) => r.events),
    search: (criteria) => client.get('/api/events/search', criteria).then((r) => r.events),
    listPage: ({ cursor, limit = PAGE_SIZE } = {}) =>
      client.get('/api/events', { limit, cursor }).then((r) => pageResult(r, 'events')),
    searchPage: (criteria, { cursor, limit = PAGE_SIZE } = {}) =>
      client.get('/api/events/search', { ...criteria, limit, cursor }).then((r) => pageResult(r, 'events')),
    create: (event) => client.post('/api/events', event).then((r) => r.event),
    update: (id, changes) => client.put(`/api/events/${id}`, changes).then((r) => r.event),
    remove: (id) => client.del(`/api/events/${id}`),
    addSeats: (id, seats) => client.post(`/api/events/${id}/add-seats`, { seats }).then((r) => r.event),
    book: (id, tickets) => client.post(`/api/events/${id}/book`, { tickets }).then((r) => r.booking),
  },
  bookingsApi: {
    mine: () => client.get('/api/bookings/me').then((r) => r.bookings),
    minePage: ({ cursor, limit = PAGE_SIZE } = {}) =>
      client.get('/api/bookings/me', { limit, cursor }).then((r) => pageResult(r, 'bookings')),
    cancel: (id) => client.post(`/api/bookings/${id}/cancel`).then((r) => r.booking),
  },
});

/** Services wired to the real backend. */
export const createDefaultServices = ({ onUnauthorized } = {}) =>
  createServices(
    createApiClient({
      baseUrl: import.meta.env.VITE_API_URL ?? '',
      getToken: session.getToken,
      onUnauthorized,
    }),
  );
