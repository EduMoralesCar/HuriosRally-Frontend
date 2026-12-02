import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  requestPasswordReset,
  resetPassword,
  verifyResetCode,
} from "../api/auth";
import {
  IconArrowLeft,
  IconCheck,
  IconEye,
  IconEyeOff,
  IconLock,
} from "../components/ui/Icons";

type Step = "EMAIL" | "CODE" | "NEW_PASSWORD" | "SUCCESS";

export const ResetPassword = () => {
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>("EMAIL");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoCode, setDemoCode] = useState<string | null>(null);

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEmailValid || isLoading) return;

    setIsLoading(true);
    setError(null);
    setDemoCode(null);

    try {
      const data = await requestPasswordReset(email.trim());
      if (data?.code) {
        setDemoCode(String(data.code));
      }
      setStep("CODE");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo enviar el código de recuperación",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim();
    if (cleanCode.length !== 6) {
      setError("El código debe tener 6 dígitos");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await verifyResetCode(email.trim(), cleanCode);
      setStep("NEW_PASSWORD");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Código incorrecto o expirado",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await requestPasswordReset(email.trim());
      if (data?.code) {
        setDemoCode(String(data.code));
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo reenviar el código",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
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
      await resetPassword(email.trim(), code.trim(), newPassword);
      setStep("SUCCESS");
      setTimeout(() => {
        navigate("/login");
      }, 4000);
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
          {error && (
            <div className="bg-[#FEF2F2] border border-red-200 text-[#DC2626] px-3.5 py-2.5 rounded-lg text-xs font-medium">
              {error}
            </div>
          )}

          {step === "EMAIL" && (
            <>
              <div className="space-y-1">
                <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                  Recuperar contraseña
                </h1>
                <p className="text-sm text-slate-600">
                  Ingresa tu correo para enviarte un código de verificación de 6 dígitos
                </p>
              </div>

              <form onSubmit={handleRequestCode} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="correo@ejemplo.com"
                    required
                    className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 text-sm text-slate-900 outline-none focus:border-[#1E4068] focus:ring-2 focus:ring-[#1E4068]/15"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!isEmailValid || isLoading}
                  className="w-full h-11 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-sm font-medium transition-colors duration-150 disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? "Enviando código..." : "Enviar código"}
                </button>
              </form>
            </>
          )}

          {step === "CODE" && (
            <>
              <div className="space-y-1">
                <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                  Ingresa el código
                </h1>
                <p className="text-sm text-slate-600">
                  Enviamos un código de 6 dígitos a{" "}
                  <span className="font-medium text-slate-900">{email}</span>
                </p>
              </div>

              {demoCode && (
                <div className="bg-[#EDF3FA] border border-[#1E4068]/20 rounded-lg p-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-600">Código: </span>
                    <span className="font-mono-num font-semibold text-[#1E4068]">
                      {demoCode}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCode(demoCode)}
                    className="px-2.5 py-1 rounded bg-[#1E4068] text-white font-medium cursor-pointer"
                  >
                    Autocompletar
                  </button>
                </div>
              )}

              <form onSubmit={handleVerifyCode} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Código de 6 dígitos
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={code}
                    onChange={(e) =>
                      setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="123456"
                    inputMode="numeric"
                    required
                    className="w-full h-12 text-center font-mono-num text-xl tracking-[0.45em] bg-white border border-slate-300 rounded-lg px-3 text-slate-900 outline-none focus:border-[#1E4068] focus:ring-2 focus:ring-[#1E4068]/15"
                  />
                </div>

                <button
                  type="submit"
                  disabled={code.trim().length !== 6 || isLoading}
                  className="w-full h-11 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-sm font-medium transition-colors duration-150 disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? "Validando..." : "Verificar código"}
                </button>
              </form>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep("EMAIL");
                    setError(null);
                  }}
                  className="text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cambiar correo
                </button>
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={isLoading}
                  className="font-medium text-[#1E4068] hover:underline cursor-pointer"
                >
                  Reenviar código
                </button>
              </div>
            </>
          )}

          {step === "NEW_PASSWORD" && (
            <>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#EDF3FA] text-[#1E4068] flex items-center justify-center shrink-0">
                  <IconLock size={17} />
                </div>
                <div>
                  <h1 className="text-lg font-semibold text-slate-900">
                    Nueva contraseña
                  </h1>
                  <p className="text-xs text-slate-600">
                    Código verificado. Define tu nueva clave segura
                  </p>
                </div>
              </div>

              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Nueva contraseña
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Mínimo 8 caracteres"
                      required
                      className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 pr-10 text-sm text-slate-900 outline-none focus:border-[#1E4068]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 cursor-pointer"
                    >
                      {showPassword ? (
                        <IconEye size={16} />
                      ) : (
                        <IconEyeOff size={16} />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Confirmar nueva contraseña
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repite la contraseña"
                      required
                      className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 pr-10 text-sm text-slate-900 outline-none focus:border-[#1E4068]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((p) => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <IconEye size={16} />
                      ) : (
                        <IconEyeOff size={16} />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={
                    isLoading || newPassword.length < 8 || !confirmPassword
                  }
                  className="w-full h-11 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-sm font-medium transition-colors duration-150 disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? "Guardando..." : "Restablecer contraseña"}
                </button>
              </form>
            </>
          )}

          {step === "SUCCESS" && (
            <div className="text-center py-4 space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#F0FDF4] border border-green-200 text-[#15803D] flex items-center justify-center mx-auto">
                <IconCheck size={22} />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-slate-900">
                  Contraseña actualizada
                </h2>
                <p className="text-sm text-slate-600">
                  Ya puedes acceder a tu cuenta con la nueva contraseña.
                </p>
              </div>
              <Link
                to="/login"
                className="w-full h-10 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-sm font-medium inline-flex items-center justify-center"
              >
                Ir al inicio de sesión
              </Link>
              <p className="text-xs text-slate-500">
                Redirigiendo automáticamente...
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
};

export default ResetPassword;
