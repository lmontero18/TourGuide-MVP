"use client";

import { useEffect, useState } from "react";

// Numero que gira como el contador de un carro: cada digito es una columna
// 0-9 que se desliza hasta su valor. Al aparecer arranca de 0 y cuando el
// numero cambia (una venta nueva) gira del valor viejo al nuevo. Sirve con
// cualquier texto ya formateado ("1.120 US$", "45%", "3"): solo giran los
// digitos, el resto queda fijo. Con "reducir movimiento" no se anima (CSS).
export function RollingNumber({ value }: { value: string }) {
  const chars = [...value];
  // Columnas contadas desde la derecha: al pasar de 980 a 1.020 las unidades
  // siguen siendo la misma columna y giran en vez de aparecer de golpe.
  return (
    <span className="tf-roll">
      <span className="tf-sr">{value}</span>
      {chars.map((ch, i) => {
        const fromRight = chars.length - i;
        return /\d/.test(ch) ? (
          <Digit key={`d${fromRight}`} digit={Number(ch)} column={fromRight} />
        ) : (
          <span key={`s${fromRight}-${ch}`} aria-hidden="true">
            {ch}
          </span>
        );
      })}
    </span>
  );
}

function Digit({ digit, column }: { digit: number; column: number }) {
  // Monta en 0 y al cuadro siguiente pasa al digito real: asi la transicion
  // de CSS hace el giro tambien la primera vez.
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(digit));
    return () => cancelAnimationFrame(id);
  }, [digit]);
  return (
    <span className="tf-roll-digit" aria-hidden="true">
      <span
        className="tf-roll-strip"
        style={{ transform: `translateY(-${shown * 10}%)`, transitionDelay: `${Math.min(column - 1, 6) * 45}ms` }}
      >
        {"0123456789".split("").map((n) => (
          <span key={n}>{n}</span>
        ))}
      </span>
    </span>
  );
}
