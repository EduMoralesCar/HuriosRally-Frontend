import { useEffect, useState } from "react";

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
      className={`fixed inset-0 z-[9999] bg-[#F3F9FF] flex items-center justify-center transition-opacity duration-200 ${
        fading ? "opacity-0" : "opacity-100"
      }`}
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <img
          src="/assets/imgs/logo.webp"
          alt="Hurios Rally"
          className="h-14 w-auto"
        />
        <div className="w-5 h-5 border-2 border-[#27557a] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-[#0C1424]">Hurios Rally</p>
        <p className="font-mono-num text-xs text-slate-600">Cargando catálogo</p>
      </div>
    </div>
  );
}
