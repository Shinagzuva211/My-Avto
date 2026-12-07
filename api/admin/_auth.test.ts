/// <reference types="node" />
import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  SESSION_COOKIE,
  createSession,
  parseCookies,
  verifyCredentials,
  verifySession,
  type ServerEnv,
} from "./_auth.js";
import { handleAdminRequest, type AdminRequest } from "./_handler.js";

const env: ServerEnv = {
  ADMIN_EMAIL: "Admin@HodiyAvto.uz",
  ADMIN_PASSWORD: "s3cret-password",
  SESSION_SECRET: "x".repeat(48),
  NODE_ENV: "test",
  VITE_API_URL: "http://localhost:5000",
};

function request(overrides: Partial<AdminRequest> = {}): AdminRequest {
  return { method: "GET", path: "/me", headers: {}, ...overrides };
}

describe("admin session", () => {
  it("parolni faqat serverda tekshiradi", () => {
    expect(verifyCredentials("admin@hodiyavto.uz", "s3cret-password", env)).toBe(true);
    expect(verifyCredentials("admin@hodiyavto.uz", "wrong", env)).toBe(false);
    expect(verifyCredentials("wrong@hodiyavto.uz", "s3cret-password", env)).toBe(false);
    expect(verifyCredentials("admin@hodiyavto.uz", "s3cret-password", {})).toBe(false);
  });

  it("imzolangan sessiyani yaratadi va tasdiqlaydi", () => {
    const user = { id: "1", email: "admin@hodiyavto.uz", role: "admin" as const };
    const { token } = createSession(user, env);
    expect(verifySession(token, env)).toEqual(user);
    expect(verifySession(token, { ...env, SESSION_SECRET: "y".repeat(48) })).toBeNull();
    expect(verifySession(`${token}tampered`, env)).toBeNull();
    expect(verifySession(undefined, env)).toBeNull();
  });

  it("eskirgan sessiyani rad etadi", () => {
    const user = { id: "1", email: "admin@hodiyavto.uz", role: "admin" as const };
    const { token } = createSession(user, env);
    void token;
    const expired = Buffer.from(
      JSON.stringify({ ...user, exp: Math.floor(Date.now() / 1000) - 1 })
    ).toString("base64url");
    const signature = createHmac("sha256", env.SESSION_SECRET!).update(expired).digest("base64url");
    expect(verifySession(`${expired}.${signature}`, env)).toBeNull();
  });
});

describe("admin API handler", () => {
  it("login javobida token yo'q, faqat HttpOnly cookie bor", async () => {
    const response = await handleAdminRequest(
      request({
        method: "POST",
        path: "/login",
        body: { email: "admin@hodiyavto.uz", password: "s3cret-password" },
      }),
      env
    );

    expect(response.status).toBe(200);
    expect(JSON.parse(response.body)).toEqual({
      user: { id: "1", email: "admin@hodiyavto.uz", role: "admin" },
    });
    const cookie = response.headers["Set-Cookie"];
    expect(cookie).toContain(`${SESSION_COOKIE}=`);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).not.toContain("Secure");
    expect(response.body).not.toContain("password");
  });

  it("noto'g'ri parolda cookie yuborilmaydi", async () => {
    const response = await handleAdminRequest(
      request({
        method: "POST",
        path: "/login",
        body: { email: "admin@hodiyavto.uz", password: "wrong" },
      }),
      env
    );
    expect(response.status).toBe(401);
    expect(response.headers["Set-Cookie"]).toBeUndefined();
  });

  it("proxy faqat autentifikatsiyalangan so'rovlarni o'tkazadi", async () => {
    const originalFetch = globalThis.fetch;
    let called = false;
    globalThis.fetch = async () => {
      called = true;
      return new Response(JSON.stringify([{ id: 1 }]), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };

    try {
      const unauthorized = await handleAdminRequest(request({ path: "/proxy", query: { path: "/cars" } }), env);
      expect(unauthorized.status).toBe(401);
      expect(called).toBe(false);

      const login = await handleAdminRequest(
        request({
          method: "POST",
          path: "/login",
          body: { email: "admin@hodiyavto.uz", password: "s3cret-password" },
        }),
        env
      );
      const cookie = login.headers["Set-Cookie"].split(";")[0];
      const authorized = await handleAdminRequest(
        request({ path: "/proxy", query: { path: "/cars" }, headers: { cookie } }),
        env
      );
      expect(authorized.status).toBe(200);
      expect(called).toBe(true);
      expect(parseCookies(cookie)[SESSION_COOKIE]).toBeTruthy();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("logout cookieni o'chiradi", async () => {
    const response = await handleAdminRequest(request({ method: "POST", path: "/logout" }), env);
    expect(response.status).toBe(200);
    expect(response.headers["Set-Cookie"]).toContain("Max-Age=0");
  });
});

function sessionCookieFor(env: ServerEnv): string {
  const { token } = createSession({ id: "1", email: "admin@hodiyavto.uz", role: "admin" }, env);
  return `${SESSION_COOKIE}=${token}`;
}

function fakeJwt(id: string): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: id, role: "admin", exp: Math.floor(Date.now() / 1000) + 3600 })
  ).toString("base64url");
  return `header.${payload}.signature`;
}

