import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from './LoginPage';
import { fakeServices, renderWithProviders } from '../test/renderWithProviders';

describe('LoginPage', () => {
  beforeEach(() => localStorage.clear());

  it('logs in and goes to the events page', async () => {
    const services = fakeServices({
      authApi: { login: vi.fn().mockResolvedValue({ token: 't', user: { id: 'u', name: 'Asha', role: 'user' } }) },
    });
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login', services });

    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(services.authApi.login).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'secret123' });
    expect(await screen.findByTestId('location')).toHaveTextContent('/');
    expect(localStorage.getItem('seatline.token')).toBe('t');
  });

  it('shows the server message when credentials are wrong', async () => {
    const services = fakeServices({
      authApi: { login: vi.fn().mockRejectedValue(new Error('Invalid email or password')) },
    });
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login', services });

    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'nope');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('links to registration', () => {
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' });
    expect(screen.getByRole('link', { name: /create an account/i })).toHaveAttribute('href', '/register');
  });
});
