import { describe, it, expect } from "vitest";
import { DIVISION_KEYS, type DivisionKey } from "./divisions";
import { nextStep, type CouncilRung, type Ladders } from "./ranks";

// The division ladders.
//
// nextStep() decides what a member may ask for. The cases that matter: the
// ladders never bleed into one another, and a main branch stops at its top
// rung (no division feeds into another right now).

const rung = (
  division: DivisionKey,
  roleId: string,
  points: number
): CouncilRung => ({
  id: `id-${roleId}`,
  division,
  roleId,
  label: roleId,
  points,
  band: "",
  requiresApplication: false,
  applicationUrl: "",
});

const empty = () =>
  Object.fromEntries(DIVISION_KEYS.map((k) => [k, []])) as unknown as Ladders;

const LADDERS: Ladders = {
  ...empty(),
  clerical: [rung("clerical", "c-lr", 0), rung("clerical", "c-mr", 100), rung("clerical", "c-hr", 300)],
  operational: [rung("operational", "o-lr", 0), rung("operational", "o-mr", 50)],
};

describe("nextStep", () => {
  it("climbs within the member's own division only", () => {
    const at = nextStep(LADDERS, "clerical", 120, "c-lr");
    expect(at.current?.roleId).toBe("c-lr");
    expect(at.next?.roleId).toBe("c-mr");
    expect(at.toDivision).toBe("clerical");
    expect(at.eligible).toBe(true);
  });

  it("does not read a rank from another division's ladder", () => {
    // An Operational role means nothing on the Clerical ladder: unranked there.
    const at = nextStep(LADDERS, "clerical", 500, "o-mr");
    expect(at.current).toBeNull();
    expect(at.next?.roleId).toBe("c-lr");
  });

  it("stops at the top of a main branch — above it is handpicked", () => {
    for (const [division, top] of [
      ["clerical", "c-hr"],
      ["operational", "o-mr"],
    ] as const) {
      const at = nextStep(LADDERS, division, 10_000, top);
      expect(at.next).toBeNull();
      expect(at.toDivision).toBeNull();
    }
  });
});
