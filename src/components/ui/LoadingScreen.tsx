import { useEffect, useState } from "react";
import { BrandLogo } from "./BrandLogo";

interface LoadingScreenProps {
  onLoadingComplete: () => void;
}

export function LoadingScreen({ onLoadingComplete }: LoadingScreenProps) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setFading(true);
    }, 320);

    const completeTimer = setTimeout(() => {
      onLoadingComplete();
    }, 520);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(completeTimer);
    };
  }, [onLoadingComplete]);

  return (
    <div
      className={`fixed inset-0 z-[9999] bg-[#060b12] flex items-center justify-center transition-opacity duration-200 ${
        fading ? "opacity-0" : "opacity-100"
      }`}
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <BrandLogo />
        <div className="w-5 h-5 border-2 border-[#0a7cff] border-t-transparent rounded-full animate-spin" />
        <p className="font-mono-num text-xs text-[#a9b8ca]">Cargando catálogo</p>
      </div>
    </div>
  );
}
