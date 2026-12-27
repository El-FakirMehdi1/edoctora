import { accessForRequest } from './authService';
import { isTokenExpired } from '@/utils/authUtils';
import { clearSession } from '@/utils/session';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Create axios instance with base URL
const instance = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  withCredentials: false
});

// La déclaration historique @types/axios ne reconnaît que les promesses de sa propre interface.
type Configuration = Parameters<Parameters<typeof instance.interceptors.request.use>[0]>[0]
const requetes = instance.interceptors.request as unknown as {
  use: (ajouter:(config:Configuration)=>Promise<Configuration>)=>number
}

requetes.use(
  async (config) => {
    const present=localStorage.getItem('accessToken')
    const token = present ? await accessForRequest() :
      localStorage.getItem('access_token') || localStorage.getItem('token');
    if (present && !token) throw new Error("Session expirée, reconnectez-vous.")
    if (token && !isTokenExpired(token)) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if(token && isTokenExpired(token)) {
      throw new Error("Session expirée. Reconnectez-vous pour continuer.")
    }
    return config;
  }
);

// Response interceptor
instance.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response) {
      // The server responded with a status code outside the 2xx range
      const { status } = error.response;
      if (status === 401 && originalRequest?.headers?.Authorization === "Bearer "+localStorage.getItem("accessToken")) {
        clearSession();
        window.location.assign('/login');
        return Promise.reject(error);
      }
      switch (status) {
        case 403: {


          error.friendlyMessage = "Accès refusé. Veuillez vous connecter pour accéder à cette ressource.";
          // Check if token exists
          const token = localStorage.getItem('accessToken') || 
                        localStorage.getItem('access_token') || 
                        localStorage.getItem('token');
          if (!token) {

            setTimeout(() => {
              window.location.href = '/login';
            }, 2000);
          }
          break;
        }
        case 404:
          error.friendlyMessage = "La ressource demandée n'existe pas.";
          break;
        case 500:
          error.friendlyMessage = "Une erreur serveur s'est produite. Veuillez réessayer plus tard.";
          break;
        default:
          error.friendlyMessage = "Une erreur s'est produite. Veuillez réessayer.";
      }
    } else if (error.request) {
      // The request was made but no response was received

      error.friendlyMessage = "Pas de réponse du serveur. Veuillez vérifier votre connexion internet.";
    } else {
      // Something happened in setting up the request

      error.friendlyMessage = "Erreur lors de la préparation de la requête.";
    }
    
    return Promise.reject(error);
  }
);

//url: Export API methods
//config: optional axios config like headers etc.
//data: request body for POST and PUT requests
export const api = {
  get: (url, config) => instance.get(url, config),
  post: (url, data, config) => instance.post(url, data, config),
  put: (url, data, config) => instance.put(url, data, config),
  patch: (url, data, config) => instance.patch(url, data, config),
  delete: (url, config) => instance.delete(url, config)
};

// Alias for backward compatibility
export const apiClient = instance;
export default instance;