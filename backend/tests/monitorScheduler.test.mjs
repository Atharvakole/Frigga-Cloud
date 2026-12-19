import { createRequire } from 'node:module';
import { describe, it, expect, vi } from 'vitest';

const require = createRequire(import.meta.url);
const { createMonitorScheduler } = require('../services/monitorScheduler');

describe('monitor scheduler', () => {
  it('claims due active monitors and schedules health checks', async () => {
    const now = new Date('2026-12-19T10:00:00.000Z');
    const monitor = { _id: 'monitor-id', nextCheckAt: null, monitoringIntervalMinutes: 5 };
    const query = {
      sort: vi.fn().mockReturnThis(),
      limit: vi.fn(async () => [monitor])
    };
    const monitorModel = {
      find: vi.fn(() => query),
      findOneAndUpdate: vi.fn(async (filter, update) => ({
        ...monitor,
        nextCheckAt: update.$set.nextCheckAt
      }))
    };
    const checkMonitor = vi.fn();
    const scheduler = createMonitorScheduler({ monitorModel, checkMonitor, now: () => now });

    await scheduler.runOnce();

    expect(monitorModel.find).toHaveBeenCalledWith({
      isActive: true,
      $or: [{ nextCheckAt: null }, { nextCheckAt: { $lte: now } }]
    });
    expect(monitorModel.findOneAndUpdate).toHaveBeenCalledTimes(1);
    expect(checkMonitor).toHaveBeenCalledTimes(1);
    expect(checkMonitor.mock.calls[0][0].nextCheckAt.getTime()).toBe(now.getTime() + 5 * 60 * 1000);
  });

  it('does not start overlapping scheduler runs', async () => {
    let finishCheck;
    const checkMonitor = vi.fn(() => new Promise((resolve) => { finishCheck = resolve; }));
    const monitor = { _id: 'monitor-id', nextCheckAt: null, monitoringIntervalMinutes: 1 };
    const monitorModel = {
      find: vi.fn(() => ({ sort: vi.fn().mockReturnThis(), limit: async () => [monitor] })),
      findOneAndUpdate: vi.fn(async (filter, update) => ({ ...monitor, nextCheckAt: update.$set.nextCheckAt }))
    };
    const scheduler = createMonitorScheduler({ monitorModel, checkMonitor });

    const firstRun = scheduler.runOnce();
    await vi.waitFor(() => expect(checkMonitor).toHaveBeenCalledTimes(1));
    await scheduler.runOnce();
    expect(monitorModel.find).toHaveBeenCalledTimes(1);
    finishCheck();
    await firstRun;
  });
});
