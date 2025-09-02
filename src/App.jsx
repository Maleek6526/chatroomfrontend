import { useState } from 'react';
import axios from 'axios';
import ChatRoom from './components/ChatRoom.jsx';

function App() {
  const [username, setUsername] = useState('');
  const [user, setUser] = useState(null);

  const handleJoin = async () => {
    if (!username) return;
    try {
      const response = await axios.post(`${process.env.VITE_BACKEND_URL || 'https://your-backend.onrender.com'}/api/users`, { username });
      setUser(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center">
      {!user ? (
        <div className="bg-white p-6 rounded shadow-md">
          <input
            type="text"
            placeholder="Enter username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="border p-2 mb-4 w-full"
          />
          <button onClick={handleJoin} className="bg-blue-500 text-white p-2 rounded w-full">
            Join Chat
          </button>
        </div>
      ) : (
        <ChatRoom user={user} />
      )}
    </div>
  );
}

export default App;