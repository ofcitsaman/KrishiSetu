import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types/index.js';

interface AuthContextType {
  currentUser: User | null;
  isAuthenticated: boolean;
  login: (userId: string) => Promise<User | null>;
  logout: () => void;
  availableUsers: User[];
  loading: boolean;
  loginModalOpen: boolean;
  setLoginModalOpen: (open: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  useEffect(() => {
    fetch('/api/auth/users')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data.length > 0) {
          setAvailableUsers(data.data);
          const savedUserId = localStorage.getItem('krishisetu_user_id');
          if (savedUserId) {
            const found = data.data.find((u: User) => u.id === savedUserId);
            if (found) {
              loadUserProfile(found.id);
              return;
            }
          }
          // Default: If no saved session, start with default demo farmer session or logged in session
          // To ensure smooth first impression with full role profile loaded:
          const defaultUser = data.data[0];
          loadUserProfile(defaultUser.id);
        }
      })
      .catch(err => console.error('Error fetching users:', err))
      .finally(() => setLoading(false));
  }, []);

  const loadUserProfile = async (userId: string): Promise<User | null> => {
    setLoading(true);
    try {
      const res = await fetch(`/api/auth/user/${userId}`);
      const data = await res.json();
      if (data.success) {
        setCurrentUser(data.data);
        localStorage.setItem('krishisetu_user_id', data.data.id);
        return data.data;
      }
    } catch (err) {
      console.error('Error loading profile:', err);
    } finally {
      setLoading(false);
    }
    return null;
  };

  const login = async (userId: string): Promise<User | null> => {
    const user = await loadUserProfile(userId);
    setLoginModalOpen(false);
    return user;
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('krishisetu_user_id');
  };

  const isAuthenticated = currentUser !== null;

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated,
        login,
        logout,
        availableUsers,
        loading,
        loginModalOpen,
        setLoginModalOpen
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
