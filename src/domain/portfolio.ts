import { symbols, type Client } from "./data";
import { cents } from "./finance";

// Static demo quotes in EUR. The simulation changes cash, never client holdings.
export function positions(p: Client) {
  return Array.from({ length: 3 + (p.i % 3) }, (_, j) => {
    const index = (p.i + j) % symbols.length;
    const quantity = 2 + ((p.i + j * 3) % 12);
    const price = [164.35, 141.86, 641.2, 185.45, 535.1, 1253.2, 101.3][index];
    const average = [158.12, 144.23, 622, 169.15, 544.35, 1237.1, 90.84][index];
    const value = (cents(price) * quantity) / 100;
    const pnl = ((cents(price) - cents(average)) * quantity) / 100;
    return { symbol: symbols[index], quantity, price, average, value, pnl };
  });
}

export function portfolioValue(p: Client) {
  return (
    (cents(p.cash) + positions(p).reduce((sum, x) => sum + cents(x.value), 0)) /
    100
  );
}
