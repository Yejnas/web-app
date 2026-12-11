const jwt = require('jsonwebtoken');

// 1. Проверка: валиден ли JWT-токен (авторизован ли пользователь)
const verifyToken = (req, res, next) => {
  // Стандарт передачи токена в HTTP: "Authorization: Bearer eyJhbGci..."
  const authHeader = req.headers['authorization'];
  // Разделяем строку по пробелу и берём вторую часть (сам токен)
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Nope, no token send' });
  }

  try {
    // Расшифровываем токен с помощью нашего секретного ключа из .env
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Кладём расшифрованные данные (id и role) в объект req, чтобы использовать дальше
    req.user = decoded;
    next(); // Пропускаем запрос дальше
  } catch (err) {
    return res.status(403).json({ message: 'Token is not correct' });
  }
};

// 2. Проверка: является ли авторизованный пользователь админом
const isAdmin = (req, res, next) => {
  // Сначала вызываем verifyToken, а внутри проверяем роль
  verifyToken(req, res, () => {
    if (req.user.role === 'admin') {
      next(); // Это админ — разрешаем действие
    } else {
      res.status(403).json({ message: 'Nuh huh, ur not admin' });
    }
  });
};

module.exports = { verifyToken, isAdmin };