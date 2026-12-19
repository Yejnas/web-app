import axios from 'axios';

// Создаём настроенный экземпляр Axios
const api = axios.create({
  baseURL: '/api', // Теперь везде пишем просто '/teams' вместо '/api/teams'
});

// Пример GET-запроса (получаем список команд)
export const getTeams = async () => {
  const response = await api.get('/teams');
  return response.data; // Возвращаем уже готовый массив команд из MongoDB
};

// Пример GET-запроса (получаем список игроков)
export const getPlayers = async () => {
  const response = await api.get('/players');
  return response.data; // Возвращаем уже готовый массив игроков из MongoDB
};

// POST-запрос с файлом (FormData)
export const createTeam = async (formData, token) => {
  const response = await api.post('/teams', formData, {
    headers: {
      // Говорим серверу, что внутри не JSON, а форма с файлом
      'Content-Type': 'multipart/form-data',
      // Передаём JWT-токен админа (если включена защита isAdmin)
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data;
};


// DELETE-запрос по ID
export const deleteTeam = async (id, token) => {
  const response = await api.delete(`/teams/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data;
};

// DELETE-запрос по ID
export const deletePlayer = async (id, token) => {
  const response = await api.delete(`/players/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data;
};


// POST-запрос для входа (получаем JWT-токен)
export const loginAdmin = async (username, password) => {
  const response = await api.post('/login', { username, password });
  return response.data; // вернёт { message, token, user }
};

// POST-запрос для создания игрока с фото
export const createPlayer = async (formData, token) => {
  const response = await api.post('/players', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data;
};

export default api;