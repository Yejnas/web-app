const mongoose = require('mongoose');

const statSchema = new mongoose.Schema({
  player: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Player', 
    required: true,
    unique: true // У одного игрока — одна сводная карточка статистики
  },
  goals: { type: Number, default: 0 },
  assists: { type: Number, default: 0 },
  foothour: { type: Number, default: 0 },
  // Поля для точного расчёта средней оценки после каждого голосования:
  totalRatingSum: { type: Number, default: 0 }, // Сумма всех полученных баллов
  votesCount: { type: Number, default: 0 },     // Сколько раз за игрока проголосовали
  midpoint: { type: Number, default: 0, min: 0, max: 10 } // Итоговая средняя оценка
});

module.exports = mongoose.model('Stat', statSchema);