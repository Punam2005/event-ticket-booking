const { ValidationError } = require('../domain/errors');

const encodeCursor = (item, dateField) =>
  Buffer.from(JSON.stringify({ date: item[dateField].toISOString(), id: item.id })).toString('base64url');

const decodeCursor = (value) => {
  if (!value) return null;

  try {
    const parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
    const date = new Date(parsed.date);
    if (
      typeof parsed.id !== 'string' ||
      parsed.id.length === 0 ||
      typeof parsed.date !== 'string' ||
      Number.isNaN(date.getTime()) ||
      date.toISOString() !== parsed.date
    ) {
      throw new Error('Invalid cursor payload');
    }
    return { date, id: parsed.id };
  } catch {
    throw new ValidationError('Invalid pagination cursor');
  }
};

const toPage = (items, limit, dateField) => {
  const hasMore = items.length > limit;
  const pageItems = items.slice(0, limit);
  return {
    items: pageItems,
    hasMore,
    nextCursor: hasMore ? encodeCursor(pageItems[pageItems.length - 1], dateField) : null,
  };
};

module.exports = { decodeCursor, toPage };
