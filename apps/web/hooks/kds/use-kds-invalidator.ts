import { useCallback } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { kdsKeys } from "@/lib/kds/kds-query-keys";
import { useCurrentOutletCode } from "@/lib/kds/kds-outlet";

/**
 * Returns a stable callback that invalidates all KDS list queries for the
 * current outlet. Use after any mutation that may have changed which orders
 * appear on which screen.
 */
export function useKdsInvalidator() {
  const outletCode = useCurrentOutletCode();
  const qc = useQueryClient();

  return useCallback(() => {
    qc.invalidateQueries({ queryKey: kdsKeys.lists(outletCode) });
  }, [qc, outletCode]);
}
