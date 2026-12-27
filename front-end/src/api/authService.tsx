import { API_BASE_URL, GOOGLE_OAUTH_ENDPOINT } from '@/config/auth';

import { getTokenExpiration, isTokenExpired } from '@/utils/authUtils';
import { clearSession } from '@/utils/session';

let inFlight: { session:string; promise:Promise<string|null> } | undefined

// Les écrans protégés et les requêtes simultanées partagent le renouvellement signé par Spring.
export function accessForRequest():Promise<string|null> {
  const access = localStorage.getItem('accessToken')
  const session = localStorage.getItem('refreshToken')
  if (!session || !access || (getTokenExpiration(access) ?? 0) > Date.now()/1000+5)
    return Promise.resolve(access)
  if (inFlight?.session === session) return inFlight.promise
  const promise = refreshAccessToken(session).finally(()=>{
    if(inFlight?.session === session) inFlight=undefined
  })
  inFlight={session,promise}
  return promise
}

const refreshAccessToken = async (refreshToken:string): Promise<string | null> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/token/refresh/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh: refreshToken }),
    });

    if (refreshToken !== localStorage.getItem('refreshToken')) return null
    if (!response.ok) {
      if (response.status===401 || response.status===403) clearSession()
      return null
    }
    const data=await response.json()
    if (!data.access || isTokenExpired(data.access) || refreshToken !== localStorage.getItem('refreshToken')) return null
    localStorage.setItem('accessToken',data.access)
    return data.access
  } catch {
    return null
  }
};

// Utility function to get auth headers with automatic token refresh
const getAuthHeaders = async () => {
  const token = await accessForRequest();
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
};

// API Service for Authentication
export const authApi = {
  login: async (credentials) => {
    const response = await fetch(`${API_BASE_URL}/api/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Login failed');
    }

    const data = await response.json();
    
    // Store tokens in localStorage
    if (data.access) {
      localStorage.setItem('accessToken', data.access);
    }
    if (data.refresh) {
      localStorage.setItem('refreshToken', data.refresh);
    }
    
    return data;
  },
  
  register: async (userData) => {
    const response = await fetch(`${API_BASE_URL}/api/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Registration failed');
    }

    return response.json();
  },
  
  logout: async () => {
    // Clear tokens from localStorage
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    
    // Optionally, call backend logout endpoint
    try {
      await fetch(`${API_BASE_URL}/api/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
    } catch (error) {
      console.error('Logout error:', error);
    }
    
    // Redirect to login page
    window.location.href = '/login';
  },
  
  getCurrentUser: async () => {
    const headers = await getAuthHeaders();
    const response = await fetch(`${API_BASE_URL}/api/user/me`, {
      method: 'GET',
      headers: headers
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return response.json();
  },
  
  // Google OAuth login
  googleLogin: async (idToken: string) => {
    const response = await fetch(`${API_BASE_URL}${GOOGLE_OAUTH_ENDPOINT}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token: idToken }),
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Google login failed');
    }
    
    const data = await response.json();
    
    // Store tokens in localStorage
    if (data.access) {
      localStorage.setItem('accessToken', data.access);
    }
    if (data.refresh) {
      localStorage.setItem('refreshToken', data.refresh);
    }
    
    return data;
  }
};