const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  position: { 
    type: String, 
    // enum разрешает записать ТОЛЬКО одно из этих 4 слов
    enum: ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'], 
    required: true 
  },
  age: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['Active', 'Injured', 'Retired'], 
    default: 'Active' 
  },
  // ObjectId — это уникальный ID документа в MongoDB. 
  // ref: 'Team' говорит Mongoose, что этот ID принадлежит модели Team
  team: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Team' 
  },
  photo: { type: String, default: '' }
});

module.exports = mongoose.model('Player', playerSchema);