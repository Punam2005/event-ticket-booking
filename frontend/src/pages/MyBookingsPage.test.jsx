import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MyBookingsPage from './MyBookingsPage';
import { fakeServices, renderWithProviders } from '../test/renderWithProviders';

const booking = (overrides = {}) => ({
  id: 'b1',
  tickets: 2,
  totalPrice: 700,
  status: 'confirmed',
  cancellable: true,
  bookedAt: '2030-01-01T10:00:00Z',
  event: { code: 'JAZZ', name: 'Jazz by the Lake', venue: 'Rabindra Mandap', dateTime: '2030-02-01T18:00:00Z' },
  ...overrides,
});

const user = { id: 'u1', name: 'Asha', role: 'user' };

describe('MyBookingsPage', () => {
  it('lists bookings and only offers Cancel when allowed', async () => {
    const services = fakeServices({
      bookingsApi: {
        mine: vi.fn().mockResolvedValue([
          booking(),
          booking({ id: 'b2', status: 'cancelled', cancellable: false, event: { ...booking().event, name: 'Old Show' } }),
        ]),
      },
    });
    renderWithProviders(<MyBookingsPage />, { services, user });

    const active = await screen.findByRole('article', { name: /jazz by the lake/i });
    expect(within(active).getByText('2 tickets')).toBeInTheDocument();
    expect(within(active).getByText('₹700')).toBeInTheDocument();
    expect(within(active).getByRole('button', { name: 'Cancel booking' })).toBeInTheDocument();

    const cancelled = screen.getByRole('article', { name: /old show/i });
    expect(within(cancelled).getByText('Cancelled')).toBeInTheDocument();
    expect(within(cancelled).queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
  });

  it('asks for confirmation, cancels, and shows the new status', async () => {
    const services = fakeServices({
      bookingsApi: {
        mine: vi.fn().mockResolvedValue([booking()]),
        cancel: vi.fn().mockResolvedValue(booking({ status: 'cancelled', cancellable: false })),
      },
    });
    renderWithProviders(<MyBookingsPage />, { services, user });

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Yes, cancel booking' }));

    expect(services.bookingsApi.cancel).toHaveBeenCalledWith('b1');
    expect(await screen.findByText('Cancelled')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Booking cancelled. 2 tickets returned.');
  });

  it('invites the user to browse events when there are no bookings', async () => {
    renderWithProviders(<MyBookingsPage />, { user });

    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/');
  });
});
