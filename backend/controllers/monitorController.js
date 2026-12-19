const Monitor = require('../models/Monitor');
const MonitoringResult = require('../models/MonitoringResult');
const Incident = require('../models/Incident');
const { validateUrl } = require('../utils/urlValidator');
const { runCheck, checkOwnership } = require('../services/healthCheckService');

exports.create = async (req, res, next) => {
  try {
    const {
      name, url, method, expectedStatusCode, description,
      slowResponseThreshold, monitoringIntervalMinutes, emailAlertsEnabled, isActive
    } = req.body;
    await validateUrl(url);
    const monitor = await Monitor.create({
      name,
      url,
      method,
      expectedStatusCode,
      description,
      slowResponseThreshold,
      monitoringIntervalMinutes,
      emailAlertsEnabled,
      isActive,
      userId: req.user._id
    });
    res.status(201).json({ success: true, message: 'API monitor created', data: monitor });
  } catch (error) { next(error); }
};

exports.list = async (req, res, next) => {
  try {
    const query = { userId: req.user._id };
    if (req.query.status) query.currentStatus = req.query.status;
    if (req.query.search) {
      const escapedSearch = req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.name = { $regex: escapedSearch, $options: 'i' };
    }
    const monitors = await Monitor.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: monitors });
  } catch (error) { next(error); }
};

exports.get = async (req, res, next) => {
  try {
    const monitor = await checkOwnership(req.params.id, req.user._id);
    res.json({ success: true, data: monitor });
  } catch (error) { next(error); }
};

exports.update = async (req, res, next) => {
  try {
    const monitor = await checkOwnership(req.params.id, req.user._id);
    if (req.body.url) await validateUrl(req.body.url);
    const allowed = [
      'name', 'url', 'method', 'expectedStatusCode', 'description',
      'slowResponseThreshold', 'monitoringIntervalMinutes', 'emailAlertsEnabled', 'isActive'
    ];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) monitor[field] = req.body[field];
    });
    if (req.body.monitoringIntervalMinutes !== undefined) monitor.nextCheckAt = new Date();
    await monitor.save();
    res.json({ success: true, message: 'Monitor updated', data: monitor });
  } catch (error) { next(error); }
};

exports.remove = async (req, res, next) => {
  try {
    const monitor = await checkOwnership(req.params.id, req.user._id);
    await MonitoringResult.deleteMany({ monitorId: monitor._id });
    await Incident.deleteMany({ monitorId: monitor._id });
    await monitor.deleteOne();
    res.json({ success: true, message: 'Monitor deleted' });
  } catch (error) { next(error); }
};

exports.check = async (req, res, next) => {
  try {
    const monitor = await checkOwnership(req.params.id, req.user._id);
    const result = await runCheck(monitor);
    res.json({ success: true, message: 'Health check completed', data: result });
  } catch (error) { next(error); }
};

exports.history = async (req, res, next) => {
  try {
    await checkOwnership(req.params.id, req.user._id);
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const query = { monitorId: req.params.id, userId: req.user._id };
    if (req.query.status) {
      if (!['HEALTHY', 'DEGRADED', 'DOWN'].includes(req.query.status)) {
        return res.status(400).json({ success: false, message: 'Invalid history status filter' });
      }
      query.status = req.query.status;
    }
    if (req.query.from || req.query.to) {
      query.checkedAt = {};
      if (req.query.from) {
        query.checkedAt.$gte = new Date(req.query.from);
        if (Number.isNaN(query.checkedAt.$gte.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid start date' });
        }
      }
      if (req.query.to) {
        query.checkedAt.$lte = new Date(req.query.to);
        if (Number.isNaN(query.checkedAt.$lte.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid end date' });
        }
      }
      if (query.checkedAt.$gte && query.checkedAt.$lte &&
          query.checkedAt.$gte > query.checkedAt.$lte) {
        return res.status(400).json({ success: false, message: 'Start date must not be after end date' });
      }
    }
    const [results, total] = await Promise.all([
      MonitoringResult.find(query).sort({ checkedAt: -1 }).skip((page - 1) * limit).limit(limit),
      MonitoringResult.countDocuments(query)
    ]);
    res.json({ success: true, data: { results, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } });
  } catch (error) { next(error); }
};
