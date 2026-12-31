export function clearSession() {
  for (const key of ['token', 'user', 'accessToken', 'access_token', 'refreshToken', 'refresh_token',
    'activeRole', 'selectedRole', 'userRole', 'authToken', 'currentRole', 'userInfo']) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
}
