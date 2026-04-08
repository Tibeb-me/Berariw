import axios from 'axios'

const API_URL = 'https://berariw.negattech.com/api';

export const authService = {
  login: async (email, password) => {
    const response = await axios.post(`${API_URL}/login.php`, {
      email,
      password
    })
    return response.data
  },

  signup: async (userData) => {
    const response = await axios.post(`${API_URL}/signup.php`, userData)
    return response.data
  },

  logout: () => {
    localStorage.removeItem('user')
  }
}