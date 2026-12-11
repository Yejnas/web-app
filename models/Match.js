const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  firstTeam: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Team', 
    required: true 
  },
  secondTeam: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Team', 
    required: true 
  },
  matchDate: { 
    type: Date, 
    required: true 
  },
  place: { 
    type: String, 
    required: true 
  },
  announcement: { 
    type: String, 
    default: '' 
  }
});

module.exports = mongoose.model('Match', matchSchema);