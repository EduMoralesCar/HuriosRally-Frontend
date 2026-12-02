import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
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
    <div className="min-h-screen flex flex-col bg-[#F3F9FF]">
      <Navbar />

      <main className="flex-1 flex flex-col justify-center items-center px-4 py-10">
        <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            <img
              src="/assets/imgs/logo.webp"
              alt="Hurios Rally"
              className="h-14 w-auto mx-auto"
            />
            <h1 className="text-xl font-semibold text-[#0C1424]">
              Verifica tu correo
            </h1>
            <p className="text-sm text-slate-600">
              Ingresa el código de 6 dígitos enviado a{" "}
              <span className="font-medium text-[#0C1424]">
                {email || "tu correo"}
              </span>
            </p>
          </div>

          {demoCode && (
            <div className="bg-[#EBF3FA] border border-[#27557a]/20 rounded-lg p-3 flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-600">Código recibido: </span>
                <span className="font-mono-num font-semibold text-[#27557a]">
                  {demoCode}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCode(demoCode)}
                className="px-2.5 py-1 rounded bg-[#27557a] text-white font-medium cursor-pointer"
              >
                Autocompletar
              </button>
            </div>
          )}

          {msg && (
            <div className="bg-[#F0FDF4] border border-green-200 text-[#15803D] px-3.5 py-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 w-full">
              <IconCheck size={15} />
              {msg}
            </div>
          )}

          {error && (
            <div className="bg-[#FEF2F2] border border-red-200 text-[#DC2626] px-3.5 py-2.5 rounded-lg text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleVerify} className="space-y-4">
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
                className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 text-sm text-[#0C1424] outline-none focus:border-[#27557a] focus:ring-2 focus:ring-[#27557a]/15"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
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
                className="w-full h-12 text-center font-mono-num text-xl tracking-[0.45em] bg-white border border-slate-300 rounded-lg px-3 text-[#0C1424] outline-none focus:border-[#27557a] focus:ring-2 focus:ring-[#27557a]/15"
              />
            </div>

            <button
              type="submit"
              disabled={loading || code.trim().length !== 6}
              className="w-full h-11 rounded-lg bg-[#27557a] hover:bg-[#1e4361] text-white text-sm font-medium transition-colors duration-150 disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Verificando..." : "Confirmar verificación"}
            </button>
          </form>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <Link to="/login" className="text-slate-600 hover:text-[#27557a]">
              Volver al login
            </Link>
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="font-medium text-[#27557a] hover:underline disabled:opacity-50 cursor-pointer"
            >
              {resending ? "Enviando..." : "Reenviar código"}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

export default VerifyEmail;
