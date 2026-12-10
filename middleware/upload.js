const multer = require('multer');
const path = require('path');

// 1. Настраиваем правила хранения файлов на жёстком диске
const storage = multer.diskStorage({
  // Куда сохранять файл
  destination: (req, file, cb) => {
    // Первый аргумент null — ошибок нет, второй — путь к папке
    cb(null, 'uploads/');
  },
  // Как назвать файл, чтобы два разных "avatar.jpg" не перезаписали друг друга
  filename: (req, file, cb) => {
    // Генерируем уникальную приставку: текущее время в мс + случайное число
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9);
    // path.extname(file.originalname) вырезает расширение исходного файла (например, '.png')
    cb(null, uniqueName + path.extname(file.originalname));
  }
});

// 2. Фильтр безопасности: разрешаем загружать ТОЛЬКО картинки
const fileFilter = (req, file, cb) => {
  // file.mimetype содержит тип файла, например 'image/jpeg' или 'image/png'
  if (file.mimetype.startsWith('image/')) {
    cb(null, true); // Принимаем файл
  } else {
    cb(new Error('Разрешена загрузка только изображений!'), false); // Отклоняем
  }
};

// 3. Собираем готовый инструмент upload
const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // Ограничение размера файла: максимум 5 МБ
});

module.exports = upload;