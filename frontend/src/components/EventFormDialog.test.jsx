import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventFormDialog from './EventFormDialog';
import { ApiError } from '../api/client';

const fill = async (label, value) => {
  const input = screen.getByLabelText(label);
  await userEvent.clear(input);
  await userEvent.type(input, value);
};

describe('EventFormDialog', () => {
  it('submits a new event with typed numbers and an ISO date', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<EventFormDialog onSubmit={onSubmit} onClose={vi.fn()} />);

    await fill('Event code', 'rock-1');
    await fill('Name', 'Rock Night');
    await fill('Venue', 'Kalinga Stadium');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'concert');
    await fill('Date and time', '2030-02-01T18:30');
    await fill('Ticket price (₹)', '499.5');
    await fill('Seats available', '120');
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

    expect(onSubmit).toHaveBeenCalledWith({
      code: 'rock-1',
      name: 'Rock Night',
      venue: 'Kalinga Stadium',
      category: 'concert',
      dateTime: new Date('2030-02-01T18:30').toISOString(),
      price: 499.5,
      seatsAvailable: 120,
      description: '',
    });
  });

  it('pre-fills the form when editing and saves changes', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const event = {
      id: 'e1',
      code: 'JAZZ',
      name: 'Jazz',
      venue: 'Hall',
      category: 'concert',
      dateTime: '2030-02-01T12:00:00.000Z',
      price: 300,
      seatsAvailable: 50,
      description: 'Smooth',
    };
    render(<EventFormDialog event={event} onSubmit={onSubmit} onClose={vi.fn()} />);

    expect(screen.getByLabelText('Name')).toHaveValue('Jazz');
    await fill('Name', 'Jazz Night');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: 'Jazz Night', price: 300, code: 'JAZZ' }));
  });

  it('requires the mandatory fields before calling the API', async () => {
    const onSubmit = vi.fn();
    render(<EventFormDialog onSubmit={onSubmit} onClose={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Event code is required')).toBeInTheDocument();
    expect(screen.getByText('Seats must be a whole number of 0 or more')).toBeInTheDocument();
  });

  it('shows a duplicate-code error from the server next to the form', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError("Event code 'ROCK-1' already exists", 409));
    render(
      <EventFormDialog
        event={{ id: 'e1', code: 'ROCK-1', name: 'R', venue: 'V', category: 'concert', dateTime: '2030-02-01T12:00:00Z', price: 1, seatsAvailable: 1 }}
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent("Event code 'ROCK-1' already exists");
  });
});
