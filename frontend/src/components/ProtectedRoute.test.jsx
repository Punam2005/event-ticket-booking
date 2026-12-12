import { screen } from '@testing-library/react';
import ProtectedRoute from './ProtectedRoute';
import { renderWithProviders } from '../test/renderWithProviders';

describe('ProtectedRoute', () => {
  beforeEach(() => localStorage.clear());

  it('sends logged-out visitors to the login page', async () => {
    renderWithProviders(
      <ProtectedRoute>
        <p>secret</p>
      </ProtectedRoute>,
      { route: '/bookings', path: '/bookings' },
    );

    expect(await screen.findByTestId('location')).toHaveTextContent('/login');
    expect(screen.queryByText('secret')).not.toBeInTheDocument();
  });

  it('renders children for a logged-in user', () => {
    renderWithProviders(
      <ProtectedRoute>
        <p>secret</p>
      </ProtectedRoute>,
      { user: { id: 'u', role: 'user' } },
    );

    expect(screen.getByText('secret')).toBeInTheDocument();
  });

  it('keeps non-admins out of admin pages', async () => {
    renderWithProviders(
      <ProtectedRoute adminOnly>
        <p>admin area</p>
      </ProtectedRoute>,
      { route: '/admin', path: '/admin', user: { id: 'u', role: 'user' } },
    );

    expect(await screen.findByTestId('location')).toHaveTextContent('/');
    expect(screen.queryByText('admin area')).not.toBeInTheDocument();
  });

  it('lets admins into admin pages', () => {
    renderWithProviders(
      <ProtectedRoute adminOnly>
        <p>admin area</p>
      </ProtectedRoute>,
      { user: { id: 'a', role: 'admin' } },
    );

    expect(screen.getByText('admin area')).toBeInTheDocument();
  });
});
