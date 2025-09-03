import React, { createContext, useContext, useState, useEffect } from 'react';
import { tursoDb } from '@/integrations/turso/client';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  created_at: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (email: string, password: string, firstName: string, lastName: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check if user is logged in on app start
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const userDataStr = localStorage.getItem('mori_user');
        if (userDataStr) {
          const userData = JSON.parse(userDataStr);
          // Verify token is still valid by checking user exists
          const dbUser = await tursoDb.getUserById(userData.id);
          if (dbUser) {
            setUser(dbUser);
          } else {
            localStorage.removeItem('mori_user');
          }
        }
      } catch (error) {
        console.error('Auth check error:', error);
        localStorage.removeItem('mori_user');
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const register = async (email: string, password: string, firstName: string, lastName: string) => {
    try {
      setIsLoading(true);
      
      // Check if user already exists
      const existingUser = await tursoDb.getUserByEmail(email);
      if (existingUser) {
        return { success: false, error: 'User with this email already exists' };
      }

      // Simple password hashing (in real app, use bcrypt)
      const hashedPassword = btoa(password + 'mori_salt_2024');
      
      const userId = await tursoDb.createUser({
        email,
        password: hashedPassword,
        firstName,
        lastName
      });

      const newUser = await tursoDb.getUserById(userId);
      if (newUser) {
        setUser(newUser);
        localStorage.setItem('mori_user', JSON.stringify(newUser));
        return { success: true };
      }

      return { success: false, error: 'Failed to create user' };
    } catch (error) {
      console.error('Registration error:', error);
      return { success: false, error: 'Registration failed' };
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      
      const dbUser = await tursoDb.getUserByEmail(email);
      if (!dbUser) {
        return { success: false, error: 'User not found' };
      }

      // Simple password verification
      const hashedPassword = btoa(password + 'mori_salt_2024');
      if (dbUser.password !== hashedPassword) {
        return { success: false, error: 'Invalid password' };
      }

      // Remove password from user object
      const { password: _, ...userWithoutPassword } = dbUser;
      setUser(userWithoutPassword as User);
      localStorage.setItem('mori_user', JSON.stringify(userWithoutPassword));
      
      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Login failed' };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('mori_user');
  };

  const value = {
    user,
    login,
    register,
    logout,
    isLoading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};