import { CIN_SEGMENTS } from "../lib/cinValidator";
import type { Segment } from "../types/identifier";
import { Anatomy } from "./Anatomy";

/** Shows where each segment sits, counting characters from 1. */
export function CinAnatomy({ segments, positions = false }: { segments: Segment[]; positions?: boolean }) {
  if (!positions) return <Anatomy segments={segments} />;
  return (
    <Anatomy
      segments={segments.map((s) => {
        const spec = CIN_SEGMENTS.find((x) => x.key === s.key);
        if (!spec) return s;
        const from = spec.start + 1;
        return { ...s, label: `${spec.label} (${from === spec.end ? from : `${from}–${spec.end}`})` };
      })}
    />
  );
}
