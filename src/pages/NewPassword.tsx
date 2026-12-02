import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { resetPassword } from "../api/auth";
import { Input } from "../components/ui/Input";
import ButtonShowPsd from "../components/ui/ButtonShowPwd";
import {
  IconArrowLeft,
  IconCheck,
  IconEye,
  IconEyeOff,
} from "../components/ui/Icons";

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
    <main className="min-h-screen bg-[#F6F7F9] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <img
              src="/assets/imgs/logo.webp"
              alt="Hurios Rally"
              className="h-8 w-auto"
            />
            <span className="text-base font-semibold tracking-tight text-slate-900">
              Hurios Rally
            </span>
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#1E4068]"
          >
            <IconArrowLeft size={14} />
            Iniciar sesión
          </Link>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-6 sm:p-8 space-y-5">
          {success ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#F0FDF4] border border-green-200 text-[#15803D] flex items-center justify-center mx-auto">
                <IconCheck size={22} />
              </div>
              <div className="space-y-1">
                <h1 className="text-lg font-semibold text-slate-900">
                  Contraseña restablecida
                </h1>
                <p className="text-sm text-slate-600">
                  Redirigiendo al inicio de sesión...
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                  Definir nueva contraseña
                </h1>
                <p className="text-sm text-slate-600">
                  Cuenta: <span className="font-medium text-slate-900">{email || "---"}</span>
                </p>
              </div>

              {error && (
                <div className="bg-[#FEF2F2] border border-red-200 text-[#DC2626] px-3.5 py-2.5 rounded-lg text-xs font-medium">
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
                      className="bg-transparent border-0 cursor-pointer text-slate-500 p-0 flex items-center"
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
                      className="bg-transparent border-0 cursor-pointer text-slate-500 p-0 flex items-center"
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
                  disabled={isLoading || newPassword.length < 8 || !confirmPassword}
                  className="w-full h-11 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-sm font-medium transition-colors duration-150 disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? "Guardando..." : "Guardar nueva contraseña"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

export default NewPassword;
