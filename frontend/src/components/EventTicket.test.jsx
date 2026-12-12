import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventTicket from './EventTicket';

const now = new Date('2030-01-01T10:00:00Z');
const baseEvent = {
  id: 'e1',
  code: 'JAZZ-24',
  name: 'Jazz by the Lake',
  venue: 'Rabindra Mandap',
  category: 'concert',
  dateTime: '2030-02-01T18:00:00Z',
  price: 350,
  seatsAvailable: 40,
};

const renderTicket = (overrides = {}, props = {}) =>
  render(<EventTicket event={{ ...baseEvent, ...overrides }} now={now} onBook={vi.fn()} {...props} />);

describe('EventTicket', () => {
  it('shows the event details', () => {
    renderTicket();

    expect(screen.getByRole('heading', { name: 'Jazz by the Lake' })).toBeInTheDocument();
    expect(screen.getByText('Rabindra Mandap')).toBeInTheDocument();
    expect(screen.getByText('₹350')).toBeInTheDocument();
    expect(screen.getByText('40 seats left')).toBeInTheDocument();
  });

  it('calls onBook with the event when "Book" is pressed', async () => {
    const onBook = vi.fn();
    renderTicket({}, { onBook });

    await userEvent.click(screen.getByRole('button', { name: /book tickets for jazz by the lake/i }));

    expect(onBook).toHaveBeenCalledWith(expect.objectContaining({ id: 'e1' }));
  });

  it('warns when only a few seats remain', () => {
    renderTicket({ seatsAvailable: 3 });
    expect(screen.getByText('Only 3 left')).toBeInTheDocument();
  });

  it('disables booking when the event is sold out', () => {
    renderTicket({ seatsAvailable: 0 });

    const button = screen.getByRole('button', { name: /sold out/i });
    expect(button).toBeDisabled();
  });

  it('disables booking when the event has already started', () => {
    renderTicket({ dateTime: '2029-12-31T10:00:00Z' });

    expect(screen.getByRole('button', { name: /already started/i })).toBeDisabled();
  });
});
