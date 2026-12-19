const axios = require('axios');
const http = require('node:http');
const https = require('node:https');
const Monitor = require('../models/Monitor');
const MonitoringResult = require('../models/MonitoringResult');
const Incident = require('../models/Incident');
const { resolvePublicUrl } = require('../utils/urlValidator');
const { sendIncidentEmail } = require('./emailNotificationService');

const configuredTimeout = Number(process.env.HEALTH_CHECK_TIMEOUT_MS);
const requestTimeoutMs = Number.isFinite(configuredTimeout) && configuredTimeout >= 1000 && configuredTimeout <= 60000
  ? configuredTimeout
  : 10000;
const responseBodyLimit = 1024 * 1024;

function determineStatus({ httpStatusCode, responseTime, expectedStatusCode, slowResponseThreshold }) {
  if (httpStatusCode !== expectedStatusCode || responseTime > slowResponseThreshold) return 'DEGRADED';
  return 'HEALTHY';
}

function describeRequestError(error) {
  if (['ECONNABORTED', 'ETIMEDOUT', 'ESOCKETTIMEDOUT'].includes(error.code)) return 'Request timed out';
  if (['ENOTFOUND', 'EAI_AGAIN'].includes(error.code)) return 'Unable to resolve the endpoint';
  return 'Unable to establish a connection';
}

async function runCheck(monitor, dependencies = {}) {
  const resolveTarget = dependencies.resolvePublicUrl || resolvePublicUrl;
  const sendEmail = dependencies.sendIncidentEmail || sendIncidentEmail;
  const ResultModel = dependencies.MonitoringResultModel || MonitoringResult;
  const IncidentModel = dependencies.IncidentModel || Incident;
  const request = dependencies.request || axios;
  const started = Date.now();
  let httpStatusCode;
  let status = 'DOWN';
  let errorMessage;
  let httpAgent;
  let httpsAgent;

  try {
    const target = await resolveTarget(monitor.url);
    httpAgent = new http.Agent({ lookup: target.lookup });
    httpsAgent = new https.Agent({ lookup: target.lookup });
    const response = await request({
      url: target.url.toString(),
      method: monitor.method,
      timeout: requestTimeoutMs,
      maxRedirects: 0,
      maxContentLength: responseBodyLimit,
      maxBodyLength: responseBodyLimit,
      validateStatus: () => true,
      responseType: 'text',
      transformResponse: [(data) => data],
      httpAgent,
      httpsAgent,
      proxy: false
    });
    httpStatusCode = response.status;
    status = response.status >= 300 && response.status < 400
      ? 'DEGRADED'
      : determineStatus({
        httpStatusCode,
        responseTime: Date.now() - started,
        expectedStatusCode: monitor.expectedStatusCode,
        slowResponseThreshold: monitor.slowResponseThreshold
      });
  } catch (error) {
    errorMessage = error.statusCode === 400
      ? error.message
      : describeRequestError(error);
  } finally {
    httpAgent?.destroy();
    httpsAgent?.destroy();
  }

  const responseTime = Date.now() - started;
  const result = await ResultModel.create({
    monitorId: monitor._id,
    userId: monitor.userId,
    status,
    responseTime,
    httpStatusCode,
    errorMessage
  });

  monitor.currentStatus = status;
  monitor.lastCheckedAt = new Date();
  monitor.latestResponseTime = responseTime;
  monitor.nextCheckAt = new Date(Date.now() + monitor.monitoringIntervalMinutes * 60 * 1000);
  await monitor.save();

  if (status === 'DOWN' || status === 'DEGRADED') {
    let incident = await IncidentModel.findOne({ monitorId: monitor._id, status: 'OPEN' });
    let openedNewIncident = false;
    if (!incident) {
      try {
        incident = await IncidentModel.create({
          monitorId: monitor._id,
          userId: monitor.userId,
          title: `${monitor.name} is ${status.toLowerCase()}`,
          description: errorMessage || `Unexpected status or slow response (HTTP ${httpStatusCode || 'N/A'}, ${responseTime} ms)`
        });
        openedNewIncident = true;
      } catch (error) {
        if (error.code !== 11000) throw error;
      }
    }
    if (openedNewIncident && monitor.emailAlertsEnabled) {
      await notifyEmail(sendEmail, { userId: monitor.userId, monitor, incident, event: 'opened' });
    }
  } else {
    const openIncidents = await IncidentModel.find({ monitorId: monitor._id, status: 'OPEN' });
    await IncidentModel.updateMany(
      { monitorId: monitor._id, status: 'OPEN' },
      { $set: { status: 'RESOLVED', resolvedAt: new Date() } }
    );
    for (const incident of openIncidents) {
      incident.status = 'RESOLVED';
      incident.resolvedAt = new Date();
      if (monitor.emailAlertsEnabled) {
        await notifyEmail(sendEmail, { userId: monitor.userId, monitor, incident, event: 'recovered' });
      }
    }
  }
  return result;
}

async function notifyEmail(sendEmail, details) {
  try {
    await sendEmail(details);
  } catch (error) {
    console.error(`Incident email delivery failed for incident ${details.incident._id}: ${error.message}`);
  }
}

async function checkOwnership(monitorId, userId) {
  const monitor = await Monitor.findOne({ _id: monitorId, userId });
  if (!monitor) throw Object.assign(new Error('Monitor not found'), { statusCode: 404 });
  return monitor;
}

module.exports = { runCheck, checkOwnership, determineStatus };
