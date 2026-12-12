import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { ServicesProvider } from './context/ServicesContext';
import { ToastProvider } from './context/ToastContext';
import { fakeServices } from './test/renderWithProviders';

const renderApp = (route, services = fakeServices()) =>
  render(
    <ServicesProvider services={services}>
      <AuthProvider>
        <ToastProvider>
          <MemoryRouter initialEntries={[route]}>
            <App />
          </MemoryRouter>
        </ToastProvider>
      </AuthProvider>
    </ServicesProvider>,
  );

describe('App routing and session', () => {
  beforeEach(() => localStorage.clear());

  it('sends a visitor without a session to the login page', async () => {
    renderApp('/');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('restores a stored session and shows admin navigation to admins', async () => {
    localStorage.setItem('seatline.token', 'stored');
    const services = fakeServices({ authApi: { me: vi.fn().mockResolvedValue({ id: 'a', name: 'Priya', role: 'admin' }) } });
    renderApp('/', services);

    expect(await screen.findByRole('link', { name: 'Manage events' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /pick a night/i })).toBeInTheDocument();
  });

  it('discards an invalid stored token', async () => {
    localStorage.setItem('seatline.token', 'expired');
    const services = fakeServices({ authApi: { me: vi.fn().mockRejectedValue(new Error('Invalid or expired token')) } });
    renderApp('/bookings', services);

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(localStorage.getItem('seatline.token')).toBeNull();
  });

  it('logs out back to the login page', async () => {
    localStorage.setItem('seatline.token', 'stored');
    const services = fakeServices({ authApi: { me: vi.fn().mockResolvedValue({ id: 'u', name: 'Asha', role: 'user' }) } });
    renderApp('/', services);

    expect(screen.queryByRole('link', { name: 'Manage events' })).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(localStorage.getItem('seatline.token')).toBeNull();
  });

  it('keeps logged-in users away from the login form and shows a 404 for unknown pages', async () => {
    localStorage.setItem('seatline.token', 'stored');
    const services = fakeServices({ authApi: { me: vi.fn().mockResolvedValue({ id: 'u', name: 'Asha', role: 'user' }) } });
    renderApp('/nowhere', services);

    expect(await screen.findByText("This page doesn't exist")).toBeInTheDocument();
  });
});
