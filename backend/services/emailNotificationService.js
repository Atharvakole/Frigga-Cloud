const nodemailer = require('nodemailer');
const User = require('../models/User');

let transporter = null;

function configureEmailNotifications() {
  const keys = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD'];
  const configured = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASSWORD'].some((key) => Boolean(process.env[key]));
  if (!configured) {
    transporter = null;
    return { enabled: false };
  }

  const missing = keys.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Email configuration is incomplete: ${missing.join(', ')} is required`);
  }

  const port = Number(process.env.SMTP_PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('SMTP_PORT must be a valid port number');
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
  });
  return { enabled: true };
}

function createEmailNotificationService({ UserModel = User, getTransport = () => transporter } = {}) {
  async function sendIncidentEmail({ userId, monitor, incident, event }) {
    const activeTransporter = getTransport();
    if (!activeTransporter || !monitor.emailAlertsEnabled) return false;
    const user = await UserModel.findById(userId).select('email');
    if (!user) throw new Error('Incident owner could not be found for email notification');

    const recovered = event === 'recovered';
    await activeTransporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: user.email,
      subject: recovered
        ? `Recovered: ${monitor.name}`
        : `APIWatch incident: ${monitor.name} is ${monitor.currentStatus.toLowerCase()}`,
      text: [
        recovered ? `${monitor.name} has recovered.` : `${monitor.name} is ${monitor.currentStatus.toLowerCase()}.`,
        `Endpoint: ${monitor.url}`,
        `Incident started: ${incident.startedAt.toISOString()}`,
        recovered ? `Incident resolved: ${incident.resolvedAt.toISOString()}` : `Details: ${incident.description}`
      ].join('\n')
    });
    return true;
  }

  return { sendIncidentEmail };
}

const { sendIncidentEmail } = createEmailNotificationService();

module.exports = { configureEmailNotifications, createEmailNotificationService, sendIncidentEmail };
