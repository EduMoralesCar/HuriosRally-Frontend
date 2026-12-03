import React, { useState, useRef } from "react";
import { uploadProfileImage } from "../../api/user";
import { API_BASE_URL } from "../../config/api";
import { IconEdit, IconUser } from "../ui/Icons";

interface ProfileAvatarProps {
  imageUrl?: string;
  onImageUpdate: (newImageUrl: string) => void;
  size?: "small" | "medium" | "large";
}

export function ProfileAvatar({
  imageUrl,
  onImageUpdate,
  size = "large",
}: ProfileAvatarProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHover, setShowHover] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const API_BASE = API_BASE_URL;

  const fullImageUrl = imageUrl
    ? imageUrl.startsWith("http") ||
      imageUrl.startsWith("/assets") ||
      imageUrl.startsWith("blob:")
      ? imageUrl
      : `${API_BASE}${imageUrl}`
    : undefined;

  const sizeClasses = {
    small: "w-12 h-12",
    medium: "w-16 h-16",
    large: "w-20 h-20",
  };

  const iconSizes = {
    small: 20,
    medium: 26,
    large: 34,
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Selecciona una imagen válida");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("La imagen no debe superar los 5 MB");
      return;
    }

    try {
      setUploading(true);
      setError(null);
      const response = await uploadProfileImage(file);
      onImageUpdate(response.imageUrl);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Error al subir la imagen",
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="relative">
      <div
        className={`${sizeClasses[size]} rounded-full overflow-hidden relative cursor-pointer border border-[#2a384a] bg-[#131e2c]`}
        onMouseEnter={() => setShowHover(true)}
        onMouseLeave={() => setShowHover(false)}
        onClick={() => fileInputRef.current?.click()}
      >
        {fullImageUrl ? (
          <img
            src={fullImageUrl}
            alt="Foto de perfil"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-[#131e2c] text-[#5fb0ff] flex items-center justify-center">
            <IconUser size={iconSizes[size]} />
          </div>
        )}

        <div
          className={`absolute inset-0 bg-[#060b12]/70 flex items-center justify-center text-[#f2f6fb] transition-opacity duration-150 ${
            showHover && !uploading ? "opacity-100" : "opacity-0"
          }`}
        >
          <IconEdit size={Math.max(16, Math.round(iconSizes[size] * 0.55))} />
        </div>

        {uploading && (
          <div className="absolute inset-0 bg-[#060b12]/75 flex items-center justify-center">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-[#0a7cff] border-t-transparent" />
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {error && (
        <p className="text-xs text-[#ff8a8a] mt-2 absolute whitespace-nowrap">
          {error}
        </p>
      )}
    </div>
  );
}
