import { ApiError, createApiClient } from './client';

const jsonResponse = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

describe('api client', () => {
  it('sends JSON with the bearer token and returns the parsed body', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(200, { events: [] }));
    const api = createApiClient({ baseUrl: 'https://api.test', getToken: () => 'tok', fetchImpl });

    const body = await api.post('/api/events', { name: 'x' });

    expect(body).toEqual({ events: [] });
    expect(fetchImpl).toHaveBeenCalledWith('https://api.test/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ name: 'x' }),
    });
  });

  it('omits the auth header when logged out and encodes query params', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(200, {}));
    const api = createApiClient({ getToken: () => null, fetchImpl });

    await api.get('/api/events/search', { q: 'jazz night', category: '', minPrice: 10 });

    expect(fetchImpl).toHaveBeenCalledWith('/api/events/search?q=jazz+night&minPrice=10', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: undefined,
    });
  });

  it('returns null for 204 responses', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, status: 204, json: async () => { throw new Error('no body'); } });
    const api = createApiClient({ getToken: () => 't', fetchImpl });

    await expect(api.del('/api/events/1')).resolves.toBeNull();
  });

  it('throws an ApiError carrying the server message, status and field details', async () => {
    const details = [{ field: 'tickets', message: 'too many' }];
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(422, { error: { message: 'Only 2 seat(s) available', details } }));
    const api = createApiClient({ getToken: () => 't', fetchImpl });

    const error = await api.post('/x', {}).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ message: 'Only 2 seat(s) available', status: 422, details });
  });

  it('notifies the app when the session is no longer valid (401)', async () => {
    const onUnauthorized = vi.fn();
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(401, { error: { message: 'Invalid or expired token' } }));
    const api = createApiClient({ getToken: () => 't', fetchImpl, onUnauthorized });

    await expect(api.get('/api/events')).rejects.toThrow('Invalid or expired token');
    expect(onUnauthorized).toHaveBeenCalled();
  });

  it('reports network failures in plain language', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const api = createApiClient({ getToken: () => null, fetchImpl });

    await expect(api.get('/api/events')).rejects.toThrow('Could not reach the server. Check your connection and try again.');
  });
});
