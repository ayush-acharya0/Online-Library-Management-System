import { formatLabel } from "../../lib/format.js";
import { STATUS_TONES } from "../../lib/constants.js";
import { Badge } from "./Badge.jsx";

export function StatusBadge({ status }) {
  return (
    <Badge tone={STATUS_TONES[status] ?? "neutral"} dot>
      {formatLabel(status)}
    </Badge>
  );
}
