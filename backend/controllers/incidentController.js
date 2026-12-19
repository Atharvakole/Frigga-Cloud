const Incident = require('../models/Incident');

exports.list = async (req, res, next) => {
  try {
    const query = { userId: req.user._id };
    if (req.query.status) query.status = req.query.status;
    const incidents = await Incident.find(query).populate('monitorId', 'name url').sort({ startedAt: -1 });
    res.json({ success: true, data: incidents });
  } catch (error) { next(error); }
};

exports.get = async (req, res, next) => {
  try {
    const incident = await Incident.findOne({ _id: req.params.id, userId: req.user._id }).populate('monitorId', 'name url');
    if (!incident) return res.status(404).json({ success: false, message: 'Incident not found' });
    res.json({ success: true, data: incident });
  } catch (error) { next(error); }
};
