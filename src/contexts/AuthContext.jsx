import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Function to refresh the token
  const refreshAuthToken = async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) return false;
      
      const response = await authService.refreshToken(refreshToken);
      if (response.token) {
        localStorage.setItem('token', response.token);
        return true;
      }
      return false;
    } catch (err) {
      console.error("Token refresh error:", err);
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      return false;
    }
  };

  useEffect(() => {
    // Check if user is logged in from localStorage and validate with backend
    const checkAuthStatus = async () => {
      try {
        const token = localStorage.getItem('token');
        if (token) {
          try {
            // If we have a token, try to get the current user from the backend
            const userData = await authService.getCurrentUser();
            setUser(userData);
          } catch (err) {
            // If token is invalid, try to refresh it
            const refreshed = await refreshAuthToken();
            if (refreshed) {
              // Try again with the new token
              const userData = await authService.getCurrentUser();
              setUser(userData);
            } else {
              // If refresh fails, clear everything
              localStorage.removeItem('token');
              localStorage.removeItem('refreshToken');
              setUser(null);
            }
          }
        }
      } catch (err) {
        console.error("Auth validation error:", err);
        // If all fails, clear tokens
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    
    checkAuthStatus();
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await authService.login({ email, password });
      
      if (response.token) {
        localStorage.setItem('token', response.token);
        
        // Store refresh token if available
        if (response.refreshToken) {
          localStorage.setItem('refreshToken', response.refreshToken);
        }
        
        setUser(response.user);
        return { success: true, user: response.user };
      } else {
        throw new Error(response.message || 'Login failed');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
      return { success: false, message: err.message || 'Invalid credentials' };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      // Even if the server logout fails, clear local state
      setUser(null);
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
    }
  };

  const resetPassword = async (email) => {
    try {
      const response = await authService.resetPassword({ email });
      return { success: true, message: 'Password reset email sent' };
    } catch (err) {
      return { success: false, message: err.message || 'Password reset failed' };
    }
  };

  const value = {
    user,
    login,
    logout,
    resetPassword,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};



