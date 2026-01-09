import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Auth pages (sign-in, sign-up, etc.)
  const authPages = [
    "/sign-in",
    "/sign-up",
    "/forgot-password",
    "/reset-password",
    "/verify-email",
  ];
  const isAuthPage = authPages.some(route => pathname.startsWith(route));

  // Check if route requires authentication
  const isProtectedRoute =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/users") ||
    pathname.startsWith("/schools") ||
    pathname.startsWith("/cases") ||
    pathname.startsWith("/audit-logs");

  // API routes that require different handling
  const isAPIProtectedRoute =
    pathname.startsWith("/api/profile") ||
    pathname.startsWith("/api/files") ||
    pathname.startsWith("/api/users") ||
    pathname.startsWith("/api/schools") ||
    pathname.startsWith("/api/cases") ||
    pathname.startsWith("/api/audit-logs");

  // Check session for auth pages - redirect to dashboard if already authenticated
  if (isAuthPage) {
    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      // If there's an error indicating the user doesn't exist, clear the session
      if (
        sessionError &&
        (sessionError.message?.includes("User from sub claim in JWT does not exist") ||
          sessionError.message?.includes("does not exist"))
      ) {
        console.warn("Invalid session detected, clearing it");
        await supabase.auth.signOut();
        return supabaseResponse;
      }

      // Handle invalid refresh token errors
      if (
        sessionError &&
        (sessionError.message?.includes("Invalid Refresh Token") ||
          sessionError.message?.includes("Refresh Token Not Found"))
      ) {
        console.warn("Invalid or missing refresh token, clearing session");
        await supabase.auth.signOut();
        return supabaseResponse;
      }

      if (session) {
        // User has a session, redirect to dashboard
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/dashboard";
        const redirectResponse = NextResponse.redirect(redirectUrl);

        // Copy cookies from supabaseResponse to redirect response
        supabaseResponse.cookies.getAll().forEach((cookie) => {
          redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
        });

        return redirectResponse;
      }
    } catch (error) {
      console.error("Auth page session check error:", error);
      // Try to clear invalid session
      try {
        await supabase.auth.signOut();
      } catch (signOutError) {
        // Ignore signOut errors
      }
    }
    // No session or invalid session, allow access to auth pages
    return supabaseResponse;
  }

  // Allow home page and auth API routes without session check
  if (pathname === "/" || pathname.startsWith("/api/auth")) {
    return supabaseResponse;
  }

  // Get session for protected routes
  if (isProtectedRoute || isAPIProtectedRoute) {
    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      // If there's an error indicating the user doesn't exist, clear the session and redirect
      if (
        sessionError &&
        (sessionError.message?.includes("User from sub claim in JWT does not exist") ||
          sessionError.message?.includes("does not exist"))
      ) {
        console.warn("Invalid session detected, clearing it");
        await supabase.auth.signOut();
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/sign-in";
        redirectUrl.searchParams.set("error", "invalid_session");
        const redirectResponse = NextResponse.redirect(redirectUrl);
        // Copy cookies
        supabaseResponse.cookies.getAll().forEach((cookie) => {
          redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
        });
        return redirectResponse;
      }

      // Handle invalid refresh token errors
      if (
        sessionError &&
        (sessionError.message?.includes("Invalid Refresh Token") ||
          sessionError.message?.includes("Refresh Token Not Found"))
      ) {
        console.warn("Invalid or missing refresh token, clearing session");
        await supabase.auth.signOut();
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/sign-in";
        redirectUrl.searchParams.set("redirect", pathname);
        const redirectResponse = NextResponse.redirect(redirectUrl);
        // Copy cookies
        supabaseResponse.cookies.getAll().forEach((cookie) => {
          redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
        });
        return redirectResponse;
      }

      // Redirect to sign-in if no session
      if (!session) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/sign-in";
        redirectUrl.searchParams.set("redirect", pathname);
        const redirectResponse = NextResponse.redirect(redirectUrl);
        // Copy cookies
        supabaseResponse.cookies.getAll().forEach((cookie) => {
          redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
        });
        return redirectResponse;
      }

      // Get user with profile
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.warn("Failed to get user from session:", userError);
        await supabase.auth.signOut();
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/sign-in";
        redirectUrl.searchParams.set("error", "invalid_session");
        const redirectResponse = NextResponse.redirect(redirectUrl);
        // Copy cookies
        supabaseResponse.cookies.getAll().forEach((cookie) => {
          redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
        });
        return redirectResponse;
      }

      // Get profile from database
      const profile = await prisma.profile.findUnique({
        where: {
          authUserId: user.id,
        },
        select: {
          id: true,
          role: true,
          schoolId: true,
        },
      });

      if (!profile) {
        console.warn(`User ${user.id} has no profile in database`);
        await supabase.auth.signOut();
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/sign-in";
        redirectUrl.searchParams.set("error", "invalid_session");
        const redirectResponse = NextResponse.redirect(redirectUrl);
        // Copy cookies
        supabaseResponse.cookies.getAll().forEach((cookie) => {
          redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
        });
        return redirectResponse;
      }

      // Allow access to dashboard and change-password route when password change is forced
      // The dashboard will show a modal prompting the user to change their password

      // 5.4: Dashboard route protection (authenticated users only)
      if (pathname.startsWith("/dashboard")) {
        // All authenticated users can access dashboard
        return supabaseResponse;
      }

      // 5.5 & 5.6: Users route protection (Admin, Super Admin, and Director)
      if (pathname.startsWith("/users")) {
        const canAccessUsers =
          profile.role === "ADMIN" ||
          profile.role === "SUPER_ADMIN" ||
          profile.role === "DIRECTOR";

        if (!canAccessUsers) {
          // Redirect unauthorized users to dashboard
          const redirectUrl = request.nextUrl.clone();
          redirectUrl.pathname = "/dashboard";
          redirectUrl.searchParams.set("error", "unauthorized");
          const redirectResponse = NextResponse.redirect(redirectUrl);
          // Copy cookies
          supabaseResponse.cookies.getAll().forEach((cookie) => {
            redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
          });
          return redirectResponse;
        }

        // Admin, Super Admin, and Director can access /users routes
        return supabaseResponse;
      }

      // Schools route protection
      if (pathname.startsWith("/schools")) {
        // Admin and Super Admin can access all schools routes
        if (profile.role === "ADMIN" || profile.role === "SUPER_ADMIN") {
          return supabaseResponse;
        }

        // Director and Profesor can only access their own school detail page
        if (profile.role === "DIRECTOR" || profile.role === "PROFESOR") {
          // Check if accessing their own school detail page
          const schoolIdMatch = pathname.match(/^\/schools\/([^\/]+)$/);
          if (schoolIdMatch && schoolIdMatch[1] === profile.schoolId) {
            return supabaseResponse;
          }

          // Redirect to their school page if they try to access schools list or other schools
          const redirectUrl = request.nextUrl.clone();
          if (profile.schoolId) {
            redirectUrl.pathname = `/schools/${profile.schoolId}`;
          } else {
            redirectUrl.pathname = "/dashboard";
          }
          const redirectResponse = NextResponse.redirect(redirectUrl);
          // Copy cookies
          supabaseResponse.cookies.getAll().forEach((cookie) => {
            redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
          });
          return redirectResponse;
        }

        // All other users cannot access schools
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/dashboard";
        redirectUrl.searchParams.set("error", "unauthorized");
        const redirectResponse = NextResponse.redirect(redirectUrl);
        // Copy cookies
        supabaseResponse.cookies.getAll().forEach((cookie) => {
          redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
        });
        return redirectResponse;
      }

      // Cases route protection (Director, Profesor, Admin, Super Admin)
      if (pathname.startsWith("/cases")) {
        const canAccessCases =
          profile.role === "DIRECTOR" ||
          profile.role === "PROFESOR" ||
          profile.role === "ADMIN" ||
          profile.role === "SUPER_ADMIN";

        if (!canAccessCases) {
          const redirectUrl = request.nextUrl.clone();
          redirectUrl.pathname = "/dashboard";
          redirectUrl.searchParams.set("error", "unauthorized");
          const redirectResponse = NextResponse.redirect(redirectUrl);
          // Copy cookies
          supabaseResponse.cookies.getAll().forEach((cookie) => {
            redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
          });
          return redirectResponse;
        }

        return supabaseResponse;
      }

      // Audit logs route protection (Admin, Super Admin only)
      if (pathname.startsWith("/audit-logs")) {
        const canAccessAuditLogs =
          profile.role === "ADMIN" || profile.role === "SUPER_ADMIN";

        if (!canAccessAuditLogs) {
          const redirectUrl = request.nextUrl.clone();
          redirectUrl.pathname = "/dashboard";
          redirectUrl.searchParams.set("error", "unauthorized");
          const redirectResponse = NextResponse.redirect(redirectUrl);
          // Copy cookies
          supabaseResponse.cookies.getAll().forEach((cookie) => {
            redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
          });
          return redirectResponse;
        }

        return supabaseResponse;
      }

      // Profile route protection (authenticated users only)
      if (pathname.startsWith("/profile")) {
        return supabaseResponse;
      }

      // API routes protection
      if (pathname.startsWith("/api/profile")) {
        // Profile API routes (authenticated users only)
        return supabaseResponse;
      }

      if (pathname.startsWith("/api/files")) {
        // File API routes (authenticated users only)
        return supabaseResponse;
      }

      if (pathname.startsWith("/api/users")) {
        // Users API routes (Admin, Super Admin, and Director)
        const canAccessUsers =
          profile.role === "ADMIN" ||
          profile.role === "SUPER_ADMIN" ||
          profile.role === "DIRECTOR";

        if (!canAccessUsers) {
          return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
        }

        return supabaseResponse;
      }

      if (pathname.startsWith("/api/schools")) {
        // Schools API routes (Admin, Super Admin, and Director)
        const canAccessSchools =
          profile.role === "ADMIN" ||
          profile.role === "SUPER_ADMIN" ||
          profile.role === "DIRECTOR";

        if (!canAccessSchools) {
          return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
        }

        return supabaseResponse;
      }

      if (pathname.startsWith("/api/cases")) {
        // Cases API routes (Director, Profesor, Admin, Super Admin)
        const canAccessCases =
          profile.role === "DIRECTOR" ||
          profile.role === "PROFESOR" ||
          profile.role === "ADMIN" ||
          profile.role === "SUPER_ADMIN";

        if (!canAccessCases) {
          return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
        }

        return supabaseResponse;
      }

      if (pathname.startsWith("/api/audit-logs")) {
        // Audit logs API routes (Admin, Super Admin only)
        const canAccessAuditLogs =
          profile.role === "ADMIN" || profile.role === "SUPER_ADMIN";

        if (!canAccessAuditLogs) {
          return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
        }

        return supabaseResponse;
      }

      // Allow access to other authenticated routes
      return supabaseResponse;
    } catch (error) {
      console.error("Middleware error:", error);

      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/sign-in";
      redirectUrl.searchParams.set("error", "session_error");
      return NextResponse.redirect(redirectUrl);
    }
  }

  // Allow all other routes
  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
