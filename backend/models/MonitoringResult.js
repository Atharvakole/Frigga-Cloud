const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema({
  monitorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Monitor', required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  status: { type: String, enum: ['HEALTHY', 'DEGRADED', 'DOWN'], required: true },
  responseTime: { type: Number, required: true },
  httpStatusCode: Number,
  errorMessage: String,
  checkedAt: { type: Date, default: Date.now, index: true }
});

module.exports = mongoose.model('MonitoringResult', resultSchema);
