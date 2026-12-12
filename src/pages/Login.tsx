import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import ThemeToggle from '../components/Themetoggle';
import './Login.css';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/dashboard');
    } catch {
      setError('Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page bp-login">
      <div className="bp-login__toggle"><ThemeToggle /></div>
      <div className="login-card bp-login__card">
        <p className="bp-login__eyebrow">Admin only</p>
        <h1>Dashboard login</h1>
        <p className="bp-login__sub">Sign in to edit projects, skills and messages.</p>
        {error && <div className="err" role="alert">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="bp-login__field">
            <label htmlFor="login-username">Username</label>
            <input
              id="login-username"
              value={username}
              onChange={e => setUsername(e.target.value)}
              autoComplete="username"
              required
              autoFocus
            />
          </div>
          <div className="bp-login__field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>
          <button type="submit" className="bp-login__submit" disabled={loading}>
            {loading ? 'Logging in...' : 'Login →'}
          </button>
        </form>
        <Link className="bp-login__back" to="/">← Back to the site</Link>
      </div>
    </div>
  );
}
