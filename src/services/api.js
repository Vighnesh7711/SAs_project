import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

// Create axios instance with default config
const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Attach Authorization header from localStorage token
axiosInstance.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {}
  return config;
});

// Response interceptor for error handling
axiosInstance.interceptors.response.use(
  (response) => response.data,
  (error) => {
    // Extract the error message properly
    const errorMessage = 
      typeof error.response?.data === 'object' && error.response?.data?.message
        ? error.response.data.message
        : typeof error.response?.data === 'string'
          ? error.response.data
          : `Request failed: ${error.message}`;
    
    // Create an error object with the extracted message
    const customError = new Error(errorMessage);
    
    // Attach the original response for more detailed error handling if needed
    customError.response = error.response;
    customError.status = error.response?.status;
    
    throw customError;
  }
);

export const api = {
  get: (path, config = {}) => axiosInstance.get(path, config),
  post: (path, body, config = {}) => axiosInstance.post(path, body, config),
  put: (path, body, config = {}) => axiosInstance.put(path, body, config),
  patch: (path, body, config = {}) => axiosInstance.patch(path, body, config),
  delete: (path, config = {}) => axiosInstance.delete(path, config),
};

// Health check
export async function checkHealth() {
  return api.get('/health');
}

// Authentication
export const authService = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  // No server logout route; clear client state only
  logout: async () => Promise.resolve({ success: true }),
  getCurrentUser: () => api.get('/auth/me'),
  refreshToken: (refreshToken) => api.post('/auth/refresh-token', { refreshToken }),
  resetPassword: (email) => api.post('/auth/reset-password', { email })
};

// Profile management
export const profileService = {
  getProfile: () => api.get('/profiles/me'),
  linkStudentProfile: (rollNumber) => api.post('/profiles/link-student', { rollNumber })
};

// Students
export const studentService = {
  // Accept optional query params (e.g., { limit: 10000 } to fetch all)
  getAll: (params = {}) => api.get('/students', { params }),
  getById: (id) => api.get(`/students/${id}`),
  create: (data) => api.post('/students', data),
  update: (id, data) => api.put(`/students/${id}`, data),
  delete: (id) => api.delete(`/students/${id}`)
};

// Results
export const resultService = {
  getAll: () => api.get('/results'),
  getByStudentId: (studentId) => api.get(`/results/student/${studentId}`),
  create: (data) => api.post('/results', data),
  update: (id, data) => api.put(`/results/${id}`, data),
  delete: (id) => api.delete(`/results/${id}`)
};

// Subjects
export const subjectService = {
  getAll: () => api.get('/subjects'),
  getById: (id) => api.get(`/subjects/${id}`),
  create: (data) => api.post('/subjects', data),
  update: (id, data) => api.put(`/subjects/${id}`, data),
  delete: (id) => api.delete(`/subjects/${id}`)
};

// Teachers
export const teacherService = {
  getAll: () => api.get('/teachers'),
  getById: (id) => api.get(`/teachers/${id}`),
};



