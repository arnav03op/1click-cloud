/**
 * Reads the roles array saved in localStorage and checks for ROLE_ADMIN.
 * Falls back gracefully to false if nothing is stored.
 */
export function isAdmin() {
  try {
    const roles = JSON.parse(localStorage.getItem('roles') || '[]');
    return Array.isArray(roles) && roles.includes('ROLE_ADMIN');
  } catch {
    return false;
  }
}

export function getRoles() {
  try {
    return JSON.parse(localStorage.getItem('roles') || '[]');
  } catch {
    return [];
  }
}
