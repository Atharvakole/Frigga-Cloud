const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema({
  monitorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Monitor', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  status: { type: String, enum: ['OPEN', 'RESOLVED'], default: 'OPEN' },
  startedAt: { type: Date, default: Date.now },
  resolvedAt: Date
});

incidentSchema.index(
  { monitorId: 1 },
  { unique: true, partialFilterExpression: { status: 'OPEN' } }
);

module.exports = mongoose.model('Incident', incidentSchema);
