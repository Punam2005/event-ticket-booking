const { Schema, model, models } = require('mongoose');
const { BOOKING_STATUS, EVENT_CATEGORIES } = require('../../../domain/constants');

/** Copy of the event at booking time, so history survives later edits. */
const eventSnapshotSchema = new Schema(
  {
    code: String,
    name: String,
    venue: String,
    category: { type: String, enum: EVENT_CATEGORIES },
    dateTime: Date,
  },
  { _id: false },
);

const bookingSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    tickets: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    status: { type: String, enum: Object.values(BOOKING_STATUS), required: true },
    bookedAt: { type: Date, required: true },
    cancelledAt: { type: Date },
    event: { type: eventSnapshotSchema, required: true },
  },
  { timestamps: true },
);

bookingSchema.index({ userId: 1, bookedAt: -1, _id: -1 });

module.exports = models.Booking || model('Booking', bookingSchema);
