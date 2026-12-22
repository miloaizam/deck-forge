import {
  Backpack,
  Ban,
  Castle,
  CircleDot,
  Coins,
  Flag,
  Hand,
  HandCoins,
  Handshake,
  Medal,
  Shield,
  Skull,
  Swords,
  Wheat,
  type LucideIcon,
} from "lucide-react";

import type { Contador, Zona } from "@/lib/mesa/table";

/** Cada zona de la mesa: tenue en el tablero si esta vacia, y en los menus. */
export const ICONO_ZONA: Record<Zona, LucideIcon> = {
  ataque: Swords,
  defensa: Shield,
  apoyo: Handshake,
  reserva: Coins,
  oroPagado: HandCoins,
  castillo: Castle,
  cementerio: Skull,
  destierro: Ban,
  soporte: Backpack,
  mano: Hand,
};

/** Cada contador, sobre la carta y en «Marcas…». */
export const ICONO_CONTADOR: Record<Contador, LucideIcon> = {
  honor: Medal,
  conquista: Flag,
  alimento: Wheat,
  generico: CircleDot,
};
