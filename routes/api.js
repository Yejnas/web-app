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
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { verifyToken, isAdmin } = require('../middleware/auth');

// ============================================================================
// МОДУЛЬ 1: USER REGISTRATION, LOGIN & ADMIN ACCESS
// ============================================================================

// 1. Регистрация с хешированием пароля
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Enter username, email or password' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'THis email arl exist' });
    }

    // Генерируем "соль" и превращаем пароль "12345" в безопасный хеш "$2a$10$..."
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      username,
      email,
      password: hashedPassword // В базу сохраняем ТОЛЬКО зашифрованный пароль
    });

    await newUser.save();

    res.status(201).json({
      message: 'Successfully registered',
      user: { id: newUser._id, username: newUser.username, email: newUser.email, role: newUser.role }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Вход (Login) и генерация JWT-токена
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    // Ищем пользователя по email
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(401).json({ message: 'Name or password is not correct' });
    }

    // Сравниваем введённый пароль с зашифрованным хешем из базы
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Email or password is not correct' });
    }

    // Создаём JWT-токен: зашиваем внутрь ID и роль пользователя, срок жизни — 24 часа
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Вход выполнен успешно',
      token, // Отдаём токен клиенту
      user: { id: user._id, username: user.username, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Просмотр всех зарегистрированных пользователей (ТОЛЬКО для админа)
router.get('/users', isAdmin, async (req, res) => {
  try {
    // .select('-password') скрывает хеши паролей при выдаче списка
    const users = await User.find().select('-password');
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// МОДУЛЬ 2: TEAM MANAGEMENT (Создание, чтение, изменение, удаление команд)
// ============================================================================

// 1. CREATE — Создать команду + загрузить логотип
// upload.single('logo') говорит Multer: "ищи файл в поле с именем 'logo'"
router.post('/teams',isAdmin, upload.single('logo'), async (req, res) => {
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
router.put('/teams/:id',isAdmin, async (req, res) => {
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
router.delete('/teams/:id',isAdmin, async (req, res) => {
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

// Вспомогательная функция для превращения входных данных в массив уникальных позиций
const parsePositions = (posInput) => {
  if (!posInput) return [];
  if (Array.isArray(posInput)) return [...new Set(posInput)];
  try {
    // Если пришла JSON-строка '["LW", "ST"]'
    const parsed = JSON.parse(posInput);
    if (Array.isArray(parsed)) return [...new Set(parsed)];
  } catch (e) {
    // Если пришла строка через запятую 'LW, ST'
    return [...new Set(posInput.split(',').map(p => p.trim()).filter(Boolean))];
  }
  return [posInput];
};

// 1. Create player profile
router.post('/players', isAdmin, upload.single('photo'), async (req, res) => {
  try {
    // Достаём birthDate вместо age
    const { fullName, position, birthDate, status, team } = req.body;
    const photoPath = req.file ? `/uploads/${req.file.filename}` : '';

    const positionsArray = parsePositions(position);

    const player = new Player({
      fullName,
      position: positionsArray,
      birthDate, // Ожидаем строку формата "2004-05-15"
      status,
      team,
      photo: photoPath
    });

    await player.save();
    res.status(201).json({
      message: 'Player created successfully',
      player
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 2. Get all players
router.get('/players', async (req, res) => {
  try {
    const players = await Player.find().populate('team', 'name captain');
    res.json(players);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Update player profile
router.patch('/players/:id', isAdmin, async (req, res) => {
  try {
    const updateData = { ...req.body };
    if (updateData.position) {
      updateData.position = parsePositions(updateData.position);
    }

    const updatedPlayer = await Player.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );
    if (!updatedPlayer) {
      return res.status(404).json({ message: 'Player not found' });
    }
    res.json({
      message: 'Player updated successfully',
      player: updatedPlayer
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
// 4. DELETE — Удалить игрока по её ID
router.delete('/players/:id',isAdmin, async (req, res) => {
  try {
    const deletedPlayer = await Player.findByIdAndDelete(req.params.id);

    if (!deletedPlayer) {
      return res.status(404).json({ message: 'Player не найдена' });
    }

    res.json({ message: 'Player успешно удалена', deletedPlayer });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// ============================================================================
// МОДУЛЬ 4: STATISTICS & VOTING (Статистика и голосование после матча)
// ============================================================================

// 1. Записать или обновить игровую статистику (голы, ассисты, наигранные часы)
router.post('/stats', isAdmin, async (req, res) => {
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
router.post('/stats/:playerId/vote',verifyToken, async (req, res) => {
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
      { $unwind: '$playerData.position' },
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
// МОДУЛЬ 7: UPCOMING MATCHES MODULE
// ============================================================================

// 1. Schedule a new match (Admin only)
router.post('/matches', isAdmin, async (req, res) => {
  try {
    const { firstTeam, secondTeam, matchDate, place, announcement } = req.body;

    // Защита: команда не может играть сама с собой
    if (firstTeam === secondTeam) {
      return res.status(400).json({ message: 'A team cannot play against itself' });
    }

    // Проверяем, что обе команды существуют в базе данных
    const teamA = await Team.findById(firstTeam);
    const teamB = await Team.findById(secondTeam);

    if (!teamA || !teamB) {
      return res.status(404).json({ message: 'One or both teams were not found' });
    }

    const match = new Match({
      firstTeam,
      secondTeam,
      matchDate,
      place,
      announcement
    });

    await match.save();

    // Подгружаем названия и логотипы команд в ответ
    const populatedMatch = await Match.findById(match._id)
      .populate('firstTeam', 'name logo captain')
      .populate('secondTeam', 'name logo captain');

    res.status(201).json({
      message: 'Match scheduled successfully',
      match: populatedMatch
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 2. Get all upcoming matches with populated team details
router.get('/matches/upcoming', async (req, res) => {
  try {
    const now = new Date();

    const upcomingMatches = await Match.find({ matchDate: { $gte: now } })
      .sort({ matchDate: 1 })
      .populate('firstTeam', 'name logo captain')
      .populate('secondTeam', 'name logo captain');

    res.json(upcomingMatches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Экспортируем роутер, чтобы подключить его в index.js
module.exports = router;