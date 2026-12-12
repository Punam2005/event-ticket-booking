/**
 * Inserts a handful of upcoming demo events (skips codes that already exist).
 *   npm run seed:demo
 */
require('dotenv').config();
const { loadConfig } = require('../src/config/env');
const { connectDatabase, disconnectDatabase } = require('../src/infrastructure/database');
const EventModel = require('../src/repositories/mongo/models/EventModel');

const daysFromNow = (days, hour) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const demoEvents = [
  { code: 'SUNBURN-26', name: 'Sunset Sessions Live', venue: 'Kalinga Stadium, Bhubaneswar', category: 'concert', dateTime: daysFromNow(10, 18), price: 1499, seatsAvailable: 250, description: 'An open-air evening of indie and electronic music.' },
  { code: 'DEVFEST-26', name: 'DevFest Odisha', venue: 'KIIT Convention Centre', category: 'conference', dateTime: daysFromNow(21, 9), price: 799, seatsAvailable: 400, description: 'Talks and workshops on web, cloud and AI.' },
  { code: 'T20-FINAL', name: 'Inter-City T20 Final', venue: 'Barabati Stadium, Cuttack', category: 'sports', dateTime: daysFromNow(14, 15), price: 499, seatsAvailable: 1200, description: 'The season decider under lights.' },
  { code: 'MACBETH-26', name: 'Macbeth (Odia adaptation)', venue: 'Rabindra Mandap', category: 'theatre', dateTime: daysFromNow(7, 19), price: 350, seatsAvailable: 4, description: 'A modern staging of the classic tragedy.' },
  { code: 'STANDUP-26', name: 'Laugh Riot Open Mic', venue: 'The Comedy Loft', category: 'comedy', dateTime: daysFromNow(3, 20), price: 299, seatsAvailable: 0, description: 'Sold out — add seats from the admin panel to test.' },
  { code: 'POTTERY-26', name: 'Weekend Pottery Workshop', venue: 'Kala Bhoomi Crafts Museum', category: 'workshop', dateTime: daysFromNow(5, 11), price: 1200, seatsAvailable: 20, description: 'Hands-on clay and wheel basics.' },
];

const run = async () => {
  await connectDatabase(loadConfig().mongoUri);
  for (const event of demoEvents) {
    await EventModel.updateOne({ code: event.code }, { $setOnInsert: event }, { upsert: true });
  }
  console.log(`Seeded ${demoEvents.length} demo events`);
};

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
