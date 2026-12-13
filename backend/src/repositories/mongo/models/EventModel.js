const { Schema, model, models } = require('mongoose');
const { EVENT_CATEGORIES } = require('../../../domain/constants');

const eventSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: EVENT_CATEGORIES },
    dateTime: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    // `min: 0` is a last line of defence; the atomic decrement already prevents negatives.
    seatsAvailable: { type: Number, required: true, min: 0 },
    description: { type: String, trim: true },
  },
  { timestamps: true },
);

eventSchema.index({ dateTime: 1, _id: 1 });

module.exports = models.Event || model('Event', eventSchema);
