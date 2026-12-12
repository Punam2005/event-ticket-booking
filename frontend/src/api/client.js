/** Error thrown for any non-2xx API response. */
export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

const NETWORK_MESSAGE = 'Could not reach the server. Check your connection and try again.';

const toQueryString = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.append(key, value);
  });
  const query = search.toString();
  return query ? `?${query}` : '';
};

/**
 * Small fetch wrapper: JSON in/out, bearer auth, consistent errors.
 * Dependencies are injected so it can be tested without a network.
 */
export const createApiClient = ({ baseUrl = '', getToken, onUnauthorized, fetchImpl = (...args) => fetch(...args) }) => {
  const request = async (method, path, { body, query } = {}) => {
    const token = getToken();
    const headers = { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) };

    let response;
    try {
      response = await fetchImpl(`${baseUrl}${path}${toQueryString(query)}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError(NETWORK_MESSAGE, 0);
    }

    if (response.status === 204) return null;
    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (response.status === 401 && onUnauthorized) onUnauthorized();
      const { message = 'Something went wrong', details } = payload.error ?? {};
      throw new ApiError(message, response.status, details);
    }
    return payload;
  };

  return {
    get: (path, query) => request('GET', path, { query }),
    post: (path, body) => request('POST', path, { body }),
    put: (path, body) => request('PUT', path, { body }),
    del: (path) => request('DELETE', path),
  };
};
