import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const GUEST_ONLY_PATHS = ["/login", "/register", "/forgot-password"];
// /reset-password used to require a Supabase session (established by the
// old magic-link recovery flow) — it's now a fully unauthenticated,
// OTP-code-driven flow (src/app/(auth)/reset-password/), authorized by its
// own httpOnly reset-token cookie instead, so it must NOT be gated here.
const PROTECTED_PREFIXES = ["/dashboard", "/select-workspace"];
const ACTIVE_WORKSPACE_COOKIE = "gl_active_workspace";

/** Rutas a las que una sesión con 2FA pendiente (aal1 con aal2 requerido)
 * sí puede entrar: el propio paso de verificación y el resto del flujo de
 * login, y los endpoints que no dependen de la sesión del usuario (webhooks,
 * crons, APIs públicas de mini apps). Todo lo demás exige el segundo factor,
 * incluidas las rutas de (protected)/ y /api/*. Antes el chequeo solo cubría
 * /dashboard y /select-workspace, así que con la contraseña sola se podía
 * entrar directo a /crm, /finanzas, /polizas, etc. */
const MFA_EXEMPT_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/confirm-email",
  "/access-denied",
  "/api/public",
  "/api/webhooks",
  "/api/cron",
  "/api/integrations/manychat/webhook",
];

function isMfaExempt(pathname: string): boolean {
  return MFA_EXEMPT_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

const FORBIDDEN_HTML = `<!doctype html>
<html lang="es">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>Acceso denegado — Growth Link</title>
<style>
  :root{--bg:#eef9fa;--fg:#0f2a3d;--muted:#5b6b7b;--accent:#0b7c8a;--on-accent:#ffffff;color-scheme:light}
  @media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#0a1024;--fg:#eaf1f7;--muted:#a1adc4;--accent:#13a9bd;--on-accent:#0a1024;color-scheme:dark}}
  :root[data-theme="dark"]{--bg:#0a1024;--fg:#eaf1f7;--muted:#a1adc4;--accent:#13a9bd;--on-accent:#0a1024;color-scheme:dark}
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bg);color:var(--fg);font-family:Geist,Inter,system-ui,-apple-system,sans-serif;text-align:center;padding-inline:16px}
  .card{max-width:360px;padding:24px}
  h1{font:600 26px/1.2 "Bricolage Grotesque",Geist,system-ui,sans-serif;margin:0 0 8px;letter-spacing:-0.02em}
  p{color:var(--muted);font-size:14px;margin:0 0 20px}
  a{color:var(--on-accent);background:var(--accent);padding:10px 18px;border-radius:12px;text-decoration:none;font-size:14px;font-weight:600;display:inline-block}
</style></head>
<body>
  <div class="card">
    <h1>Acceso denegado</h1>
    <p>No tenés permiso para ver esta sección.</p>
    <a href="/dashboard">Volver al Dashboard</a>
  </div>
</body>
</html>`;

function forbiddenResponse() {
  return new NextResponse(FORBIDDEN_HTML, {
    status: 403,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

/** True when `pathname` needs the real-agent-role 403 gate (CRM "Agentes"
 * tab, its detail page, and ATS — all admin-facing per the role-permissions
 * spec). Doing this check in middleware (before any React rendering) is
 * required to get a genuine HTTP 403: calling forbidden() from inside the
 * page component itself always returns 200, because (protected)/loading.tsx
 * wraps every route in an implicit Suspense boundary, and Next.js commits
 * the response status to 200 the moment that boundary starts streaming —
 * before the page's own async role check can even run (see Next.js's
 * streaming docs: "the server commits to a 200 OK status" once a Suspense
 * fallback renders). The page-level forbidden() calls stay in place as
 * defense-in-depth (they still block the content from rendering), but only
 * this middleware check can actually flip the transport-level status code. */
function isRealAgentGatedPath(pathname: string, searchParams: URLSearchParams): boolean {
  if (pathname === "/ats" || pathname.startsWith("/ats/")) return true;
  if (pathname.startsWith("/crm/agents/")) return true;
  if (pathname === "/crm" && searchParams.get("tab") === "agents") return true;
  return false;
}

export async function middleware(request: NextRequest) {
  const { response, user, supabase } = await updateSession(request);
  const { pathname, searchParams } = request.nextUrl;

  const isGuestOnly = GUEST_ONLY_PATHS.some((path) => pathname === path);
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (isProtected && !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 2FA real (src/lib/profile/actions.ts) — una sesión con password ya
  // validado pero sin el segundo factor pasado todavía en ESTE navegador
  // (aal1, con aal2 pendiente) no puede entrar a ninguna ruta salvo las de
  // MFA_EXEMPT_PREFIXES. Las páginas redirigen a /login/verify-mfa; /api/*
  // responde 401 en JSON (un redirect no le sirve a un fetch). Cubre el caso
  // que signIn (src/app/login/actions.ts) no cubre: una cookie de sesión ya
  // existente (ej. quedó abierta hace días) que todavía no completó el
  // segundo factor. Solo se activa para cuentas que de verdad enrolaron
  // 2FA — nextLevel nunca sube para una cuenta que nunca lo activó, así que
  // esto es 100% opt-in de fondo, cero fricción nueva para nadie más. Un
  // error real (no el caso "falta verificar", sino una falla de red/API)
  // se ignora y deja pasar — nunca bloquea a todo el mundo por una falla
  // transitoria de Supabase.
  if (user && !isMfaExempt(pathname)) {
    try {
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== aal.nextLevel) {
        if (pathname.startsWith("/api/")) {
          return NextResponse.json({ error: "mfa_required" }, { status: 401 });
        }
        const verifyUrl = new URL("/login/verify-mfa", request.url);
        verifyUrl.searchParams.set("next", pathname);
        return NextResponse.redirect(verifyUrl);
      }
    } catch {
      // ver comentario de arriba — nunca bloquear por un error inesperado acá
    }
  }

  if (isGuestOnly && user) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (user && isRealAgentGatedPath(pathname, searchParams)) {
    const workspaceId = request.cookies.get(ACTIVE_WORKSPACE_COOKIE)?.value;
    if (workspaceId) {
      const { data: isPlatformAdmin } = await supabase.rpc("am_i_platform_admin");
      const { data: membership } = await supabase
        .from("workspace_members")
        .select("role")
        .eq("workspace_id", workspaceId)
        .eq("user_id", user.id)
        .maybeSingle();
      const role = membership?.role ?? null;
      // A real "agent" member is always blocked. No real membership row at
      // all is only legitimate for a platform admin in "modo supervisor"
      // (session.ts) — anyone else with no row has no business here.
      if (role === "agent" || (role === null && !isPlatformAdmin)) return forbiddenResponse();
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
