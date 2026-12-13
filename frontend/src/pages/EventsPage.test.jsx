import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventsPage from './EventsPage';
import { fakeServices, renderWithProviders } from '../test/renderWithProviders';

const future = (days) => new Date(Date.now() + days * 86_400_000).toISOString();
const events = [
  { id: 'e1', code: 'JAZZ', name: 'Jazz Night', venue: 'Hall A', category: 'concert', dateTime: future(5), price: 300, seatsAvailable: 8 },
  { id: 'e2', code: 'TECH', name: 'Tech Talk', venue: 'Hall B', category: 'conference', dateTime: future(9), price: 0, seatsAvailable: 0 },
];
const user = { id: 'u1', name: 'Asha', role: 'user' };

describe('EventsPage', () => {
  it('lists upcoming events', async () => {
    const services = fakeServices({ eventsApi: { listPage: vi.fn().mockResolvedValue({ items: events, nextCursor: null, hasMore: false }) } });
    renderWithProviders(<EventsPage />, { services, user });

    expect(await screen.findByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
    expect(screen.getByText('Showing 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it('uses the search endpoint once filters are applied', async () => {
    const services = fakeServices({
      eventsApi: {
        listPage: vi.fn().mockResolvedValue({ items: events, nextCursor: null, hasMore: false }),
        searchPage: vi.fn().mockResolvedValue({ items: [events[1]], nextCursor: null, hasMore: false }),
      },
    });
    renderWithProviders(<EventsPage />, { services, user });

    await userEvent.type(await screen.findByLabelText('Event name'), 'tech');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(services.eventsApi.searchPage).toHaveBeenCalledWith({ q: 'tech' }, { cursor: null });
    expect(await screen.findByText('Matching events')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Jazz Night' })).not.toBeInTheDocument();
  });

  it('loads the next cursor page and returns to the previous page', async () => {
    const firstPage = { items: [events[0]], nextCursor: 'cursor-1', hasMore: true };
    const secondPage = { items: [events[1]], nextCursor: null, hasMore: false };
    const listPage = vi.fn()
      .mockResolvedValueOnce(firstPage)
      .mockResolvedValueOnce(secondPage)
      .mockResolvedValueOnce(firstPage);
    const services = fakeServices({ eventsApi: { listPage } });
    renderWithProviders(<EventsPage />, { services, user });

    await screen.findByRole('heading', { name: 'Jazz Night' });
    await userEvent.click(screen.getByRole('button', { name: 'Next events' }));
    expect(await screen.findByRole('heading', { name: 'Tech Talk' })).toBeInTheDocument();
    expect(listPage).toHaveBeenLastCalledWith({ cursor: 'cursor-1' });

    await userEvent.click(screen.getByRole('button', { name: 'Previous events' }));
    expect(await screen.findByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
  });

  it('books tickets, updates seats left and confirms', async () => {
    const services = fakeServices({
      eventsApi: {
        listPage: vi.fn().mockResolvedValue({ items: events, nextCursor: null, hasMore: false }),
        book: vi.fn().mockResolvedValue({ id: 'b1' }),
      },
    });
    renderWithProviders(<EventsPage />, { services, user });

    await userEvent.click(await screen.findByRole('button', { name: 'Book tickets for Jazz Night' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add a ticket' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    expect(services.eventsApi.book).toHaveBeenCalledWith('e1', 2);
    expect(await screen.findByText('6 seats left')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Booked 2 tickets for Jazz Night.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('explains an empty result and offers a retry on failure', async () => {
    const listPage = vi.fn()
      .mockRejectedValueOnce(new Error('Could not reach the server.'))
      .mockResolvedValue({ items: [], nextCursor: null, hasMore: false });
    renderWithProviders(<EventsPage />, { services: fakeServices({ eventsApi: { listPage } }), user });

    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Nothing scheduled yet')).toBeInTheDocument();
  });
});
