const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  desc: { type: String, required: true },
  captain: { type: String, default: 'Не назначен' },
  logo: { type: String, default: '' } // Здесь будем хранить путь к картинке, например '/uploads/123.png'
});

module.exports = mongoose.model('Team', teamSchema);