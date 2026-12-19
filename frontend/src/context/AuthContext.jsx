import { useMemo, useState } from 'react';
import api from '../services/api';
import { AuthContext } from './authContextStore';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('apiwatch_user')); } catch { return null; }
  });

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('apiwatch_token', data.data.token);
    localStorage.setItem('apiwatch_user', JSON.stringify(data.data.user));
    setUser(data.data.user);
  };

  const register = async (name, email, password) => {
    const { data } = await api.post('/auth/register', { name, email, password });
    localStorage.setItem('apiwatch_token', data.data.token);
    localStorage.setItem('apiwatch_user', JSON.stringify(data.data.user));
    setUser(data.data.user);
  };

  const logout = () => {
    localStorage.removeItem('apiwatch_token');
    localStorage.removeItem('apiwatch_user');
    setUser(null);
  };

  const value = useMemo(() => ({ user, login, register, logout }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
