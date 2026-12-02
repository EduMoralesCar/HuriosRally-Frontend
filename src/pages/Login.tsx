import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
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
import { IconEye, IconEyeOff } from "../components/ui/Icons";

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
    <div className="min-h-screen flex flex-col bg-[#F3F9FF]">
      <Navbar />

      <main className="flex-1 flex flex-col justify-center items-center px-4 py-10">
        <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <img
              src="/assets/imgs/logo.webp"
              alt="Hurios Rally"
              className="h-16 w-auto mx-auto"
            />
            <h1 className="text-2xl font-semibold text-[#0C1424]">
              Iniciar sesión
            </h1>
            <p className="text-sm text-[#3B5180]">
              Ingresa a tu cuenta de Hurios Rally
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
                  className="text-xs font-medium text-[#27557a] hover:underline"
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
            <p className="text-xs text-slate-600">¿Aún no tienes cuenta?</p>
            <Link
              to="/register"
              className="w-full h-10 rounded-lg border border-[#27557a] bg-white hover:bg-[#EBF3FA] text-[#27557a] text-sm font-medium inline-flex items-center justify-center transition-colors duration-150"
            >
              Crear cuenta nueva
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Login;
