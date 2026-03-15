"use client";

import { useEffect } from "react";
import useAuth from "@/utils/useAuth";
import { useTheme } from "@/context/ThemeContext";
import { Loader2 } from "lucide-react";

export default function LogoutPage() {
  const { theme } = useTheme();
  const { signOut } = useAuth();

  useEffect(() => {
    signOut({ callbackUrl: "/", redirect: true });
  }, [signOut]);

  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{ backgroundColor: "var(--bg-color)" }}
    >
      <div className="flex flex-col items-center gap-4">
        <Loader2
          className="w-10 h-10 animate-spin"
          style={{ color: theme.primaryText }}
        />
        <p className="text-lg font-bold" style={{ color: theme.secondaryText }}>
          Signing you out...
        </p>
      </div>
    </div>
  );
}
