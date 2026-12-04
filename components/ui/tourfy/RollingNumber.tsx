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
  // Mientras gira, los digitos se ven difuminados (desenfoque de movimiento).
  const [rolling, setRolling] = useState(false);
  useEffect(() => {
    let done: ReturnType<typeof setTimeout> | undefined;
    const id = requestAnimationFrame(() => {
      setShown(digit);
      setRolling(true);
      done = setTimeout(() => setRolling(false), 1100 + Math.min(column - 1, 6) * 45);
    });
    return () => {
      cancelAnimationFrame(id);
      if (done) clearTimeout(done);
    };
  }, [digit, column]);
  const delay = `${Math.min(column - 1, 6) * 45}ms`;
  return (
    <span className="tf-roll-digit" aria-hidden="true">
      <span
        className={rolling ? "tf-roll-strip is-rolling" : "tf-roll-strip"}
        style={{ transform: `translateY(-${shown * 10}%)`, transitionDelay: delay, animationDelay: delay }}
      >
        {"0123456789".split("").map((n) => (
          <span key={n}>{n}</span>
        ))}
      </span>
    </span>
  );
}
