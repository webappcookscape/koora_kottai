const app = require('./app');
const config = require('./config/env');
const { releaseExpiredHolds } = require('./services/availabilityService');

const server = app.listen(config.port, () => {
  console.log(`Koorakottai API server running on http://localhost:${config.port}`);
  console.log(`Timezone: ${config.timezone} | Payment Mode: ${config.paymentMode}`);
});

// Periodic cleanup of expired temporary slot holds (every 2 minutes)
const holdCleanupTimer = setInterval(async () => {
  try {
    const released = await releaseExpiredHolds();
    if (released > 0) {
      console.log(`[HOLD CLEANUP] Released ${released} expired temporary reservation(s).`);
    }
  } catch (err) {
    // Silent if DB isn't connected yet during startup
    if (config.nodeEnv === 'development') {
      console.warn('[HOLD CLEANUP] Skipped:', err.message.split('\n')[0]);
    }
  }
}, 2 * 60 * 1000);

function shutdown() {
  clearInterval(holdCleanupTimer);
  server.close(() => {
    console.log('Server shut down gracefully.');
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
