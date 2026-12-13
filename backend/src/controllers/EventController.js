/** HTTP adapter for event catalogue use cases. */
class EventController {
  constructor({ eventService }) {
    this.eventService = eventService;
  }

  create = async (req, res) => {
    const event = await this.eventService.createEvent(req.validated.body);
    res.status(201).json({ event });
  };

  listUpcoming = async (req, res) => {
    const { limit, cursor } = req.validated.query;
    if (limit === undefined) return res.json({ events: await this.eventService.listUpcoming() });
    const page = await this.eventService.listUpcomingPage({ limit, cursor });
    return res.json({ events: page.items, nextCursor: page.nextCursor, hasMore: page.hasMore });
  };

  search = async (req, res) => {
    const { limit } = req.validated.query;
    if (limit === undefined) return res.json({ events: await this.eventService.search(req.validated.query) });
    const page = await this.eventService.searchPage(req.validated.query);
    return res.json({ events: page.items, nextCursor: page.nextCursor, hasMore: page.hasMore });
  };

  getById = async (req, res) => {
    res.json({ event: await this.eventService.getEvent(req.validated.params.id) });
  };

  update = async (req, res) => {
    const event = await this.eventService.updateEvent(req.validated.params.id, req.validated.body);
    res.json({ event });
  };

  remove = async (req, res) => {
    await this.eventService.deleteEvent(req.validated.params.id);
    res.status(204).end();
  };

  addSeats = async (req, res) => {
    const event = await this.eventService.addSeats(req.validated.params.id, req.validated.body.seats);
    res.json({ event });
  };
}

module.exports = EventController;
