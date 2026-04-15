/**
 * Maps technical role keys to user-friendly titles for UI display.
 */
export const getFriendlyRole = (role?: string): string => {
  if (!role) return 'Employee';
  
  const map: Record<string, string> = {
    'ADMIN': 'Admin',
    'HR': 'HR Manager',
    'MANAGER': 'Manager',
    'USER': 'Employee',
    'EMPLOYEE': 'Employee',
    'CEO': 'CEO',
    'CTO': 'CTO',
    'CFO': 'CFO',
    'COO': 'COO',
    'TEAM_LEAD': 'Team Lead',
    'SUPERVISOR': 'Supervisor',
  };

  const normalizedRole = role.toUpperCase();
  if (map[normalizedRole]) return map[normalizedRole];

  // Fallback: Capitalize and replace underscores
  return role
    .toLowerCase()
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};
