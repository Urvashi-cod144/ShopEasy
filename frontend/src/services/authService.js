
import axios from 'axios';

const API_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api';

const authAPI = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Register user
const register = async (userData) => {
  const response = await authAPI.post(
    '/auth/register',
    userData
  );

  localStorage.setItem(
    'shopkartToken',
    response.data.token
  );

  localStorage.setItem(
    'shopkartUser',
    JSON.stringify(response.data.user)
  );

  return response.data;
};

// Login user
const login = async (userData) => {
  const response = await authAPI.post(
    '/auth/login',
    userData
  );

  localStorage.setItem(
    'shopkartToken',
    response.data.token
  );

  localStorage.setItem(
    'shopkartUser',
    JSON.stringify(response.data.user)
  );

  return response.data;
};

// Verify logged-in user with backend
const getMe = async (token) => {
  const response = await authAPI.get(
    '/auth/me',
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  );

  return response.data;
};

// Logout user
const logout = () => {
  localStorage.removeItem('shopkartToken');
  localStorage.removeItem('shopkartUser');
};

const authService = {
  register,
  login,
  getMe,
  logout
};

export default authService;
