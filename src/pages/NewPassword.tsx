import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { BrandLogo } from "../components/ui/BrandLogo";
import { resetPassword } from "../api/auth";
import { Input } from "../components/ui/Input";
import ButtonShowPsd from "../components/ui/ButtonShowPwd";
import { IconCheck, IconEye, IconEyeOff } from "../components/ui/Icons";

export function NewPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token");
  const email = searchParams.get("email");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !email) {
      setError("El enlace de recuperación es inválido o ha expirado");
      return;
    }
    if (newPassword.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await resetPassword(email, token, newPassword);
      setSuccess(true);
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al restablecer la contraseña",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#060b12] text-[#f2f6fb]">
      <Navbar />

      <main className="flex-1 flex flex-col justify-center items-center px-4 py-10">
        <div className="w-full max-w-md bg-[#0e1621] border border-[#2a384a] rounded-2xl p-6 sm:p-8 space-y-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]">
          <div className="flex justify-center">
            <BrandLogo />
          </div>

          {success ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#0f241c] border border-[#4cc38a]/40 text-[#4cc38a] flex items-center justify-center mx-auto">
                <IconCheck size={22} />
              </div>
              <div className="space-y-1">
                <h1 className="font-display italic font-black text-xl text-[#f2f6fb] uppercase">
                  Contraseña restablecida
                </h1>
                <p className="text-sm text-[#a9b8ca]">
                  Redirigiendo al inicio de sesión...
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="text-center space-y-1">
                <h1 className="font-display italic font-black text-2xl text-[#f2f6fb] uppercase">
                  Definir nueva contraseña
                </h1>
                <p className="text-sm text-[#a9b8ca]">
                  Cuenta: <span className="font-medium text-[#f2f6fb]">{email || "---"}</span>
                </p>
              </div>

              {error && (
                <div className="bg-[#2a1215] border border-[#ef4444]/40 text-[#ff8a8a] px-3.5 py-2.5 rounded-lg text-xs font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                  label="Nueva contraseña"
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  minLength={8}
                  rightIcon={
                    <ButtonShowPsd
                      onClick={() => setShowNew((p) => !p)}
                      aria-label={showNew ? "Ocultar" : "Mostrar"}
                      className="bg-transparent border-0 cursor-pointer text-[#a9b8ca] hover:text-[#f2f6fb] p-0 flex items-center"
                    >
                      {showNew ? <IconEye size={16} /> : <IconEyeOff size={16} />}
                    </ButtonShowPsd>
                  }
                />

                <Input
                  label="Confirmar contraseña"
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repite la contraseña"
                  minLength={8}
                  rightIcon={
                    <ButtonShowPsd
                      onClick={() => setShowConfirm((p) => !p)}
                      aria-label={showConfirm ? "Ocultar" : "Mostrar"}
                      className="bg-transparent border-0 cursor-pointer text-[#a9b8ca] hover:text-[#f2f6fb] p-0 flex items-center"
                    >
                      {showConfirm ? (
                        <IconEye size={16} />
                      ) : (
                        <IconEyeOff size={16} />
                      )}
                    </ButtonShowPsd>
                  }
                />

                <button
                  type="submit"
                  disabled={
                    isLoading || newPassword.length < 8 || !confirmPassword
                  }
                  className="btn-primary w-full h-11 text-sm disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? "Guardando..." : "Guardar nueva contraseña"}
                </button>
              </form>

              <div className="pt-2 text-center">
                <Link
                  to="/login"
                  className="text-xs font-medium text-[#5fb0ff] hover:text-[#93c5fd] hover:underline"
                >
                  Volver al inicio de sesión
                </Link>
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default NewPassword;
