import assert from "node:assert/strict";
import test from "node:test";
import { fromRows, toRows } from "../lib/tours/priceRows.ts";

const CUR = ["CRC", "USD"];

test("agrupa el mismo tipo de cliente en las dos monedas", () => {
  const rows = toRows([
    { label: "Adulto", amount: 30000, currency: "CRC" },
    { label: "Adulto", amount: 60, currency: "USD" },
    { label: "Niño", amount: 15000, currency: "CRC" },
  ], CUR);
  assert.deepEqual(rows, [
    { label: "Adulto", amounts: { CRC: 30000, USD: 60 } },
    { label: "Niño", amounts: { CRC: 15000 } },
  ]);
});

test("ida y vuelta conserva el orden y los vacios", () => {
  const rows = [{ label: "Adulto", amounts: { USD: 60, CRC: NaN } }, { label: "", amounts: { CRC: NaN } }, { label: "", amounts: { USD: 5 } }];
  const back = toRows(fromRows(rows, CUR), CUR);
  assert.equal(back.length, 2);
  assert.deepEqual(back[0].amounts, { CRC: NaN, USD: 60 });
  assert.deepEqual(back[1].amounts, { CRC: NaN, USD: 5 });
});

test("dos filas vacias seguidas no se juntan", () => {
  assert.equal(toRows(fromRows([{ label: "", amounts: { CRC: NaN } }, { label: "", amounts: { CRC: NaN } }], CUR), CUR).length, 2);
});

test("una moneda que no es de la agencia queda suelta", () => {
  const rows = toRows([{ label: "Adulto", amount: 30000, currency: "CRC" }, { label: "Adulto", amount: 50, currency: "EUR" }], CUR);
  assert.equal(rows.length, 2);
});

test("con una sola moneda cada precio es su fila", () => {
  assert.equal(toRows([{ label: "A", amount: 1, currency: "CRC" }, { label: "A", amount: 2, currency: "USD" }], ["CRC"]).length, 2);
});
