import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  icon: LucideIcon;
  value: number;
  label: string;
  variante: 'total' | 'attente' | 'recu' | 'valide';
}

export const StatCard: React.FC<StatCardProps> = ({ icon: Icon, value, label, variante }) => {
  // Effet 3D : l'inclinaison dépend de la position de la souris dans la carte
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const carte = e.currentTarget;
    const rect = carte.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    carte.style.setProperty('--sc-ry', `${x * 18}deg`);
    carte.style.setProperty('--sc-rx', `${-y * 18}deg`);
  };

  return (
    <div className={`sc-stat sc-stat-${variante}`} onMouseMove={handleMouseMove}>
      <Icon className="sc-stat-icon" aria-hidden="true" />
      <p className="sc-stat-value">{value}</p>
      <p className="sc-stat-label">{label}</p>
    </div>
  );
};

export default StatCard;
