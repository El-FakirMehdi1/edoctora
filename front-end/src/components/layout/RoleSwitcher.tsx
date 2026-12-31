import { Link } from 'react-router-dom';
import { Check, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getUserRolesFromToken, isTokenExpired } from '@/utils/authUtils';

const dashboards = {
  directeur_labo: { label: 'Directeur Labo', path: '/labo-dashboard' },
  professeur: { label: 'Professeur', path: '/professeur-dashboard' },
};

export type DashboardRole = keyof typeof dashboards;

interface RoleSwitcherProps {
  activeRole?: DashboardRole;
  children: React.ReactNode;
}

export default function RoleSwitcher({ activeRole, children }: RoleSwitcherProps) {
  if (!activeRole) return children;

  const token = localStorage.getItem('accessToken') || localStorage.getItem('access_token') || localStorage.getItem('token');
  if (isTokenExpired(token)) return null;

  const roles = getUserRolesFromToken(token);
  const current = dashboards[activeRole];
  const otherRole = activeRole === 'directeur_labo' ? 'professeur' : 'directeur_labo';
  if (!roles.includes(activeRole)) return null;
  if (!roles.includes(otherRole)) return children;

  const other = dashboards[otherRole];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" aria-label={`Changer de rôle, rôle actuel : ${current.label}`}>
          {current.label}
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="z-[60]">
        <DropdownMenuItem asChild>
          <Link to={current.path} aria-current="page" className="font-semibold">
            {current.label}
            <Check className="ml-auto h-4 w-4" aria-hidden="true" />
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to={other.path}>{other.label}</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
