const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: { 
    type: String, 
    required: true, // Обязательное поле (без него база выдаст ошибку)
    trim: true      // Автоматически убирает случайные пробелы в начале и конце
  },
  email: { 
    type: String, 
    required: true, 
    unique: true,    // Запрещает регистрировать два аккаунта на одну почту
    lowercase: true  // Переводит "Admin@Mail.ru" в "admin@mail.ru"
  },
  password: { 
    type: String, 
    required: true 
  },
  role: { 
    type: String, 
    enum: ['user', 'admin'], 
    default: 'user'          
  },
  createdAt: { 
    type: Date, 
    default: Date.now // Если дату не передали, поставит текущее время
  }
});

// Превращаем схему в модель 'User' (в MongoDB создастся коллекция 'users')
module.exports = mongoose.model('User', userSchema);