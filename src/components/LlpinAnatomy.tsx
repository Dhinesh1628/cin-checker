import { LLPIN_LIMITS } from "../lib/llpinValidator";
import type { Segment } from "../types/identifier";
import { Anatomy } from "./Anatomy";

export function LlpinAnatomy({ segments }: { segments: Segment[] }) {
  return (
    <>
      <div className="md:max-w-md"><Anatomy segments={segments} /></div>
      <p className="mt-4 max-w-[62ch] text-sm text-muted">{LLPIN_LIMITS}</p>
    </>
  );
}
