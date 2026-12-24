import { Buffer } from "node:buffer";
import {
  createCipheriv, createDecipheriv, createPublicKey, diffieHellman,
  generateKeyPairSync, hkdfSync, randomBytes,
} from "node:crypto";
import { expect, it, vi } from "vitest";
import { createEncryptedFetch } from "./apiResponseEncryption";

const base = "https://api.example.test/api";
const header = "X-MobilesX-Client-Key";
const bytes = (value) => Buffer.from(value, "base64url");
const jsonPost = { method: "POST", headers: { "Content-Type": "application/json" } };

// Use a disposable Node crypto peer to check the browser's Web Crypto format.
function peer(respond) {
  const pair = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const bootstrap = vi.fn(() => Response.json({
    enabled: true, version: 1, algorithm: "ECDH-P256+HKDF-SHA256+AES-256-GCM",
    publicKey: pair.publicKey.export({ format: "der", type: "spki" }).toString("base64url"),
  }));
  const send = vi.fn(async (request) => {
    if (request === base + "/crypto/public-key") return bootstrap();
    const publicKey = createPublicKey({
      key: bytes(request.headers.get(header)), type: "spki", format: "der",
    });
    const shared = diffieHellman({ privateKey: pair.privateKey, publicKey });
    const key = hkdfSync("sha256", shared, "MobilesX API response ECDH v1", "AES-256-GCM", 32);
    let payload;
    if (request.body) {
      expect(request.headers.get("content-type")).toBe("application/vnd.mobilesx.encrypted+json");
      const body = await request.json();
      expect(body).toMatchObject({ encrypted: true, version: 1, algorithm: "AES-256-GCM" });
      const decipher = createDecipheriv("aes-256-gcm", key, bytes(body.iv));
      decipher.setAuthTag(bytes(body.tag));
      payload = JSON.parse(Buffer.concat([decipher.update(bytes(body.data)), decipher.final()]).toString());
    }
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    const data = Buffer.concat([cipher.update(JSON.stringify({ ok: true, payload })), cipher.final()]);
    const envelope = {
      encrypted: true, version: 1, algorithm: "AES-256-GCM", iv: iv.toString("base64url"),
      tag: cipher.getAuthTag().toString("base64url"), data: data.toString("base64url"),
    };
    return respond ? respond(envelope) : Response.json(envelope);
  });
  return { call: createEncryptedFetch(send, [base]), send, bootstrap };
}

it("negotiates once for concurrent reads and encrypted UTF-8 writes", async () => {
  const { call, bootstrap, send } = peer();
  const payload = { price: "₹19,999", brand: "फ़ोन" };
  const [read, write] = await Promise.all([
    call(base + "/smartphones"),
    call(base + "/smartphones/finder", { ...jsonPost, body: JSON.stringify(payload) }),
  ]);
  expect(bootstrap).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledTimes(3);
  expect(await read.json()).toEqual({ ok: true });
  expect(await write.json()).toEqual({ ok: true, payload });
});

it("keeps encrypted error status and drops ciphertext-specific headers", async () => {
  const { call } = peer((data) => Response.json(data, {
    status: 422, headers: { "content-length": "100", "etag": "ciphertext", "retry-after": "12" },
  }));
  const res = await call(base + "/smartphones");
  expect(res.status).toBe(422);
  expect(res.headers.get("etag")).toBeNull();
  expect(res.headers.get("content-length")).toBeNull();
  expect(res.headers.get("retry-after")).toBe("12");
  expect(await res.json()).toEqual({ ok: true });
});

it("does not send product data during a failed key exchange", async () => {
  const send = vi.fn(() => Response.json({ enabled: false }, { status: 503 }));
  const call = createEncryptedFetch(send, [base]);
  await expect(call(base + "/smartphones/finder", { ...jsonPost, body: "{}" })).rejects.toThrow("unavailable");
  expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0][0]).toBe(base + "/crypto/public-key");
});

it.each(["plaintext", "invalid tag"])("rejects %s without replaying writes", async (failure) => {
  const { call, send, bootstrap } = peer((envelope) => Response.json(
    failure === "plaintext" ? { ok: true } : { ...envelope, tag: randomBytes(16).toString("base64url") },
  ));
  await expect(call(base + "/public/compare", { ...jsonPost, body: "{}" })).rejects.toThrow();
  expect(send).toHaveBeenCalledTimes(2);
  await expect(call(base + "/smartphones")).rejects.toThrow();
  expect(bootstrap).toHaveBeenCalledTimes(2);
});

it("skips unrelated origins and XML and respects a cancelled request", async () => {
  const send = vi.fn(() => new Response("ok"));
  const call = createEncryptedFetch(send, [base]);
  for (const url of ["https://example.org/api/test", base + "/sitemap.xml", base + "/news-sitemap.xml"]) {
    expect(await (await call(url)).text()).toBe("ok");
    expect(send).toHaveBeenLastCalledWith(url, undefined);
  }
  await expect(call(base + "/search", { signal: AbortSignal.abort() })).rejects.toMatchObject({ name: "AbortError" });
  expect(send).toHaveBeenCalledTimes(3);
});
