const Monitor = require('../models/Monitor');
const MonitoringResult = require('../models/MonitoringResult');
const Incident = require('../models/Incident');

exports.stats = async (req, res, next) => {
  try {
    const monitors = await Monitor.find({ userId: req.user._id });
    const monitorIds = monitors.map((monitor) => monitor._id);
    const [results, openIncidents] = await Promise.all([
      MonitoringResult.find({ userId: req.user._id }).sort({ checkedAt: -1 }),
      Incident.countDocuments({ userId: req.user._id, status: 'OPEN' })
    ]);
    const averageResponseTime = results.length
      ? Math.round(results.reduce((sum, item) => sum + item.responseTime, 0) / results.length) : null;
    const successfulResults = results.filter((item) => item.status === 'HEALTHY').length;
    const availability = results.length ? Math.round((successfulResults / results.length) * 1000) / 10 : null;
    res.json({
      success: true,
      data: {
        total: monitorIds.length,
        healthy: monitors.filter((item) => item.currentStatus === 'HEALTHY').length,
        down: monitors.filter((item) => item.currentStatus === 'DOWN').length,
        degraded: monitors.filter((item) => item.currentStatus === 'DEGRADED').length,
        unknown: monitors.filter((item) => item.currentStatus === 'UNKNOWN').length,
        averageResponseTime,
        availability,
        openIncidents
      }
    });
  } catch (error) { next(error); }
};

exports.activity = async (req, res, next) => {
  try {
    const results = await MonitoringResult.find({ userId: req.user._id })
      .populate('monitorId', 'name url')
      .sort({ checkedAt: -1 })
      .limit(30);
    res.json({ success: true, data: results });
  } catch (error) { next(error); }
};
