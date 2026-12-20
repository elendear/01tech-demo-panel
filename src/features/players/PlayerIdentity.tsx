import * as I from "lucide-react";
import { useTranslate } from "@/src/shared/language";
import { Player } from "@/src/domain/data";

export function PlayerIdentity({ player: p }: { player: Player }) {
  const tr = useTranslate();
  return (
    <span className="person">
      <span>
        {p.name}
        <small>{p.id}</small>
      </span>
      {p.vip && (
        <I.Crown
          fill="currentColor"
          aria-label={tr(p.vip)}
          className="gold"
          size={13}
        />
      )}
    </span>
  );
}
