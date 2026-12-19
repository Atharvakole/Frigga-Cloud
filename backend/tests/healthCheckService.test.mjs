import { createRequire } from 'node:module';
import { describe, it, expect, vi } from 'vitest';

const require = createRequire(import.meta.url);
const { runCheck, determineStatus } = require('../services/healthCheckService');

function createMonitor() {
  return {
    _id: 'monitor-id',
    userId: 'user-id',
    name: 'Test API',
    url: 'https://example.test/health',
    method: 'GET',
    expectedStatusCode: 200,
    slowResponseThreshold: 3000,
    monitoringIntervalMinutes: 5,
    emailAlertsEnabled: true,
    save: vi.fn()
  };
}

function createDependencies({ response, requestError, openIncident = null, incidents = [] } = {}) {
  const resultModel = { create: vi.fn(async (result) => result) };
  const incidentModel = {
    findOne: vi.fn(async () => openIncident),
    create: vi.fn(async (incident) => ({ ...incident, _id: 'incident-id', startedAt: new Date() })),
    find: vi.fn(async () => incidents),
    updateMany: vi.fn(async () => ({ modifiedCount: incidents.length }))
  };
  return {
    resultModel,
    incidentModel,
    sendIncidentEmail: vi.fn(),
    request: requestError
      ? vi.fn(async () => { throw requestError; })
      : vi.fn(async () => response || { status: 200 }),
    resolvePublicUrl: vi.fn(async () => ({
      url: new URL('https://example.test/health'),
      lookup: vi.fn()
    })),
    MonitoringResultModel: resultModel,
    IncidentModel: incidentModel
  };
}

describe('health check service', () => {
  it('stores successful checks as healthy and updates the next scheduled check', async () => {
    const monitor = createMonitor();
    const dependencies = createDependencies();
    const result = await runCheck(monitor, dependencies);

    expect(result.status).toBe('HEALTHY');
    expect(dependencies.request).toHaveBeenCalledWith(expect.objectContaining({
      maxRedirects: 0,
      proxy: false,
      timeout: expect.any(Number)
    }));
    expect(monitor.nextCheckAt.getTime()).toBeGreaterThan(Date.now());
    expect(dependencies.incidentModel.updateMany).toHaveBeenCalled();
  });

  it('stores unexpected HTTP status as degraded and opens one incident', async () => {
    const monitor = createMonitor();
    const dependencies = createDependencies({ response: { status: 503 } });
    const result = await runCheck(monitor, dependencies);

    expect(result.status).toBe('DEGRADED');
    expect(result.httpStatusCode).toBe(503);
    expect(dependencies.incidentModel.create).toHaveBeenCalledTimes(1);
    expect(dependencies.sendIncidentEmail).toHaveBeenCalledWith(expect.objectContaining({ event: 'opened' }));
  });

  it('stores request timeouts as down and records a safe error', async () => {
    const monitor = createMonitor();
    const dependencies = createDependencies({ requestError: Object.assign(new Error('socket timeout'), { code: 'ECONNABORTED' }) });
    const result = await runCheck(monitor, dependencies);

    expect(result.status).toBe('DOWN');
    expect(result.errorMessage).toBe('Request timed out');
    expect(dependencies.sendIncidentEmail).toHaveBeenCalledTimes(1);
  });

  it('does not open duplicate incidents or resend alerts for consecutive failures', async () => {
    const monitor = createMonitor();
    const dependencies = createDependencies({
      requestError: Object.assign(new Error('connection refused'), { code: 'ECONNREFUSED' }),
      openIncident: { _id: 'already-open' }
    });

    await runCheck(monitor, dependencies);

    expect(dependencies.incidentModel.create).not.toHaveBeenCalled();
    expect(dependencies.sendIncidentEmail).not.toHaveBeenCalled();
  });

  it('records DNS resolution failures as down without making an HTTP request', async () => {
    const monitor = createMonitor();
    const dependencies = createDependencies();
    dependencies.resolvePublicUrl.mockRejectedValue(Object.assign(new Error('DNS unavailable'), { code: 'EAI_AGAIN' }));
    const result = await runCheck(monitor, dependencies);

    expect(result.status).toBe('DOWN');
    expect(result.errorMessage).toBe('Unable to resolve the endpoint');
    expect(dependencies.request).not.toHaveBeenCalled();
  });

  it('resolves an open incident and sends a recovery notification', async () => {
    const monitor = createMonitor();
    const incident = { _id: 'incident-id', startedAt: new Date() };
    const dependencies = createDependencies({ incidents: [incident] });
    const result = await runCheck(monitor, dependencies);

    expect(result.status).toBe('HEALTHY');
    expect(incident.status).toBe('RESOLVED');
    expect(dependencies.sendIncidentEmail).toHaveBeenCalledWith(expect.objectContaining({ event: 'recovered' }));
  });

  it('marks slow matching responses as degraded', () => {
    expect(determineStatus({
      httpStatusCode: 200,
      responseTime: 3001,
      expectedStatusCode: 200,
      slowResponseThreshold: 3000
    })).toBe('DEGRADED');
  });
});
