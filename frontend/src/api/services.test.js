import { createServices } from './services';

const fakeClient = () => ({
  get: vi.fn().mockResolvedValue({ events: ['e'], bookings: ['b'], user: { id: 'u' } }),
  post: vi.fn().mockResolvedValue({ event: { id: 'e' }, booking: { id: 'b' }, token: 't' }),
  put: vi.fn().mockResolvedValue({ event: { id: 'e', name: 'n' } }),
  del: vi.fn().mockResolvedValue(null),
});

describe('createServices', () => {
  it('maps each use case to the right endpoint and unwraps the payload', async () => {
    const client = fakeClient();
    const { authApi, eventsApi, bookingsApi } = createServices(client);

    await expect(authApi.me()).resolves.toEqual({ id: 'u' });
    await authApi.login({ email: 'a' });
    expect(client.post).toHaveBeenCalledWith('/api/auth/login', { email: 'a' });
    await authApi.register({ name: 'n' });
    expect(client.post).toHaveBeenCalledWith('/api/auth/register', { name: 'n' });

    await expect(eventsApi.list()).resolves.toEqual(['e']);
    await eventsApi.search({ q: 'x' });
    expect(client.get).toHaveBeenCalledWith('/api/events/search', { q: 'x' });
    client.get.mockResolvedValueOnce({ events: ['e1'], nextCursor: 'next', hasMore: true });
    await expect(eventsApi.listPage()).resolves.toEqual({ items: ['e1'], nextCursor: 'next', hasMore: true });
    expect(client.get).toHaveBeenLastCalledWith('/api/events', { limit: 12, cursor: undefined });
    client.get.mockResolvedValueOnce({ events: ['e2'], nextCursor: null, hasMore: false });
    await eventsApi.searchPage({ q: 'x' }, { cursor: 'cursor-1' });
    expect(client.get).toHaveBeenLastCalledWith('/api/events/search', { q: 'x', limit: 12, cursor: 'cursor-1' });
    await expect(eventsApi.create({ name: 'n' })).resolves.toEqual({ id: 'e' });
    await expect(eventsApi.update('e', { name: 'n' })).resolves.toEqual({ id: 'e', name: 'n' });
    expect(client.put).toHaveBeenCalledWith('/api/events/e', { name: 'n' });
    await eventsApi.remove('e');
    expect(client.del).toHaveBeenCalledWith('/api/events/e');
    await eventsApi.addSeats('e', 5);
    expect(client.post).toHaveBeenCalledWith('/api/events/e/add-seats', { seats: 5 });
    await expect(eventsApi.book('e', 2)).resolves.toEqual({ id: 'b' });
    expect(client.post).toHaveBeenCalledWith('/api/events/e/book', { tickets: 2 });

    await expect(bookingsApi.mine()).resolves.toEqual(['b']);
    client.get.mockResolvedValueOnce({ bookings: ['b1'], nextCursor: 'next', hasMore: true });
    await expect(bookingsApi.minePage()).resolves.toEqual({ items: ['b1'], nextCursor: 'next', hasMore: true });
    expect(client.get).toHaveBeenLastCalledWith('/api/bookings/me', { limit: 12, cursor: undefined });
    await bookingsApi.cancel('b');
    expect(client.post).toHaveBeenCalledWith('/api/bookings/b/cancel');
  });
});
