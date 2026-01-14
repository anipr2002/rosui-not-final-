"use client";

import { useTheme } from "next-themes";
import { LogoIcon } from "./icons";
import { useEffect, useState } from "react";

interface LogoProps {
  className?: string;
  size?: number;
}

export const Logo = ({ className, size = 30 }: LogoProps) => {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch by only rendering after mounting
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div style={{ width: size, height: size }} className={className} />;
  }

  const fill = resolvedTheme === "dark" ? "white" : "#3D3D3D";

  return <LogoIcon className={className} fill={fill} />;
};
