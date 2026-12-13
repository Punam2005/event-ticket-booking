import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ServicesProvider } from '../context/ServicesContext';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';

/** Shows the current path so tests can assert on navigation. */
export const LocationProbe = () => <p data-testid="location">{useLocation().pathname}</p>;

export const fakeServices = (overrides = {}) => ({
  authApi: { login: vi.fn(), register: vi.fn(), me: vi.fn(), ...overrides.authApi },
  eventsApi: {
    list: vi.fn().mockResolvedValue([]),
    search: vi.fn().mockResolvedValue([]),
    listPage: vi.fn().mockResolvedValue({ items: [], nextCursor: null, hasMore: false }),
    searchPage: vi.fn().mockResolvedValue({ items: [], nextCursor: null, hasMore: false }),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    addSeats: vi.fn(),
    book: vi.fn(),
    ...overrides.eventsApi,
  },
  bookingsApi: {
    mine: vi.fn().mockResolvedValue([]),
    minePage: vi.fn().mockResolvedValue({ items: [], nextCursor: null, hasMore: false }),
    cancel: vi.fn(),
    ...overrides.bookingsApi,
  },
});

/**
 * Renders `ui` at `route` inside every app provider, with injected fake services.
 * `extraRoutes` lets a test mount destination pages for navigation checks.
 */
export const renderWithProviders = (
  ui,
  { route = '/', path = '/', services = fakeServices(), user = null, extraRoutes = null } = {},
) => {
  const result = render(
    <ServicesProvider services={services}>
      <AuthProvider initialUser={user}>
        <ToastProvider>
          <MemoryRouter initialEntries={[route]}>
            <Routes>
              <Route path={path} element={ui} />
              {extraRoutes}
              <Route path="*" element={<LocationProbe />} />
            </Routes>
          </MemoryRouter>
        </ToastProvider>
      </AuthProvider>
    </ServicesProvider>,
  );
  return { ...result, services };
};
