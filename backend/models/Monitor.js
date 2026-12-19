const mongoose = require('mongoose');

const monitorSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
  url: { type: String, required: true },
  method: { type: String, enum: ['GET', 'HEAD'], default: 'GET' },
  expectedStatusCode: { type: Number, default: 200, min: 100, max: 599 },
  description: { type: String, default: '', trim: true },
  slowResponseThreshold: { type: Number, default: 3000, min: 100 },
  monitoringIntervalMinutes: { type: Number, default: 5, min: 1, max: 1440 },
  emailAlertsEnabled: { type: Boolean, default: true },
  currentStatus: { type: String, enum: ['UNKNOWN', 'HEALTHY', 'DEGRADED', 'DOWN'], default: 'UNKNOWN' },
  lastCheckedAt: Date,
  nextCheckAt: { type: Date, default: null, index: true },
  latestResponseTime: Number,
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

monitorSchema.pre('save', function () { this.updatedAt = new Date(); });
module.exports = mongoose.model('Monitor', monitorSchema);
