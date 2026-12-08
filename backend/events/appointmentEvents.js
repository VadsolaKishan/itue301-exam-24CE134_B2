const EventEmitter = require('events');

/**
 * Custom EventEmitter for asynchronous appointment lifecycle events.
 * Exported as a single shared instance across the Express process.
 */
class AppointmentEmitter extends EventEmitter {}

const appointmentEvents = new AppointmentEmitter();

module.exports = appointmentEvents;
