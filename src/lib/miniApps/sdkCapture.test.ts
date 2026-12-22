import { describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/public/sdk.js/route";

type Field = { id?: string; name?: string; type?: string; value: string };

/** Corre el sdk.js servido en un window/document mínimo y devuelve lo que mandaría al CRM. */
async function captureWith(fields: Field[]) {
  const source = await (await GET()).text();
  const fetchMock = vi.fn(() => Promise.resolve({ json: () => ({}) }));
  const win: Record<string, unknown> = { location: { href: "https://example.test/app" } };
  const doc = { addEventListener: () => {}, currentScript: null, querySelector: () => null };
  new Function("window", "document", "fetch", source)(win, doc, fetchMock);

  const sdk = win.GrowthLink as { init: (c: object) => void; captureForm: (el: object) => void };
  sdk.init({ appId: "app-test", apiKey: "k", endpoint: "https://example.test/leads" });
  const elements = fields.map((f) => ({ tagName: "INPUT", disabled: false, type: f.type ?? "text", id: f.id ?? "", name: f.name ?? "", value: f.value }));
  sdk.captureForm({ querySelectorAll: () => elements });

  const call = fetchMock.mock.calls[0] as unknown as [string, { body: string }] | undefined;
  return call ? JSON.parse(call[1].body) : null;
}

describe("sdk.js — captura automática de leads", () => {
  it("reconoce campos con prefijo lead (lead-name / lead-phone / lead-email)", async () => {
    const payload = await captureWith([
      { id: "lead-name", value: "Ana García" },
      { id: "lead-phone", type: "tel", value: "4421234567" },
      { id: "lead-email", type: "email", value: "ana@correo.com" },
    ]);
    expect(payload).toMatchObject({ nombre: "Ana García", whatsapp: "4421234567", email: "ana@correo.com" });
  });

  it("reconoce camelCase (leadName / leadPhone)", async () => {
    const payload = await captureWith([
      { id: "leadName", value: "Roberto Gómez" },
      { id: "leadPhone", type: "tel", value: "529991234567" },
    ]);
    expect(payload).toMatchObject({ nombre: "Roberto Gómez", whatsapp: "529991234567" });
  });

  it("sigue reconociendo name/whatsapp sin prefijo", async () => {
    const payload = await captureWith([
      { name: "name", value: "Mariana" },
      { name: "whatsapp", type: "tel", value: "2201049780" },
    ]);
    expect(payload).toMatchObject({ nombre: "Mariana", whatsapp: "2201049780" });
  });

  it("no recorta un prefijo lead que no deja un alias conocido", async () => {
    const payload = await captureWith([
      { id: "lead-name", value: "Ana" },
      { id: "lead-phone", value: "4421234567" },
      { id: "leadSource", value: "instagram" },
    ]);
    expect(payload).toMatchObject({ leadSource: "instagram" });
  });
});
