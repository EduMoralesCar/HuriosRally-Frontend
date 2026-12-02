import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { loginUser } from "../api/auth";
import {
  clearToken,
  consumeAuthMessage,
  saveRole,
  saveToken,
} from "../utils/token";
import { Input } from "../components/ui/Input";
import { ButtonState } from "../components/ui/ButtonState";
import ButtonShowPsd from "../components/ui/ButtonShowPwd";
import { IconArrowLeft, IconEye, IconEyeOff } from "../components/ui/Icons";

export function Login() {
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from || "/";

  useEffect(() => {
    clearToken();
    const msg = consumeAuthMessage();
    if (msg) setAuthNotice(msg);
  }, []);

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim());
  const isPasswordValid = clave.length >= 6;
  const isFormValid = isEmailValid && isPasswordValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || loading) return;

    setLoading(true);
    setError(null);

    try {
      const res = await loginUser({ email: correo.trim(), password: clave });
      saveToken(res.token);
      saveRole(res.role);

      if (res.role === "ADMINISTRADOR") {
        navigate("/admin-profile");
      } else {
        navigate(fromPath);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo iniciar sesión. Verifica tus credenciales",
      );
    } finally {
      setLoading(false);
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
            to="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#1E4068]"
          >
            <IconArrowLeft size={14} />
            Volver a tienda
          </Link>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Iniciar sesión
            </h1>
            <p className="text-sm text-slate-600">
              Accede a tu cuenta para consultar pedidos y emitir comprobantes
            </p>
          </div>

          {authNotice && (
            <div className="bg-[#FFFBEB] border border-amber-200 text-[#B45309] px-3.5 py-2.5 rounded-lg text-xs font-medium">
              {authNotice}
            </div>
          )}

          {error && (
            <div className="bg-[#FEF2F2] border border-red-200 text-[#DC2626] px-3.5 py-2.5 rounded-lg text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Correo electrónico"
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="correo@ejemplo.com"
            />

            <div>
              <Input
                label="Contraseña"
                type={verClave ? "text" : "password"}
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                minLength={6}
                rightIcon={
                  <ButtonShowPsd
                    onClick={() => setVerClave((prev) => !prev)}
                    aria-label={
                      verClave ? "Ocultar contraseña" : "Ver contraseña"
                    }
                    className="bg-transparent border-0 cursor-pointer text-slate-500 p-0 flex items-center"
                  >
                    {verClave ? <IconEye size={16} /> : <IconEyeOff size={16} />}
                  </ButtonShowPsd>
                }
              />
              <div className="flex justify-end mt-1.5">
                <Link
                  to="/reset-password"
                  className="text-xs font-medium text-[#1E4068] hover:underline"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
            </div>

            <div className="pt-1">
              <ButtonState
                initialText="Iniciar sesión"
                successText="Ingresando..."
                disabled={!isFormValid || loading}
                clicked={loading}
              />
            </div>
          </form>

          <div className="pt-5 border-t border-slate-100 text-center space-y-2.5">
            <p className="text-xs text-slate-600">¿Aún no tienes una cuenta?</p>
            <Link
              to="/register"
              className="w-full h-10 rounded-lg border border-slate-300 bg-white hover:bg-[#F6F7F9] text-slate-800 text-sm font-medium inline-flex items-center justify-center transition-colors duration-150"
            >
              Crear cuenta nueva
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

export default Login;
