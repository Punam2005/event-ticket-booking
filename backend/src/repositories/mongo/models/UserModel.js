const { Schema, model, models } = require('mongoose');
const { ROLES } = require('../../../domain/constants');

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.USER },
  },
  { timestamps: true },
);

module.exports = models.User || model('User', userSchema);
