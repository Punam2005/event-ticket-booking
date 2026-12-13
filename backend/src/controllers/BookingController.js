/** HTTP adapter for booking use cases. */
class BookingController {
  constructor({ bookingService }) {
    this.bookingService = bookingService;
  }

  book = async (req, res) => {
    const booking = await this.bookingService.bookTickets({
      userId: req.user.id,
      eventId: req.validated.params.id,
      tickets: req.validated.body.tickets,
    });
    res.status(201).json({ booking });
  };

  listMine = async (req, res) => {
    const { limit, cursor } = req.validated.query;
    if (limit === undefined) return res.json({ bookings: await this.bookingService.listForUser(req.user.id) });
    const page = await this.bookingService.listForUserPage(req.user.id, { limit, cursor });
    return res.json({ bookings: page.items, nextCursor: page.nextCursor, hasMore: page.hasMore });
  };

  cancel = async (req, res) => {
    const booking = await this.bookingService.cancelBooking({
      userId: req.user.id,
      bookingId: req.validated.params.id,
    });
    res.json({ booking });
  };
}

module.exports = BookingController;
