import React, { createContext, useContext, useState, useEffect } from 'react';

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

  // Mock data for demonstration - in real app, this would come from API
  const mockUsers = [
    { id: 1, username: 'admin', password: 'admin123', role: 'admin', name: 'Admin User', email: 'admin@school.com' },
    { id: 2, username: 'teacher1', password: 'teacher123', role: 'teacher', name: 'John Smith', email: 'john@school.com', subjects: ['Mathematics', 'Physics'] },
    { id: 3, username: 'student1', password: 'student123', role: 'student', name: 'Alice Johnson', email: 'alice@school.com', studentId: 'STU001', class: 'Grade 10A' },
    { id: 4, username: 'teacher2', password: 'teacher123', role: 'teacher', name: 'Sarah Wilson', email: 'sarah@school.com', subjects: ['English', 'History'] },
    { id: 5, username: 'student2', password: 'student123', role: 'student', name: 'Bob Brown', email: 'bob@school.com', studentId: 'STU002', class: 'Grade 10B' }
  ];

  useEffect(() => {
    // Check if user is logged in from localStorage
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    setLoading(true);
    
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const foundUser = mockUsers.find(u => u.username === username && u.password === password);
    
    if (foundUser) {
      const userData = { ...foundUser };
      delete userData.password; // Don't store password
      setUser(userData);
      localStorage.setItem('user', JSON.stringify(userData));
      setLoading(false);
      return { success: true, user: userData };
    } else {
      setLoading(false);
      return { success: false, message: 'Invalid credentials' };
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  const resetPassword = async (email) => {
    // Simulate password reset
    await new Promise(resolve => setTimeout(resolve, 1000));
    const userExists = mockUsers.find(u => u.email === email);
    return { success: !!userExists, message: userExists ? 'Password reset email sent' : 'Email not found' };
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



