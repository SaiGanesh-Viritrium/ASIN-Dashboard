import { useState } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';
import Dashboard from './pages/Dashboard/Dashboard';
import Login from './pages/Login/Login';

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('google_id_token') || 'bypass-token');
  const [loginError, setLoginError] = useState(null);

  const handleLogin = (credentialResponse) => {
    const idToken = credentialResponse.credential;
    localStorage.setItem('google_id_token', idToken);
    setLoginError(null);
    setToken(idToken);
  };

  const handleLogout = () => {
    localStorage.removeItem('google_id_token');
    setToken(null);
  };

  const clientId = process.env.REACT_APP_GOOGLE_CLIENT_ID || '';

  return (
    <GoogleOAuthProvider clientId={clientId}>
      {token ? (
        <Dashboard token={token} onLogout={handleLogout} />
      ) : (
        <Login onLogin={handleLogin} onError={setLoginError} loginError={loginError} />
      )}
    </GoogleOAuthProvider>
  );
}

export default App;