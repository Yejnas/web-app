import { useEffect, useState } from 'react';
import { getTeams, createTeam, deleteTeam } from './api';

function App() {
  // 1. Состояния для данных и формы
  const [teams, setTeams] = useState([]);
  const [name, setName] = useState('');
  const [captain, setCaptain] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);

  // Функция загрузки списка команд (вынесли отдельно, чтобы вызывать и при старте, и после создания)
  const loadTeams = async () => {
    try {
      setLoading(true);
      const data = await getTeams();
      setTeams(data);
    } catch (err) {
      console.error('Error loading teams:', err);
    } finally {
      setLoading(false);
    }
  };

  // Загружаем команды ровно 1 раз при открытии страницы
  useEffect(() => {
    loadTeams();
  }, []);

  // 2. Обработчик создания команды с логотипом
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      const formData = new FormData();
      formData.append('name', name);
      if (captain) formData.append('captain', captain);
      if (selectedFile) formData.append('logo', selectedFile);

      const token = localStorage.getItem('token') || '';
      await createTeam(formData, token);

      // Очищаем форму и обновляем список на экране
      setName('');
      setCaptain('');
      setSelectedFile(null);
      e.target.reset(); // Сбрасывает выбранный файл в <input type="file">
      loadTeams();
    } catch (err) {
      console.error('Error creating team:', err);
      alert('Failed to create team. Check console (F12) for details.');
    }
  };

  // 3. Обработчик удаления команды
  const handleDelete = async (id) => {
    try {
      const token = localStorage.getItem('token') || '';
      await deleteTeam(id, token);

      // Мгновенно убираем удалённую команду со страницы без лишнего запроса
      setTeams((prevTeams) => prevTeams.filter((team) => team._id !== id));
    } catch (err) {
      console.error('Error deleting team:', err);
      alert('Failed to delete team.');
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px', fontFamily: 'sans-serif' }}>
      <h1>Football Teams</h1>

      {/* Форма создания */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '30px' }}>
        <input
          type="text"
          placeholder="Team Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder="Captain (optional)"
          value={captain}
          onChange={(e) => setCaptain(e.target.value)}
        />
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setSelectedFile(e.target.files[0])}
        />
        <button type="submit">Create Team</button>
      </form>

      {/* Галерея / Список команд */}
      {loading ? (
        <p>Loading teams...</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
          {teams.map((team) => (
            <div key={team._id} style={{ border: '1px solid #ddd', borderRadius: '8px', padding: '12px', textAlign: 'center' }}>
              {team.logo && (
                <img
                  src={team.logo}
                  alt={team.name}
                  style={{ width: '100px', height: '100px', objectFit: 'contain', marginBottom: '10px' }}
                />
              )}
              <h3>{team.name}</h3>
              {team.captain && <p>Captain: {team.captain}</p>}
              <button onClick={() => handleDelete(team._id)} style={{ color: 'red', cursor: 'pointer' }}>
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;