/**
 * Global request logger middleware.
 * Captures the final HTTP status code and response time in milliseconds
 * when the response finishes.
 */
function requestLogger(req, res, next) {
  const startTime = process.hrtime.bigint();

  res.on('finish', () => {
    const durationNs = process.hrtime.bigint() - startTime;
    const durationMs = Number(durationNs / 1000000n);
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${durationMs} ms]`);
  });

  next();
}

module.exports = requestLogger;
