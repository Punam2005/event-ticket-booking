import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RegisterPage from './RegisterPage';
import { ApiError } from '../api/client';
import { fakeServices, renderWithProviders } from '../test/renderWithProviders';

const fillAndSubmit = async (password = 'secret123') => {
  await userEvent.type(screen.getByLabelText('Full name'), 'Asha Rao');
  await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
  await userEvent.type(screen.getByLabelText('Password'), password);
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
};

describe('RegisterPage', () => {
  beforeEach(() => localStorage.clear());

  it('creates the account and signs the user in', async () => {
    const services = fakeServices({
      authApi: { register: vi.fn().mockResolvedValue({ token: 'new', user: { id: 'u', role: 'user', name: 'Asha Rao' } }) },
    });
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register', services });

    await fillAndSubmit();

    expect(services.authApi.register).toHaveBeenCalledWith({ name: 'Asha Rao', email: 'asha@example.com', password: 'secret123' });
    expect(await screen.findByTestId('location')).toHaveTextContent('/');
  });

  it('checks password length before calling the API', async () => {
    const services = fakeServices();
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register', services });

    await fillAndSubmit('short');

    expect(services.authApi.register).not.toHaveBeenCalled();
    expect(screen.getByText('Use at least 8 characters')).toBeInTheDocument();
  });

  it('shows field errors returned by the API', async () => {
    const services = fakeServices({
      authApi: {
        register: vi.fn().mockRejectedValue(new ApiError('Validation failed', 400, [{ field: 'email', message: 'Must be a valid email address' }])),
      },
    });
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register', services });

    await fillAndSubmit();

    expect(await screen.findByText('Must be a valid email address')).toBeInTheDocument();
  });

  it('shows a conflict message for an existing email', async () => {
    const services = fakeServices({
      authApi: { register: vi.fn().mockRejectedValue(new ApiError('An account with this email already exists', 409)) },
    });
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register', services });

    await fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent('An account with this email already exists');
  });
});
