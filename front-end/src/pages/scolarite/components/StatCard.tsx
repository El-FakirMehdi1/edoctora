import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  icon: LucideIcon;
  value: number;
  label: string;
  variante: 'total' | 'attente' | 'recu' | 'valide';
}

export const StatCard: React.FC<StatCardProps> = ({ icon: Icon, value, label, variante }) => {
  return (
    <div className={`sc-stat sc-stat-${variante}`}>
      <Icon className="sc-stat-icon" aria-hidden="true" />
      <p className="sc-stat-value">{value}</p>
      <p className="sc-stat-label">{label}</p>
    </div>
  );
};

export default StatCard;
