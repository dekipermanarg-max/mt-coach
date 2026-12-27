"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";

export default function AuthGate({ children, previewDeployment = false }: { children: React.ReactNode; previewDeployment?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { loading, user, profile } = useAuth();
  const hostname = typeof window !== "undefined" ? window.location.hostname : "";
  const isTemporaryPreview = Boolean(hostname) && hostname !== "my-race-acops1.vercel.app";
  const isPreview = isTemporaryPreview || previewDeployment || pathname === "/preview" || pathname === "/preview/";
  const isLogin = pathname === "/login" || pathname === "/login/";
  const isMyRaceLogin = pathname === "/my-race/login" || pathname === "/my-race/login/";
  const isSetPassword = pathname === "/set-password" || pathname === "/set-password/";
  const isAuthCallback = pathname === "/auth/callback" || pathname === "/auth/callback/";
  const isMathchamps = pathname === "/sessions" || pathname.startsWith("/sessions/");
  const isMyRace = pathname === "/my-race" || pathname.startsWith("/my-race/");

  useEffect(() => {
    if (isPreview) {
      if (pathname === "/") router.replace("/my-race");
      return;
    }
    if (loading) return;
    if (isMyRaceLogin) {
      if (user && profile) router.replace(profile.module_scope === "MY_RACE" ? "/my-race" : "/");
      return;
    }
    if (isLogin) {
      if (user && profile) router.replace(profile.module_scope === "MATHCHAMPS_ONLY" ? "/sessions" : profile.module_scope === "MY_RACE" ? "/my-race" : "/");
      return;
    }
    if (isSetPassword || isAuthCallback) return;
    if (!user || !profile) {
      router.replace(isMyRace ? "/my-race/login" : "/login");
      return;
    }
    if (profile.module_scope === "MY_RACE" && !isMyRace) {
      router.replace("/my-race");
      return;
    }
    if (profile.module_scope === "MATHCHAMPS_ONLY" && !isMathchamps) {
      router.replace("/sessions");
    }
  }, [loading, user, profile, isPreview, isLogin, isMyRaceLogin, isSetPassword, isAuthCallback, isMathchamps, isMyRace, router]);

  if (isPreview || isLogin || isMyRaceLogin || isSetPassword || isAuthCallback) return <>{children}</>;
  if (loading || !user || !profile) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f8fafc", color: "#64748b", fontFamily: "Inter, Arial, sans-serif" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 14, fontWeight: 800, color: "#172033" }}>Dashboard Administrasi</div>
          <div style={{ marginTop: 6, fontSize: 12 }}>Memeriksa sesi login…</div>
        </div>
      </div>
    );
  }
  if (profile.module_scope === "MY_RACE" && !isMyRace) return null;
  if (profile.module_scope === "MATHCHAMPS_ONLY" && !isMathchamps) return null;

  return <>{children}</>;
}
