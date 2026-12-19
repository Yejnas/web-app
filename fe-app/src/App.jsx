import { useEffect, useState } from 'react';
import { getTeams, createTeam, deleteTeam, deletePlayer, loginAdmin, getPlayers, createPlayer } from './api';
const POSITIONS = [
  'GK',  // Goalkeeper
  'CB',  // Center Back
  'LB',  // Left Back
  'RB',  // Right Back
  'CDM', // Central Defensive Midfielder
  'CM',  // Central Midfielder
  'CAM', // Central Attacking Midfielder
  'LW',  // Left Winger
  'RW',  // Right Winger
  'CF',  // Center Forward
  'ST'   // Striker
];
function App() {
  // Авторизация
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Команды и форма создания
  const [teams, setTeams] = useState([]);
  const [name, setName] = useState('');
  const [captain, setCaptain] = useState('');
  const [desc, setDesc] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const [players, setPlayers] = useState([]);
  const [fullName, setFullName] = useState('');
  const [position, setPosition] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [status, setStatus] = useState('Active');
  const [teamId, setTeamId] = useState('');
  const [playerPhoto, setPlayerPhoto] = useState(null);
  const [positions, setPositions] = useState([]);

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

  const loadPlayers = async () => {
    try {
      const data = await getPlayers();
      setPlayers(data);
    } catch (err) {
      console.error('Error loading players:', err);
    }
  };

  useEffect(() => {
    loadTeams();
    loadPlayers();
  }, []);

  const togglePosition = (pos) => {
    setPositions((prev) => {
      if (prev.includes(pos)) {
        return prev.filter((item) => item !== pos); // всегда можно снять выбор
      }
      if (prev.length >= 3) {
        return prev; // уже выбрано 3 — новые не добавляем
      }
      return [...prev, pos];
    });
  };
  
  // Вход (Login)
  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const data = await loginAdmin(username, password);
      if (data.token) {
        localStorage.setItem('token', data.token);
        setToken(data.token); // Сразу обновляем интерфейс
        setUsername('');
        setPassword('');
      }
    } catch (err) {
      setAuthError(err.response?.data?.message || 'Ошибка входа. Проверь name и пароль.');
    }
  };

  // Выход (Logout)
  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken('');
  };

  // Создание команды
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('captain', captain);
      formData.append('desc', desc);
      if (selectedFile) formData.append('logo', selectedFile);

      await createTeam(formData, token);

      setName('');
      setDesc('');
      setCaptain('');
      setSelectedFile(null);
      e.target.reset();
      loadTeams();
    } catch (err) {
      console.error('Error creating team:', err);
      alert('Failed to create team. Check console (F12) for details.');
    }
  };

  const handleCreatePlayer = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) return;

    try {
      const formData = new FormData();
      formData.append('fullName', fullName);
      formData.append('position', JSON.stringify(positions));
      if (birthDate) formData.append('birthDate', birthDate);
      if (status) formData.append('status', status);
      if (teamId) formData.append('team', teamId);
      if (playerPhoto) formData.append('photo', playerPhoto);

      await createPlayer(formData, token);

      setFullName('');
      setPositions([]);
      setBirthDate('');
      setTeamId('');
      setPlayerPhoto(null);
      e.target.reset();
      loadPlayers();
    } catch (err) {
      console.error('Error creating player:', err);
      alert('Failed to create player. Check console (F12) for details.');
    }
  };
  // Удаление команды
  const handleDelete = async (id) => {
    try {
      await deleteTeam(id, token);
      setTeams((prevTeams) => prevTeams.filter((team) => team._id !== id));
    } catch (err) {
      console.error('Error deleting team:', err);
      alert('Failed to delete team.');
    }
  };
  
  // Удаление игрока
  const handleDeletePl = async (id) => {
    try {
      await deletePlayer(id, token);
      setPlayers((prevPlayers) => prevPlayers.filter((player) => player._id !== id));
    } catch (err) {
      console.error('Error deleting player:', err);
      alert('Failed to delete player.');
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1 style={{ margin: 0 }}>Football Teams</h1>
        {token && (
          <button onClick={handleLogout} style={{ cursor: 'pointer', padding: '6px 12px' }}>
            Logout
          </button>
        )}
      </div>

      {/* Если НЕ авторизован — показываем форму входа */}
      {!token ? (
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '30px', padding: '16px', border: '1px solid #444', borderRadius: '8px' }}>
          <h3 style={{ margin: '0 0 8px 0' }}>Admin Login</h3>
          <input
            type="text"
            placeholder="Name"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {authError && <p style={{ color: '#ff6b6b', margin: 0 }}>{authError}</p>}
          <button type="submit" style={{ cursor: 'pointer' }}>Login</button>
        </form>
      ) : (
        /* Если авторизован — показываем форму создания команды */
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
            placeholder="Captain"
            value={captain}
            onChange={(e) => setCaptain(e.target.value)}
          />
          <input
            type="text"
            placeholder="Description"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            required
          />
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setSelectedFile(e.target.files[0])}
          />
          <button type="submit" style={{ cursor: 'pointer' }}>Create Team</button>
        </form>
      )}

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
              {team.desc && <p>{team.desc}</p>}
              {token && (
                <button onClick={() => handleDelete(team._id)} style={{ color: 'red', cursor: 'pointer' }}>
                  Delete
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <hr style={{ margin: '40px 0' }} />
    <h2>Players</h2>

    {token && (
      <form onSubmit={handleCreatePlayer} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '30px' }}>
        <input
          type="text"
          placeholder="Full Name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />
        <div>
        <p style={{ margin: '0 0 6px 0', fontSize: '14px' }}>Positions:</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {POSITIONS.map((pos) => {
            const isSelected = positions.includes(pos);
            return (
              <button
                type="button"
                key={pos}
                onClick={() => togglePosition(pos)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '16px',
                  cursor: 'pointer',
                  border: '1px solid #888',
                  backgroundColor: isSelected ? '#4caf50' : 'transparent',
                  color: isSelected ? '#fff' : 'inherit',
                }}
              >
                {pos}
              </button>
            );
          })}
        </div>
      </div>
        <input
          type="date"
          value={birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
        />
        <input
          type="text"
          placeholder="Status (e.g. Active, Injured)"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        />
        <select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
          <option value="">Select Team (optional)</option>
          {teams.map((t) => (
            <option key={t._id} value={t._id}>{t.name}</option>
          ))}
        </select>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setPlayerPhoto(e.target.files[0])}
        />
        <button type="submit" style={{ cursor: 'pointer' }}>Create Player</button>
      </form>
    )}

    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
      {players.map((player) => (
        <div key={player._id} style={{ border: '1px solid #ddd', borderRadius: '8px', padding: '12px', textAlign: 'center' }}>
          {player.photo && (
            <img
              src={player.photo}
              alt={player.fullName}
              style={{ width: '100px', height: '100px', objectFit: 'cover', borderRadius: '50%', marginBottom: '10px' }}
            />
          )}
          <h3>{player.fullName}</h3>
          {player.position?.length > 0 && <p>Position: {player.position.join(', ')}</p>}
          {player.team && <p>Team: {player.team.name}</p>}
          {player.status && <p>Status: {player.status}</p>}
          {token && (
                <button onClick={() => handleDeletePl(player._id)} style={{ color: 'red', cursor: 'pointer' }}>
                  Delete
                </button>
              )}
        </div>
      ))}
    </div>
    </div>
  );
}

export default App;