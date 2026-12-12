import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminEventsPage from './AdminEventsPage';
import { ApiError } from '../api/client';
import { fakeServices, renderWithProviders } from '../test/renderWithProviders';

const event = {
  id: 'e1',
  code: 'JAZZ',
  name: 'Jazz Night',
  venue: 'Hall A',
  category: 'concert',
  dateTime: '2030-02-01T18:00:00.000Z',
  price: 300,
  seatsAvailable: 0,
};
const admin = { id: 'a1', name: 'Priya', role: 'admin' };

const setup = (eventsApi = {}) => {
  const services = fakeServices({ eventsApi: { list: vi.fn().mockResolvedValue([event]), ...eventsApi } });
  renderWithProviders(<AdminEventsPage />, { services, user: admin });
  return services.eventsApi;
};

describe('AdminEventsPage', () => {
  it('lists events with their seat status', async () => {
    setup();
    const row = (await screen.findByText('Jazz Night')).closest('tr');
    expect(within(row).getByText('Sold out')).toBeInTheDocument();
  });

  it('creates an event', async () => {
    const created = { ...event, id: 'e2', code: 'ROCK', name: 'Rock Night', dateTime: '2030-03-01T18:00:00.000Z', seatsAvailable: 10 };
    const api = setup({ create: vi.fn().mockResolvedValue(created) });

    await userEvent.click(await screen.findByRole('button', { name: 'New event' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText('Event code'), 'ROCK');
    await userEvent.type(within(dialog).getByLabelText('Name'), 'Rock Night');
    await userEvent.type(within(dialog).getByLabelText('Venue'), 'Hall');
    await userEvent.type(within(dialog).getByLabelText('Date and time'), '2030-03-01T18:00');
    await userEvent.type(within(dialog).getByLabelText('Ticket price (₹)'), '100');
    await userEvent.type(within(dialog).getByLabelText('Seats available'), '10');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create event' }));

    expect(api.create).toHaveBeenCalled();
    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Created Rock Night.');
  });

  it('edits an event', async () => {
    const api = setup({ update: vi.fn().mockResolvedValue({ ...event, name: 'Jazz Night Live' }) });

    await userEvent.click(await screen.findByRole('button', { name: 'Edit Jazz Night' }));
    const name = within(screen.getByRole('dialog')).getByLabelText('Name');
    await userEvent.clear(name);
    await userEvent.type(name, 'Jazz Night Live');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(api.update).toHaveBeenCalledWith('e1', expect.objectContaining({ name: 'Jazz Night Live' }));
    expect(await screen.findByText('Jazz Night Live')).toBeInTheDocument();
  });

  it('adds seats', async () => {
    const api = setup({ addSeats: vi.fn().mockResolvedValue({ ...event, seatsAvailable: 50 }) });

    await userEvent.click(await screen.findByRole('button', { name: 'Add seats to Jazz Night' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add seats' }));

    expect(api.addSeats).toHaveBeenCalledWith('e1', 50);
    expect(await screen.findByText('50 left')).toBeInTheDocument();
  });

  it('rejects an invalid seat count without calling the API', async () => {
    const api = setup({ addSeats: vi.fn() });

    await userEvent.click(await screen.findByRole('button', { name: 'Add seats to Jazz Night' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.clear(within(dialog).getByLabelText('Seats to add'));
    await userEvent.type(within(dialog).getByLabelText('Seats to add'), '0');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add seats' }));

    expect(api.addSeats).not.toHaveBeenCalled();
    expect(within(dialog).getByText('Enter a whole number of at least 1')).toBeInTheDocument();
  });

  it('deletes an event after confirmation', async () => {
    const api = setup({ remove: vi.fn().mockResolvedValue(null) });

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Jazz Night' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete event' }));

    expect(api.remove).toHaveBeenCalledWith('e1');
    expect(await screen.findByText('No upcoming events')).toBeInTheDocument();
  });

  it('keeps the dialog open with the reason when deletion is refused', async () => {
    setup({ remove: vi.fn().mockRejectedValue(new ApiError('Cannot delete an event with 2 active booking(s); cancel them first', 409)) });

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Jazz Night' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete event' }));

    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent('2 active booking(s)');
  });
});