describe("admin auth proxy", () => {
  it("auth servisida admin bilan login qilib, JWT bilan foydalanuvchilarni oladi", async () => {
    const originalFetch = globalThis.fetch;
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const token = fakeJwt("admin-1");
    globalThis.fetch = async (input, init) => {
      const url = String(input);
      calls.push({ url, init });
      if (url === "https://auth-one.test/api/users/login") {
        return new Response(JSON.stringify({ token }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify([{ id: "u1", name: "Ali", email: "ali@test.uz" }]), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };

    try {
      const authEnv = { ...env, VITE_AUTH_API_URL: "https://auth-one.test" };
      const response = await handleAdminRequest(
        request({
          path: "/auth-proxy",
          query: { path: "/api/users" },
          headers: { cookie: sessionCookieFor(authEnv) },
        }),
        authEnv
      );

      expect(response.status).toBe(200);
      expect(JSON.parse(response.body)).toEqual([{ id: "u1", name: "Ali", email: "ali@test.uz" }]);

      const loginCall = calls.find((call) => call.url === "https://auth-one.test/api/users/login");
      expect(loginCall).toBeTruthy();
      expect(JSON.parse(String(loginCall?.init?.body))).toEqual({
        email: env.ADMIN_EMAIL,
        password: env.ADMIN_PASSWORD,
      });

      const usersCall = calls.find((call) => call.url === "https://auth-one.test/api/users");
      expect(new Headers(usersCall?.init?.headers).get("authorization")).toBe(`Bearer ${token}`);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("401 javobida tokenni yangilab qayta urinadi", async () => {
    const originalFetch = globalThis.fetch;
    let loginCount = 0;
    let usersCount = 0;
    globalThis.fetch = async (input) => {
      const url = String(input);
      if (url === "https://auth-two.test/api/users/login") {
        loginCount += 1;
        return new Response(JSON.stringify({ token: fakeJwt(`admin-${loginCount}`) }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      usersCount += 1;
      if (usersCount === 1) {
        return new Response(JSON.stringify({ error: "Invalid or expired token" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };

    try {
      const authEnv = { ...env, VITE_AUTH_API_URL: "https://auth-two.test" };
      const response = await handleAdminRequest(
        request({
          path: "/auth-proxy",
          query: { path: "/api/users" },
          headers: { cookie: sessionCookieFor(authEnv) },
        }),
        authEnv
      );

      expect(response.status).toBe(200);
      expect(JSON.parse(response.body)).toEqual([]);
      expect(loginCount).toBe(2);
      expect(usersCount).toBe(2);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("admin login muvaffaqiyatsiz bo'lsa tushunarli xatolik qaytaradi", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ error: "Invalid credentials" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      });

    try {
      const authEnv = { ...env, VITE_AUTH_API_URL: "https://auth-three.test" };
      const response = await handleAdminRequest(
        request({
          path: "/auth-proxy",
          query: { path: "/api/users" },
          headers: { cookie: sessionCookieFor(authEnv) },
        }),
        authEnv
      );

      expect(response.status).toBe(502);
      expect(JSON.parse(response.body)).toEqual({ error: "auth_token_unavailable" });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
