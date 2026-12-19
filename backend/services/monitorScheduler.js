const Monitor = require('../models/Monitor');
const { runCheck } = require('./healthCheckService');

const schedulerIntervalMs = 15000;
const maxChecksPerBatch = 5;

function createMonitorScheduler({
  monitorModel = Monitor,
  checkMonitor = runCheck,
  logger = console,
  intervalMs = schedulerIntervalMs,
  now = () => new Date()
} = {}) {
  let running = false;
  let timer;

  async function runOnce() {
    if (running) return;
    running = true;
    try {
      const currentTime = now();
      const dueMonitors = await monitorModel.find({
        isActive: true,
        $or: [{ nextCheckAt: null }, { nextCheckAt: { $lte: currentTime } }]
      }).sort({ nextCheckAt: 1 }).limit(maxChecksPerBatch);

      const claimedMonitors = [];
      for (const monitor of dueMonitors) {
        const intervalMinutes = monitor.monitoringIntervalMinutes || 5;
        const nextCheckAt = new Date(currentTime.getTime() + intervalMinutes * 60 * 1000);
        const claimed = await monitorModel.findOneAndUpdate(
          {
            _id: monitor._id,
            isActive: true,
            nextCheckAt: monitor.nextCheckAt || null
          },
          { $set: { nextCheckAt } },
          { returnDocument: 'after' }
        );
        if (claimed) claimedMonitors.push(claimed);
      }

      await Promise.all(claimedMonitors.map(async (monitor) => {
        try {
          await checkMonitor(monitor);
        } catch (error) {
          logger.error(`Scheduled check failed for monitor ${monitor._id}: ${error.message}`);
        }
      }));
    } catch (error) {
      logger.error(`Monitoring scheduler failed: ${error.message}`);
    } finally {
      running = false;
    }
  }

  function start() {
    if (timer) return () => clearInterval(timer);
    void runOnce();
    timer = setInterval(() => { void runOnce(); }, intervalMs);
    timer.unref?.();
    return () => {
      clearInterval(timer);
      timer = undefined;
    };
  }

  return { runOnce, start };
}

module.exports = { createMonitorScheduler };
