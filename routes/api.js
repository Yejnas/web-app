const express = require('express');
// Создаём мини-приложение для маршрутов, которое потом подключим в index.js
const router = express.Router();

// Импортируем модели и загрузчик картинок
const User = require('../models/User');
const Team = require('../models/Team');
const upload = require('../middleware/upload');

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

// Экспортируем роутер, чтобы подключить его в index.js
module.exports = router;