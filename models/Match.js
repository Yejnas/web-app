const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  firstTeam: { type: String, required: true },
  secondTeam: { type: String, required: true },
  matchDate: { type: Date, required: true },
  place: { type: String, required: true },
  announcement: { type: String, default: '' }
});

module.exports = mongoose.model('Match', matchSchema);