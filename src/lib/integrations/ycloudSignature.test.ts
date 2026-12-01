import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyYCloudSignatureHeader, YCLOUD_SIGNATURE_TOLERANCE_SECONDS } from "./ycloud";

const SECRET = "whsec_test";
const BODY = '{"id":"evt_1","type":"whatsapp.inbound_message.received"}';
const NOW = 1_800_000_000;

function sign(t: number, body: string, secret = SECRET) {
  return `t=${t},s=${createHmac("sha256", secret).update(`${t}.${body}`).digest("hex")}`;
}

describe("verifyYCloudSignatureHeader", () => {
  it("acepta una firma válida", () => {
    expect(verifyYCloudSignatureHeader(sign(NOW, BODY), BODY, SECRET, NOW)).toBe(true);
  });

  it("acepta la firma en mayúsculas y con espacios", () => {
    const header = sign(NOW, BODY).replace("s=", " s=").toUpperCase().replace("T=", "t=").replace(" S=", " s=");
    expect(verifyYCloudSignatureHeader(header, BODY, SECRET, NOW)).toBe(true);
  });

  it("rechaza si cambia un byte del body", () => {
    expect(verifyYCloudSignatureHeader(sign(NOW, BODY), BODY.replace("evt_1", "evt_2"), SECRET, NOW)).toBe(false);
  });

  it("rechaza si el secreto es otro", () => {
    expect(verifyYCloudSignatureHeader(sign(NOW, BODY, "otro"), BODY, SECRET, NOW)).toBe(false);
  });

  it("rechaza un timestamp viejo (replay)", () => {
    const t = NOW - YCLOUD_SIGNATURE_TOLERANCE_SECONDS - 1;
    expect(verifyYCloudSignatureHeader(sign(t, BODY), BODY, SECRET, NOW)).toBe(false);
  });

  it("rechaza header ausente, malformado o secreto vacío", () => {
    expect(verifyYCloudSignatureHeader(null, BODY, SECRET, NOW)).toBe(false);
    expect(verifyYCloudSignatureHeader("basura", BODY, SECRET, NOW)).toBe(false);
    expect(verifyYCloudSignatureHeader(`t=${NOW}`, BODY, SECRET, NOW)).toBe(false);
    expect(verifyYCloudSignatureHeader(`t=abc,s=00`, BODY, SECRET, NOW)).toBe(false);
    expect(verifyYCloudSignatureHeader(sign(NOW, BODY), BODY, "", NOW)).toBe(false);
  });
});
