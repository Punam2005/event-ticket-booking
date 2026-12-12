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
    await bookingsApi.cancel('b');
    expect(client.post).toHaveBeenCalledWith('/api/bookings/b/cancel');
  });
});
