import { beforeEach, describe, expect, it, vi } from "vitest";

/** Tabla referral_system_partners en memoria, con la PK en workspace_id (como en 0196). */
let partners: { workspace_id: string; group_id: string }[] = [];

function partnersTable() {
  const filters: [string, string][] = [];
  const rows = () => partners.filter((r) => filters.every(([k, v]) => r[k as keyof typeof r] === v));
  const query = {
    select: () => query,
    eq: (k: string, v: string) => {
      filters.push([k, v]);
      return query;
    },
    maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
    then: (resolve: (v: unknown) => unknown) => resolve({ data: rows(), error: null }),
    upsert: async (row: { workspace_id: string; group_id: string }) => {
      if (!partners.some((r) => r.workspace_id === row.workspace_id)) partners.push(row);
      return { data: null, error: null };
    },
  };
  return query;
}

vi.mock("@/lib/supabase/service-role", () => ({ createServiceRoleClient: () => ({ from: () => partnersTable() }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/contacts/match", () => ({ findOrCreateContact: vi.fn() }));
vi.mock("@/lib/asesorias/responseExtraction", () => ({ extractAsesoriaResponses: vi.fn() }));
vi.mock("@/lib/asesorias/autoStartConversation", () => ({ autoStartReferralConversationIfEligible: vi.fn() }));
vi.mock("@/lib/asesorias/referralExport/runner", () => ({ triggerReferralExport: vi.fn() }));

const { getReferralSystemGroup } = await import("./referralSystem");

describe("getReferralSystemGroup", () => {
  beforeEach(() => {
    partners = [
      { workspace_id: "adripuc", group_id: "g-compartido" },
      { workspace_id: "sujey", group_id: "g-compartido" },
    ];
  });

  it("devuelve el grupo compartido con todas sus cuentas", async () => {
    expect(await getReferralSystemGroup("sujey")).toEqual({ groupId: "g-compartido", workspaceIds: ["adripuc", "sujey"] });
  });

  it("a una cuenta sin sistema le crea un grupo propio, solo con ella", async () => {
    const group = await getReferralSystemGroup("cuenta-nueva");
    expect(group?.workspaceIds).toEqual(["cuenta-nueva"]);
    expect(group?.groupId).not.toBe("g-compartido");
    expect(partners.filter((r) => r.workspace_id === "cuenta-nueva")).toHaveLength(1);
  });

  it("no le crea un segundo grupo la próxima vez", async () => {
    const first = await getReferralSystemGroup("cuenta-nueva");
    const second = await getReferralSystemGroup("cuenta-nueva");
    expect(second?.groupId).toBe(first?.groupId);
    expect(partners.filter((r) => r.workspace_id === "cuenta-nueva")).toHaveLength(1);
  });
});
