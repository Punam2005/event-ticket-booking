import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BookingDialog from './BookingDialog';

const event = {
  id: 'e1',
  name: 'Tech Summit',
  venue: 'Convention Centre',
  dateTime: '2030-02-01T09:00:00Z',
  price: 1200,
  seatsAvailable: 3,
};

const setup = (onConfirm = vi.fn().mockResolvedValue(undefined)) => {
  const onClose = vi.fn();
  render(<BookingDialog event={event} onConfirm={onConfirm} onClose={onClose} />);
  return { onConfirm, onClose };
};

describe('BookingDialog', () => {
  it('starts at one ticket and shows the total', () => {
    setup();

    expect(screen.getByLabelText('Number of tickets')).toHaveValue(1);
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹1,200');
  });

  it('updates the total as tickets are added, up to the seats available', async () => {
    setup();
    const add = screen.getByRole('button', { name: 'Add a ticket' });

    await userEvent.click(add);
    await userEvent.click(add);

    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹3,600');
    expect(add).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Remove a ticket' })).toBeEnabled();
  });

  it('rejects a typed count above the seats available', async () => {
    setup();
    const input = screen.getByLabelText('Number of tickets');

    await userEvent.clear(input);
    await userEvent.type(input, '5');

    expect(screen.getByRole('alert')).toHaveTextContent('Only 3 seats are available');
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
  });

  it('confirms the chosen number of tickets', async () => {
    const { onConfirm } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(onConfirm).toHaveBeenCalledWith(2);
  });

  it('shows the server error if booking fails', async () => {
    setup(vi.fn().mockRejectedValue(new Error('Only 1 seat(s) available for this event')));

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat(s) available for this event');
  });

  it('closes on cancel', async () => {
    const { onClose } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
  });
});
