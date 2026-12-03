import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { BrandLogo } from "../components/ui/BrandLogo";
import { sendVerificationCode, verifyCode } from "../api/auth";
import { saveRole, saveToken } from "../utils/token";
import { IconCheck } from "../components/ui/Icons";

export function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [code, setCode] = useState("");
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const handleResend = async () => {
    if (!email.trim()) {
      setError("Ingresa tu correo electrónico primero");
      return;
    }

    setResending(true);
    setError(null);
    setMsg(null);

    try {
      const res = await sendVerificationCode(email.trim());
      if (res?.code) {
        setDemoCode(String(res.code));
      }
      setMsg("Código enviado a tu correo electrónico");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo reenviar el código",
      );
    } finally {
      setResending(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || code.trim().length !== 6) {
      setError("Ingresa el correo y el código de 6 dígitos");
      return;
    }

    setLoading(true);
    setError(null);
    setMsg(null);

    try {
      const result = await verifyCode(email.trim(), code.trim());
      saveToken(result.token);
      saveRole(result.role);
      setMsg("Cuenta verificada correctamente");
      setTimeout(() => navigate("/"), 800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Código inválido o expirado");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#060b12] text-[#f2f6fb]">
      <Navbar />

      <main className="flex-1 flex flex-col justify-center items-center px-4 py-10">
        <div className="w-full max-w-md bg-[#0e1621] border border-[#2a384a] rounded-2xl p-6 sm:p-8 space-y-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]">
          <div className="flex flex-col items-center text-center space-y-3">
            <BrandLogo />
            <div className="pt-1">
              <h1 className="font-display italic font-black text-2xl text-[#f2f6fb] uppercase">
                Verifica tu correo
              </h1>
              <p className="text-sm text-[#a9b8ca] mt-1">
                Ingresa el código de 6 dígitos enviado a{" "}
                <span className="font-medium text-[#f2f6fb]">
                  {email || "tu correo"}
                </span>
              </p>
            </div>
          </div>

          {demoCode && (
            <div className="bg-[#0a121d] border border-[#0a7cff]/35 rounded-lg p-3 flex items-center justify-between text-xs">
              <div>
                <span className="text-[#a9b8ca]">Código recibido: </span>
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

          {msg && (
            <div className="bg-[#0f241c] border border-[#4cc38a]/40 text-[#4cc38a] px-3.5 py-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 w-full">
              <IconCheck size={15} />
              {msg}
            </div>
          )}

          {error && (
            <div className="bg-[#2a1215] border border-[#ef4444]/40 text-[#ff8a8a] px-3.5 py-2.5 rounded-lg text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleVerify} className="space-y-4">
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

            <div>
              <label className="block text-sm font-medium text-[#d5dfeb] mb-1.5">
                Código de verificación
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                maxLength={6}
                placeholder="123456"
                inputMode="numeric"
                required
                className="w-full h-12 text-center font-mono-num text-xl tracking-[0.45em] bg-[#0a121d] border border-[#2a384a] rounded-lg px-3 text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff] focus:ring-2 focus:ring-[#14283f]"
              />
            </div>

            <button
              type="submit"
              disabled={loading || code.trim().length !== 6}
              className="btn-primary w-full h-11 text-sm disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Verificando..." : "Confirmar verificación"}
            </button>
          </form>

          <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between text-xs">
            <Link to="/login" className="text-[#a9b8ca] hover:text-[#f2f6fb]">
              Volver al login
            </Link>
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="font-medium text-[#5fb0ff] hover:text-[#93c5fd] hover:underline disabled:opacity-50 cursor-pointer"
            >
              {resending ? "Enviando..." : "Reenviar código"}
            </button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default VerifyEmail;
