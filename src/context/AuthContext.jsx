/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

const savedUser = () => {
  try {
    return JSON.parse(localStorage.getItem('hp_user'));
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(savedUser);

  const save = (data) => {
    localStorage.setItem('hp_token', data.token);
    localStorage.setItem('hp_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const login = async (email, password) =>
    save((await api.post('/auth/login', { email, password })).data);

  const register = async (form) =>
    save((await api.post('/auth/register', form)).data);

  const logout = () => {
    localStorage.removeItem('hp_token');
    localStorage.removeItem('hp_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);