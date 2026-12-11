const mongoose = require('mongoose');

// 11 специализированных футбольных позиций
const VALID_POSITIONS = [
  'GK',  // Goalkeeper
  'CB',  // Center Back
  'LB',  // Left Back
  'RB',  // Right Back
  'CDM', // Central Defensive Midfielder
  'CM',  // Central Midfielder
  'CAM', // Central Attacking Midfielder
  'LW',  // Left Winger
  'RW',  // Right Winger
  'CF',  // Center Forward
  'ST'   // Striker
];

const playerSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  position: { 
    type: [String], // Теперь это массив строк, чтобы хранить несколько позиций
    enum: {
      values: VALID_POSITIONS,
      message: '{VALUE} is not a valid football position'
    },
    required: true,
    validate: {
      // Проверяем, что выбрано от 1 до 3 позиций
      validator: function(arr) {
        return Array.isArray(arr) && arr.length >= 1 && arr.length <= 3;
      },
      message: 'A player must have between 1 and 3 positions'
    }
  },
  birthDate: { type: Date, required: true },
  status: { 
    type: String, 
    enum: ['Active', 'Injured', 'Retired'], 
    default: 'Active' 
  },
  team: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Team' 
  },
  photo: { type: String, default: '' }
});

module.exports = mongoose.model('Player', playerSchema);