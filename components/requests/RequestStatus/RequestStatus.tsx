import Badge, { type BadgeType } from "@/components/ui/Badge";
import {
  REQUEST_STATUS_LABELS,
  type RequestStatusValue,
} from "@/lib/request-history";

interface RequestStatusConfig {
  type: BadgeType;
}

/**
 * Correspondencia estado real del modelo → variante existente del Badge (§5.7):
 * - `pending`   → `pending`
 * - `confirmed` → `success`
 * - `completed` → `review`
 * - `cancelled` → `canceled`
 */
const STATUS_CONFIG: Record<RequestStatusValue, RequestStatusConfig> = {
  pending: { type: "pending" },
  confirmed: { type: "success" },
  completed: { type: "review" },
  cancelled: { type: "canceled" },
};

export interface RequestStatusProps {
  status: RequestStatusValue;
}

/**
 * Estado de una solicitud: delega el color, la forma y el indicador en el
 * Badge del UI Kit (sin duplicar su lógica visual) y la etiqueta en
 * `REQUEST_STATUS_LABELS`.
 */
export default function RequestStatus({ status }: RequestStatusProps) {
  const { type } = STATUS_CONFIG[status];

  return (
    <Badge type={type} showIndicator>
      {REQUEST_STATUS_LABELS[status]}
    </Badge>
  );
}
