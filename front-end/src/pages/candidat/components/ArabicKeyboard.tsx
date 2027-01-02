import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Delete, X } from 'lucide-react';

interface ArabicKeyboardProps {
  input: HTMLInputElement;            // le champ arabe actif
  onChange: (value: string) => void;  // renvoie le nouveau texte du champ
  onClose: () => void;
}

const LIGNES = [
  ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د'],
  ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط', 'ذ'],
  ['ئ', 'ء', 'ؤ', 'ر', 'ى', 'ة', 'و', 'ز', 'ظ', 'أ', 'إ', 'آ'],
];

const ArabicKeyboard: React.FC<ArabicKeyboardProps> = ({ input, onChange, onClose }) => {
  const panelRef = useRef<HTMLDivElement>(null);

  // Fermer si on clique (ou si on passe avec Tab) en dehors du champ et du clavier
  useEffect(() => {
    const handleOutside = (e: Event) => {
      const target = e.target as Node;
      if (!panelRef.current?.contains(target) && !input.contains(target)) onClose();
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('focusin', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('focusin', handleOutside);
    };
  }, [input, onClose]);

  // Si le clavier cache le champ, on fait défiler la page jusqu'à lui
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const panelHeight = panelRef.current?.offsetHeight || 0;
      if (input.getBoundingClientRect().bottom > window.innerHeight - panelHeight - 16) {
        input.scrollIntoView({ block: 'center' });
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [input]);

  // Remplace le texte entre debut et fin, puis remet le curseur au bon endroit
  const remplacer = (debut: number, fin: number, texte: string) => {
    onChange(input.value.slice(0, debut) + texte + input.value.slice(fin));
    const position = debut + texte.length;
    window.requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(position, position);
    });
  };

  const ecrire = (texte: string) => {
    const debut = input.selectionStart ?? input.value.length;
    const fin = input.selectionEnd ?? debut;
    remplacer(debut, fin, texte);
  };

  const effacer = () => {
    const debut = input.selectionStart ?? input.value.length;
    const fin = input.selectionEnd ?? debut;
    if (debut !== fin) remplacer(debut, fin, '');            // efface la sélection
    else if (debut > 0) remplacer(debut - 1, debut, '');     // efface la lettre avant le curseur
  };

  // createPortal : place le clavier directement dans la page, pour rester fixé en bas de l'écran
  // onMouseDown + preventDefault : le champ garde le curseur quand on clique sur une touche
  return createPortal(
    <div ref={panelRef} className="cd-clavier" role="group" aria-label="Clavier arabe" onMouseDown={(e) => e.preventDefault()}>
      <div className="cd-clavier-corps">
        {LIGNES.map((ligne, index) => (
          <div key={index} className="cd-clavier-rang">
            {ligne.map((lettre) => (
              <button key={lettre} type="button" className="cd-touche" onClick={() => ecrire(lettre)}>{lettre}</button>
            ))}
          </div>
        ))}
        <div className="cd-clavier-rang">
          <button type="button" className="cd-touche cd-touche-action" onClick={onClose}><X className="cd-icon" /> Fermer</button>
          <button type="button" className="cd-touche cd-touche-espace" onClick={() => ecrire(' ')}>Espace</button>
          <button type="button" className="cd-touche cd-touche-action" onClick={effacer}><Delete className="cd-icon" /> Effacer</button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ArabicKeyboard;
