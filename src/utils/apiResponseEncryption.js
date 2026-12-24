// MobilesX v1 wire format, shared by the browser and Vite's Node prerenderer.
// Only public keys leave their respective runtimes.
const KEY_PATH = "/api/crypto/public-key";
const CLIENT_HEADER = "X-MobilesX-Client-Key";
const ENCRYPTED_JSON = "application/vnd.mobilesx.encrypted+json";
const encoder = new TextEncoder();
const algorithm = "AES-256-GCM";
const curve = { name: "ECDH", namedCurve: "P-256" };

function encode(bytes) {
  let text = "";
  for (let start = 0; start < bytes.length; start += 8192) {
    text += String.fromCharCode(...bytes.subarray(start, start + 8192));
  }
  return btoa(text).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function decode(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new Error("Invalid MobilesX envelope encoding");
  }
  if (Uint8Array.fromBase64) {
    return Uint8Array.fromBase64(value, { alphabet: "base64url" });
  }
  const decoded = atob(value.replaceAll("-", "+").replaceAll("_", "/"));
  const bytes = new Uint8Array(decoded.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = decoded.charCodeAt(i);
  return bytes;
}

async function negotiate(origin, fetchImpl) {
  const { protocol, hostname } = new URL(origin);
  if (protocol !== "https:" && !["localhost", "127.0.0.1", "[::1]"].includes(hostname)) {
    throw new Error("The MobilesX API requires HTTPS outside localhost");
  }
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error("Web Crypto is required for the MobilesX API");
  const response = await fetchImpl(origin + KEY_PATH, {
    cache: "no-store",
    credentials: "omit",
    redirect: "error",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(10000),
  });
  const config = response.ok && await response.json();
  if (config?.enabled !== true || config.version !== 1 ||
      config.algorithm !== "ECDH-P256+HKDF-SHA256+AES-256-GCM") {
    throw new Error("MobilesX API encryption is unavailable");
  }
  const server = await subtle.importKey("spki", decode(config.publicKey), curve, false, []);
  const client = await subtle.generateKey(curve, false, ["deriveBits"]);
  const secret = await subtle.deriveBits({ name: "ECDH", public: server }, client.privateKey, 256);
  const material = await subtle.importKey("raw", secret, "HKDF", false, ["deriveKey"]);
  const key = await subtle.deriveKey({
    name: "HKDF", hash: "SHA-256",
    salt: encoder.encode("MobilesX API response ECDH v1"),
    info: encoder.encode(algorithm),
  }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  return {
    key,
    publicKey: encode(new Uint8Array(await subtle.exportKey("spki", client.publicKey))),
  };
}

async function encryptBody(request, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = await request.arrayBuffer();
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, body));
  return JSON.stringify({
    version: 1, encrypted: true, algorithm,
    iv: encode(iv), data: encode(sealed.subarray(0, -16)), tag: encode(sealed.subarray(-16)),
  });
}

async function openResponse(response, key) {
  const envelope = await response.json();
  if (envelope?.encrypted !== true || envelope.version !== 1 || envelope.algorithm !== algorithm) {
    throw new Error("Expected an encrypted MobilesX API response");
  }
  const iv = decode(envelope.iv);
  const tag = decode(envelope.tag);
  if (iv.length !== 12 || tag.length !== 16) throw new Error("Invalid MobilesX encryption parameters");
  const data = decode(envelope.data);
  const sealed = new Uint8Array(data.length + tag.length);
  sealed.set(data);
  sealed.set(tag, data.length);
  const body = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, sealed);
  const headers = new Headers(response.headers);
  for (const header of ["content-length", "content-encoding", "etag"]) headers.delete(header);
  headers.set("content-type", "application/json; charset=utf-8");
  return new Response(body, { status: response.status, statusText: response.statusText, headers });
}

// Share one pending handshake per origin. Aborting a single search must not
// cancel unrelated requests waiting for that same handshake.
export function createEncryptedFetch(fetchImpl, apiBases, pageOrigin) {
  const origins = new Set(apiBases.map((base) => new URL(base, pageOrigin).origin));
  const sessions = new Map();

  return async function encryptedFetch(input, init) {
    const url = new URL(input instanceof Request ? input.url : input, pageOrigin);
    if (!origins.has(url.origin) || !url.pathname.startsWith("/api/") ||
        url.pathname === KEY_PATH || url.pathname === "/api/crypto/image" ||
        url.pathname === "/api/sitemap.xml" || url.pathname === "/api/news-sitemap.xml") {
      return fetchImpl(input, init);
    }

    const request = new Request(input instanceof Request ? input : url, init);
    request.signal.throwIfAborted();
    const origin = url.origin;
    if (!sessions.has(origin)) {
      sessions.set(origin, negotiate(origin, fetchImpl).catch((error) => {
        sessions.delete(origin);
        throw error;
      }));
    }
    const session = sessions.get(origin);
    const { key, publicKey } = await session;
    request.signal.throwIfAborted();
    const headers = new Headers(request.headers);
    headers.set(CLIENT_HEADER, publicKey);
    const options = { headers, cache: "no-store", redirect: "error" };
    const type = headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (request.body && (type === "application/json" || type?.endsWith("+json"))) {
      if (!["POST", "PUT", "PATCH"].includes(request.method)) {
        throw new Error("Unsupported MobilesX JSON request method");
      }
      options.body = await encryptBody(request, key);
      headers.set("content-type", ENCRYPTED_JSON);
      headers.delete("content-length");
    }
    const response = await fetchImpl(new Request(request, options));
    if (request.method === "HEAD" || response.status === 204 || response.status === 205) return response;
    try {
      return await openResponse(response, key);
    } catch (error) {
      // Renegotiate on the next call after rotation. Never replay a write or
      // retry without encryption, even when negotiation or decoding fails.
      if (!request.signal.aborted && sessions.get(origin) === session) sessions.delete(origin);
      throw error;
    }
  };
}
