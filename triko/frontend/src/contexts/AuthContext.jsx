import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('triko_token');
    if (token) {
      authAPI
        .getProfile()
        .then((res) => setUser(res.data))
        .catch(() => {
          localStorage.removeItem('triko_token');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    localStorage.setItem('triko_token', res.data.access_token);
    const profile = await authAPI.getProfile();
    setUser(profile.data);
    redirectByRole(profile.data);
  };

  const register = async (data) => {
    await authAPI.register(data);
    // After registration, log in
    await login(data.email, data.password);
  };

  const logout = () => {
    localStorage.removeItem('triko_token');
    setUser(null);
    navigate('/login');
  };

  const refreshProfile = async () => {
    const res = await authAPI.getProfile();
    setUser(res.data);
    return res.data;
  };

  const redirectByRole = (u) => {
    if (u.verification_status !== 'approved') {
      navigate('/pending');
      return;
    }
    switch (u.role) {
      case 'commuter':
        navigate('/commuter');
        break;
      case 'driver':
        navigate('/driver');
        break;
      case 'admin':
        navigate('/admin');
        break;
      default:
        navigate('/login');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
