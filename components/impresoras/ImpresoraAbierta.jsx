'use client';

import { createElement, useEffect } from 'react';

export default function ImpresoraAbierta({
  progreso,
  texto,
  color,
  pausado = false,
  ancho = 280,
  className,
  style,
}) {
  useEffect(() => {
    // Se carga solo en el navegador: usa WebGL y no existe en el servidor.
    import(/* webpackIgnore: true */ '/impresoras/impresora-abierta.js').catch(console.error);
  }, []);

  return (
    <div
      className={className}
      style={{
        width: ancho,
        maxWidth: '100%',
        minHeight: typeof ancho === 'number' ? ancho + 21 : undefined,
        ...style,
      }}
    >
      {createElement('impresora-abierta', {
        progreso: progreso == null ? undefined : String(progreso),
        texto,
        color,
        pausado: pausado ? '' : undefined,
        style: { display: 'block', width: '100%' },
      })}
    </div>
  );
}
