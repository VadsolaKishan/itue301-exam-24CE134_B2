const appointmentEvents = require('../events/appointmentEvents');

/**
 * Simulates an asynchronous 2-second SMS reminder dispatch without
 * blocking the HTTP response of POST /api/v1/appointments.
 */
function registerReminderListener() {
  if (appointmentEvents.listenerCount('appointment-booked') > 0) {
    return;
  }

  appointmentEvents.on('appointment-booked', async (payload) => {
    try {
      const { appointmentNo, doctorName, date, timeSlot } = payload || {};
      const dateStr =
        date instanceof Date ? date.toISOString().slice(0, 10) : String(date);

      console.log(
        `[REMINDER] start ${new Date().toISOString()} | appointment=${appointmentNo} doctor="${doctorName}" date=${dateStr} slot=${timeSlot}`
      );

      // Simulate SMS gateway latency (2 seconds)
      await new Promise((resolve) => setTimeout(resolve, 2000));

      console.log(
        `[REMINDER] done ${new Date().toISOString()} | SMS reminder sent for ${appointmentNo}`
      );
    } catch (err) {
      console.error('[REMINDER] error dispatching reminder:', err.message);
    }
  });
}

registerReminderListener();

module.exports = registerReminderListener;
