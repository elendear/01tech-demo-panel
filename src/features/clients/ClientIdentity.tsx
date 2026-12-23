import { Client } from "@/src/domain/data";

export function ClientIdentity({ client: p }: { client: Client }) {
  return (
    <span className="person">
      <span>
        {p.name}
        <small>{p.id}</small>
      </span>
    </span>
  );
}
