import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { BrandLogo } from "../components/ui/BrandLogo";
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
    <div className="min-h-screen flex flex-col bg-[#060b12] text-[#f2f6fb]">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-10">
        <div className="w-full max-w-5xl bg-[#0e1621] border border-[#2a384a] rounded-2xl overflow-hidden shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)] grid grid-cols-1 lg:grid-cols-12">
          {/* Panel izquierdo: formulario */}
          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <BrandLogo />
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5fb0ff]">
                  Acceso clientes
                </span>
              </div>
              <div className="pt-2">
                <h1 className="font-display italic font-black text-2xl sm:text-3xl tracking-tight text-[#f2f6fb] uppercase">
                  Iniciar sesión
                </h1>
                <p className="text-sm text-[#a9b8ca] mt-1">
                  Ingresa a tu cuenta de Hurios Rally para gestionar pedidos y comprobantes.
                </p>
              </div>
            </div>

            {authNotice && (
              <div className="bg-[#241b0b] border border-[#f59e0b]/40 text-[#fcd34d] px-3.5 py-2.5 rounded-lg text-xs font-medium">
                {authNotice}
              </div>
            )}

            {error && (
              <div className="bg-[#2a1215] border border-[#ef4444]/40 text-[#ff8a8a] px-3.5 py-2.5 rounded-lg text-xs font-medium">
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
                      className="bg-transparent border-0 cursor-pointer text-[#a9b8ca] hover:text-[#f2f6fb] p-0 flex items-center"
                    >
                      {verClave ? <IconEye size={16} /> : <IconEyeOff size={16} />}
                    </ButtonShowPsd>
                  }
                />
                <div className="flex justify-end mt-2">
                  <Link
                    to="/reset-password"
                    className="text-xs font-medium text-[#5fb0ff] hover:text-[#93c5fd] hover:underline"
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

            <div className="pt-5 border-t border-white/[0.08] text-center space-y-3">
              <p className="text-xs text-[#7d8da1]">¿Aún no tienes cuenta?</p>
              <Link
                to="/register"
                className="btn-outline-dark w-full h-10 text-sm inline-flex items-center justify-center"
              >
                Crear cuenta nueva
              </Link>
            </div>
          </div>

          {/* Panel derecho: visual motorsport */}
          <div className="hidden lg:block lg:col-span-6 relative bg-[#080f18] border-l border-[#2a384a]/70">
            <img
              src="/assets/imgs/login_brake.jpg"
              alt="Sistema de frenos de alto rendimiento Hurios Rally"
              className="w-full h-full object-cover object-center opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060b12] via-[#060b12]/35 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0e1621]/80 via-transparent to-transparent" />
            <div className="absolute bottom-8 left-8 right-8 space-y-2">
              <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5fb0ff] bg-[#0a7cff]/15 border border-[#0a7cff]/35 px-2.5 py-1 rounded">
                Repuestos y accesorios
              </span>
              <h2 className="font-display italic font-black text-2xl text-[#f2f6fb] uppercase leading-tight">
                Rendimiento y respaldo para tu vehículo
              </h2>
              <p className="text-xs text-[#a9b8ca] max-w-sm leading-relaxed">
                Stock verificado en almacén, boletas y facturas electrónicas al instante y asesoría técnica especializada.
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Login;
