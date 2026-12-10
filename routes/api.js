const express = require('express');
// Создаём мини-приложение для маршрутов, которое потом подключим в index.js
const router = express.Router();


// Импортируем модели и загрузчик картинок
const Player = require('../models/Player');
const Stat = require('../models/Stat');
const User = require('../models/User');
const Team = require('../models/Team');
const upload = require('../middleware/upload');
const Match = require('../models/Match');


// ============================================================================
// МОДУЛЬ 1: USER REGISTRATION MANAGEMENT (Регистрация пользователей)
// ============================================================================
router.post('/register', async (req, res) => {
  try {
    // 1. Достаём поля из тела JSON-запроса
    const { username, email, password } = req.body;

    // 2. Проверяем, что пользователь не прислал пустые поля
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Заполните username, email и password' });
    }

    // 3. Ищем в базе, не занят ли этот email
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Пользователь с таким email уже существует' });
    }

    // 4. Создаём документ по чертежу User и сохраняем в MongoDB
    const newUser = new User({ username, email, password });
    await newUser.save();

    // 5. Отвечаем статусом 201 (Created)
    res.status(201).json({
      message: 'Пользователь успешно зарегистрирован',
      user: {
        id: newUser._id,
        username: newUser.username,
        email: newUser.email
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// МОДУЛЬ 2: TEAM MANAGEMENT (Создание, чтение, изменение, удаление команд)
// ============================================================================

// 1. CREATE — Создать команду + загрузить логотип
// upload.single('logo') говорит Multer: "ищи файл в поле с именем 'logo'"
router.post('/teams', upload.single('logo'), async (req, res) => {
  try {
    // Текстовые поля из form-data попадают в req.body
    const { name, desc, captain } = req.body;

    // Если картинку прикрепили, формируем путь к ней; если нет — оставляем пустую строку
    const logoPath = req.file ? `/uploads/${req.file.filename}` : '';

    const team = new Team({
      name,
      desc,
      captain,
      logo: logoPath
    });

    await team.save();
    res.status(201).json(team);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 2. READ — Получить список всех команд
router.get('/teams', async (req, res) => {
  try {
    const teams = await Team.find(); // Найти все документы в коллекции teams
    res.json(teams);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. UPDATE — Обновить данные команды по её ID (например, сменить капитана)
router.put('/teams/:id', async (req, res) => {
  try {
    // :id в адресе превращается в переменную req.params.id
    // { new: true } заставляет базу вернуть уже обновлённый объект, а не старый
    const updatedTeam = await Team.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!updatedTeam) {
      return res.status(404).json({ message: 'Команда не найдена' });
    }

    res.json(updatedTeam);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 4. DELETE — Удалить команду по её ID
router.delete('/teams/:id', async (req, res) => {
  try {
    const deletedTeam = await Team.findByIdAndDelete(req.params.id);

    if (!deletedTeam) {
      return res.status(404).json({ message: 'Команда не найдена' });
    }

    res.json({ message: 'Команда успешно удалена', deletedTeam });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ============================================================================
// МОДУЛЬ 3: PLAYER MANAGEMENT (Управление игроками)
// ============================================================================

// 1. Создать профиль игрока (с загрузкой фото в поле 'photo')
router.post('/players', upload.single('photo'), async (req, res) => {
  try {
    const { fullName, position, age, status, team } = req.body;
    const photoPath = req.file ? `/uploads/${req.file.filename}` : '';

    const player = new Player({
      fullName,
      position,
      age,
      status,
      team, // Сюда передаём _id команды
      photo: photoPath
    });

    await player.save();
    res.status(201).json(player);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 2. Получить всех игроков с данными об их команде
router.get('/players', async (req, res) => {
  try {
    // .populate('team', 'name captain') заменяет ID команды на объект с её названием и капитаном
    const players = await Player.find().populate('team', 'name captain');
    res.json(players);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Обновить статус игрока (например, травма 'Injured') или перевести в другую команду
router.patch('/players/:id', async (req, res) => {
  try {
    const updatedPlayer = await Player.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!updatedPlayer) return res.status(404).json({ message: 'Игрок не найден' });
    res.json(updatedPlayer);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ============================================================================
// МОДУЛЬ 4: STATISTICS & VOTING (Статистика и голосование после матча)
// ============================================================================

// 1. Записать или обновить игровую статистику (голы, ассисты, наигранные часы)
router.post('/stats', async (req, res) => {
  try {
    const { player, goals, assists, foothour } = req.body;

    // Ищем статистику игрока; если её ещё нет — создаём новую (upsert: true)
    const stat = await Stat.findOneAndUpdate(
      { player },
      { goals, assists, foothour },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.status(201).json(stat);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 2. Голосование за игрока после матча (расчёт средней оценки midpoint)
router.post('/stats/:playerId/vote', async (req, res) => {
  try {
    // Превращаем присланную оценку в число
    const rating = Number(req.body.rating);

    // Проверяем, что оценка адекватная (от 1 до 10)
    if (!rating || rating < 1 || rating > 10) {
      return res.status(400).json({ message: 'Оценка должна быть числом от 1 до 10' });
    }

    // Ищем карточку статистики игрока, а если её ещё нет — создаём пустую заготовку
    let stat = await Stat.findOne({ player: req.params.playerId });
    if (!stat) {
      stat = new Stat({ player: req.params.playerId });
    }

    // Прибавляем новый голос к общей сумме и увеличиваем счётчик голосов на 1
    stat.totalRatingSum += rating;
    stat.votesCount += 1;

    // Считаем среднее и округляем до 2 знаков после запятой (например, 8.33)
    stat.midpoint = Number((stat.totalRatingSum / stat.votesCount).toFixed(2));

    await stat.save();

    res.json({
      message: 'Голос учтён!',
      votesCount: stat.votesCount,
      midpoint: stat.midpoint
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 3. Получить всю статистику с именами игроков
router.get('/stats', async (req, res) => {
  try {
    const stats = await Stat.find().populate('player', 'fullName position');
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// МОДУЛЬ 5: INFOGRAPHICS DATA SERVICE (Данные для графиков на фронтенде)
// ============================================================================
router.get('/infographics', async (req, res) => {
  try {
    // aggregate() — это конвейер обработки данных прямо внутри MongoDB
    const positionStats = await Stat.aggregate([
      {
        // Шаг 1 ($lookup): присоединяем данные из коллекции 'players' по совпадению ID
        $lookup: {
          from: 'players',        // Название коллекции в MongoDB (всегда во множественном числе)
          localField: 'player',   // Поле в модели Stat
          foreignField: '_id',    // Поле в модели Player
          as: 'playerData'        // Имя временного массива, куда положится найденный игрок
        }
      },
      // Шаг 2 ($unwind): разворачиваем массив playerData из одного элемента в обычный объект
      { $unwind: '$playerData' },
      {
        // Шаг 3 ($group): группируем всех игроков по их позиции и считаем итоги
        $group: {
          _id: '$playerData.position',               // Группировка по полю position
          totalGoals: { $sum: '$goals' },            // Сумма всех голов на этой позиции
          totalAssists: { $sum: '$assists' },        // Сумма всех ассистов
          totalHours: { $sum: '$foothour' },         // Сумма наигранных часов
          avgRating: { $avg: '$midpoint' }           // Средняя оценка игроков этой позиции
        }
      }
    ]);

    res.json(positionStats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// МОДУЛЬ 6: TOP PLAYERS RANKING SYSTEM (Рейтинг и ТОП-3 лучших игроков)
// ============================================================================
router.get('/top-players', async (req, res) => {
  try {
    // Получаем статистику всех игроков вместе с их именем, фото и позицией
    const allStats = await Stat.find().populate('player', 'fullName position photo');

    // Считаем общий рейтинг каждого игрока.
    // Например: Гол = 3 очка, Ассист = 2 очка, Средняя оценка от игроков (midpoint) * 2
    const rankedList = allStats
      .filter(item => item.player !== null) // Защита на случай, если игрока удалили, а статистика осталась
      .map(item => {
        const ratingScore = (item.goals * 3) + (item.assists * 2) + (item.midpoint * 2);

        return {
          player: item.player,
          goals: item.goals,
          assists: item.assists,
          foothour: item.foothour,
          midpoint: item.midpoint,
          ratingScore: Number(ratingScore.toFixed(2))
        };
      });

    // Сортируем по убыванию: от самого высокого ratingScore к меньшему
    rankedList.sort((a, b) => b.ratingScore - a.ratingScore);

    // Оставляем только первых 3 игроков
    const topThree = rankedList.slice(0, 3);

    res.json(topThree);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// МОДУЛЬ 7: UPCOMING MATCHES MODULE (Расписание предстоящих матчей)
// ============================================================================

// 1. Добавить новый матч в расписание
router.post('/matches', async (req, res) => {
  try {
    // Используем твои поля из Match.js: firstTeam, secondTeam, matchDate, place, announcement
    const { firstTeam, secondTeam, matchDate, place, announcement } = req.body;

    const match = new Match({
      firstTeam,
      secondTeam,
      matchDate,
      place,
      announcement
    });

    await match.save();
    res.status(201).json(match);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 2. Получить только предстоящие матчи (от ближайшего к более поздним)
router.get('/matches/upcoming', async (req, res) => {
  try {
    const now = new Date(); // Текущие дата и время

    // { matchDate: { $gte: now } } — выбрать матчи, дата которых >= текущей
    // .sort({ matchDate: 1 }) — отсортировать по возрастанию даты (ближайший матч первым)
    const upcomingMatches = await Match.find({ matchDate: { $gte: now } }).sort({ matchDate: 1 });

    res.json(upcomingMatches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Экспортируем роутер, чтобы подключить его в index.js
module.exports = router;