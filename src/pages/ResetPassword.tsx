import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { BrandLogo } from "../components/ui/BrandLogo";
import {
  requestPasswordReset,
  resetPassword,
  verifyResetCode,
} from "../api/auth";
import {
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
    <div className="min-h-screen flex flex-col bg-[#060b12] text-[#f2f6fb]">
      <Navbar />

      <main className="flex-1 flex flex-col justify-center items-center px-4 py-10">
        <div className="w-full max-w-md bg-[#0e1621] border border-[#2a384a] rounded-2xl p-6 sm:p-8 space-y-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]">
          <div className="flex justify-center">
            <BrandLogo />
          </div>

          {error && (
            <div className="bg-[#2a1215] border border-[#ef4444]/40 text-[#ff8a8a] px-3.5 py-2.5 rounded-lg text-xs font-medium">
              {error}
            </div>
          )}

          {step === "EMAIL" && (
            <>
              <div className="text-center space-y-1">
                <h1 className="font-display italic font-black text-2xl text-[#f2f6fb] uppercase">
                  Recuperar contraseña
                </h1>
                <p className="text-sm text-[#a9b8ca]">
                  Ingresa tu correo para enviarte un código de 6 dígitos
                </p>
              </div>

              <form onSubmit={handleRequestCode} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#d5dfeb] mb-1.5">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="correo@ejemplo.com"
                    required
                    className="w-full h-11 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3.5 text-sm text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff] focus:ring-2 focus:ring-[#14283f]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!isEmailValid || isLoading}
                  className="btn-primary w-full h-11 text-sm disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? "Enviando código..." : "Enviar código"}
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

          {step === "CODE" && (
            <>
              <div className="text-center space-y-1">
                <h1 className="font-display italic font-black text-2xl text-[#f2f6fb] uppercase">
                  Ingresa el código
                </h1>
                <p className="text-sm text-[#a9b8ca]">
                  Enviamos un código de 6 dígitos a{" "}
                  <span className="font-medium text-[#f2f6fb]">{email}</span>
                </p>
              </div>

              {demoCode && (
                <div className="bg-[#0a121d] border border-[#0a7cff]/35 rounded-lg p-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[#a9b8ca]">Código: </span>
                    <span className="font-mono-num font-semibold text-[#5fb0ff]">
                      {demoCode}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCode(demoCode)}
                    className="px-2.5 py-1 rounded bg-[#0a7cff] hover:bg-[#0057d9] text-white font-medium cursor-pointer"
                  >
                    Autocompletar
                  </button>
                </div>
              )}

              <form onSubmit={handleVerifyCode} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#d5dfeb] mb-1.5">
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
                    className="w-full h-12 text-center font-mono-num text-xl tracking-[0.45em] bg-[#0a121d] border border-[#2a384a] rounded-lg px-3 text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff] focus:ring-2 focus:ring-[#14283f]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={code.trim().length !== 6 || isLoading}
                  className="btn-primary w-full h-11 text-sm disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? "Validando..." : "Verificar código"}
                </button>
              </form>

              <div className="flex items-center justify-between pt-3 border-t border-white/[0.08] text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep("EMAIL");
                    setError(null);
                  }}
                  className="text-[#a9b8ca] hover:text-[#f2f6fb] cursor-pointer"
                >
                  Cambiar correo
                </button>
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={isLoading}
                  className="font-medium text-[#5fb0ff] hover:text-[#93c5fd] hover:underline cursor-pointer"
                >
                  Reenviar código
                </button>
              </div>
            </>
          )}

          {step === "NEW_PASSWORD" && (
            <>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#0a7cff]/15 border border-[#0a7cff]/35 text-[#5fb0ff] flex items-center justify-center shrink-0">
                  <IconLock size={17} />
                </div>
                <div>
                  <h1 className="font-display italic font-black text-xl text-[#f2f6fb] uppercase">
                    Nueva contraseña
                  </h1>
                  <p className="text-xs text-[#a9b8ca]">
                    Define tu nueva clave de acceso segura
                  </p>
                </div>
              </div>

              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#d5dfeb] mb-1.5">
                    Nueva contraseña
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Mínimo 8 caracteres"
                      required
                      className="w-full h-11 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3.5 pr-10 text-sm text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff] focus:ring-2 focus:ring-[#14283f]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a9b8ca] hover:text-[#f2f6fb] cursor-pointer"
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
                  <label className="block text-sm font-medium text-[#d5dfeb] mb-1.5">
                    Confirmar nueva contraseña
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repite la contraseña"
                      required
                      className="w-full h-11 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3.5 pr-10 text-sm text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff] focus:ring-2 focus:ring-[#14283f]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((p) => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a9b8ca] hover:text-[#f2f6fb] cursor-pointer"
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
                  className="btn-primary w-full h-11 text-sm disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? "Guardando..." : "Restablecer contraseña"}
                </button>
              </form>
            </>
          )}

          {step === "SUCCESS" && (
            <div className="text-center py-4 space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#0f241c] border border-[#4cc38a]/40 text-[#4cc38a] flex items-center justify-center mx-auto">
                <IconCheck size={22} />
              </div>
              <div className="space-y-1">
                <h2 className="font-display italic font-black text-xl text-[#f2f6fb] uppercase">
                  Contraseña actualizada
                </h2>
                <p className="text-sm text-[#a9b8ca]">
                  Ya puedes acceder a tu cuenta con la nueva contraseña.
                </p>
              </div>
              <Link
                to="/login"
                className="btn-primary w-full h-10 text-sm inline-flex items-center justify-center"
              >
                Ir al inicio de sesión
              </Link>
              <p className="text-xs text-[#7d8da1]">
                Redirigiendo automáticamente...
              </p>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ResetPassword;
