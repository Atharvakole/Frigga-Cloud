import { createRequire } from 'node:module';
import { describe, it, expect, vi } from 'vitest';

const require = createRequire(import.meta.url);
const {
  createEmailNotificationService,
  configureEmailNotifications
} = require('../services/emailNotificationService');

describe('email notification service', () => {
  it('sends an incident email to the monitor owner', async () => {
    const transporter = { sendMail: vi.fn() };
    const userModel = { findById: vi.fn(() => ({ select: async () => ({ email: 'owner@example.test' }) })) };
    const service = createEmailNotificationService({ UserModel: userModel, getTransport: () => transporter });

    const sent = await service.sendIncidentEmail({
      userId: 'owner-id',
      monitor: { name: 'Checkout API', url: 'https://api.example.test', currentStatus: 'DOWN', emailAlertsEnabled: true },
      incident: { startedAt: new Date('2026-12-19T10:00:00Z'), description: 'Request timed out' },
      event: 'opened'
    });

    expect(sent).toBe(true);
    expect(transporter.sendMail).toHaveBeenCalledWith(expect.objectContaining({
      to: 'owner@example.test',
      subject: 'APIWatch incident: Checkout API is down'
    }));
  });

  it('sends a recovery email and skips delivery when a monitor has alerts disabled', async () => {
    const transporter = { sendMail: vi.fn() };
    const service = createEmailNotificationService({
      UserModel: { findById: vi.fn(() => ({ select: async () => ({ email: 'owner@example.test' }) })) },
      getTransport: () => transporter
    });
    const incident = {
      startedAt: new Date('2026-12-19T10:00:00Z'),
      resolvedAt: new Date('2026-12-19T10:05:00Z')
    };

    await service.sendIncidentEmail({
      userId: 'owner-id',
      monitor: { name: 'Checkout API', url: 'https://api.example.test', currentStatus: 'HEALTHY', emailAlertsEnabled: true },
      incident,
      event: 'recovered'
    });
    const disabled = await service.sendIncidentEmail({
      userId: 'owner-id',
      monitor: { name: 'Checkout API', url: 'https://api.example.test', currentStatus: 'DOWN', emailAlertsEnabled: false },
      incident,
      event: 'opened'
    });

    expect(transporter.sendMail).toHaveBeenCalledTimes(1);
    expect(transporter.sendMail).toHaveBeenCalledWith(expect.objectContaining({ subject: 'Recovered: Checkout API' }));
    expect(disabled).toBe(false);
  });

  it('accepts complete SMTP configuration and rejects incomplete configuration', () => {
    const smtpKeys = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD'];
    const previous = Object.fromEntries(smtpKeys.map((key) => [key, process.env[key]]));
    try {
      process.env.SMTP_HOST = 'smtp.example.test';
      process.env.SMTP_PORT = '587';
      process.env.SMTP_USER = 'apiwatch';
      process.env.SMTP_PASSWORD = 'temporary-test-value';
      expect(configureEmailNotifications()).toEqual({ enabled: true });

      delete process.env.SMTP_PASSWORD;
      expect(configureEmailNotifications).toThrow(/SMTP_PASSWORD/);
    } finally {
      for (const key of smtpKeys) {
        if (previous[key] === undefined) delete process.env[key];
        else process.env[key] = previous[key];
      }
      configureEmailNotifications();
    }
  });
});
