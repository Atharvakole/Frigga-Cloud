require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');
const Monitor = require('./models/Monitor');
const { createMonitorScheduler } = require('./services/monitorScheduler');
const { configureEmailNotifications } = require('./services/emailNotificationService');

const port = process.env.PORT || 5000;

async function start() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is required');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  await Monitor.updateMany(
    { lastCheckedAt: null, currentStatus: 'HEALTHY' },
    { $set: { currentStatus: 'UNKNOWN' } }
  );
  const emailStatus = configureEmailNotifications();
  if (!emailStatus.enabled) {
    console.warn('SMTP is not configured; email notifications are disabled');
  }
  createMonitorScheduler().start();
  app.listen(port, () => console.log(`APIWatch backend listening on http://localhost:${port}`));
}

if (require.main === module) start().catch((error) => {
  console.error('Database connection failed:', error.message);
  process.exit(1);
});

module.exports = start;
