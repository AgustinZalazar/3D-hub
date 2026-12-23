import type { CSSProperties, ReactElement } from 'react';

export interface ImpresoraAbiertaProps {
  /** De 0 a 100. Sin este valor, la animación queda en loop. */
  progreso?: number | null;
  /** Reemplaza "Imprimiendo…". Con "" se oculta. */
  texto?: string;
  /** Color del filamento, por ejemplo "#2fa36b". */
  color?: string;
  pausado?: boolean;
  /** Píxeles, o un valor CSS como "100%". Por defecto, 280. */
  ancho?: number | string;
  className?: string;
  style?: CSSProperties;
}

export default function ImpresoraAbierta(props: ImpresoraAbiertaProps): ReactElement;
