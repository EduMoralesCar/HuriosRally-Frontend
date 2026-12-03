import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { BrandLogo } from "../components/ui/BrandLogo";
import { registerUser } from "../api/auth";
import { Input } from "../components/ui/Input";
import { ButtonState } from "../components/ui/ButtonState";
import ButtonShowPsd from "../components/ui/ButtonShowPwd";
import { IconEye, IconEyeOff } from "../components/ui/Icons";

const ALLOWED_EMAIL_DOMAINS = [
  "gmail.com",
  "hotmail.com",
  "outlook.com",
  "yahoo.com",
  "live.com",
  "icloud.com",
  "utp.edu.pe",
];

export function Register() {
  const navigate = useNavigate();

  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [celular, setCelular] = useState("");
  const [clave, setClave] = useState("");
  const [repetirClave, setRepetirClave] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [verRepetir, setVerRepetir] = useState(false);

  const [loading, setLoading] = useState(false);
  const [clicked, setClicked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEmailValid = (() => {
    const emailPattern = /^[^\s@]+@([^\s@]+)\.([a-z]{2,})$/i;
    const match = correo.trim().match(emailPattern);
    if (!match) return false;
    const domain = `${match[1]}.${match[2]}`.toLowerCase();
    return (
      ALLOWED_EMAIL_DOMAINS.includes(domain) ||
      correo.trim().includes(".edu") ||
      correo.trim().includes(".com")
    );
  })();

  const isNombreValid = nombre.trim().length >= 3;
  const isCelularValid = /^9\d{8}$/.test(celular);
  const isPasswordMatch = clave.length >= 8 && clave === repetirClave;
  const isFormValid =
    isNombreValid && isEmailValid && isCelularValid && isPasswordMatch;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || loading) return;

    setLoading(true);
    setClicked(true);
    setError(null);

    try {
      await registerUser({
        fullName: nombre.trim(),
        email: correo.trim(),
        password: clave,
        phone: celular,
      });
      navigate(`/verify-email?email=${encodeURIComponent(correo.trim())}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo completar el registro",
      );
      setClicked(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#060b12] text-[#f2f6fb]">
      <Navbar />

      <main className="flex-1 flex flex-col justify-center items-center px-4 py-10">
        <div className="w-full max-w-lg bg-[#0e1621] border border-[#2a384a] rounded-2xl p-6 sm:p-8 space-y-6 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]">
          <div className="flex flex-col items-center text-center space-y-3">
            <BrandLogo />
            <div className="pt-1">
              <h1 className="font-display italic font-black text-2xl sm:text-3xl tracking-tight text-[#f2f6fb] uppercase">
                Crear cuenta
              </h1>
              <p className="text-sm text-[#a9b8ca] mt-1">
                Registra tus datos para comprar repuestos y emitir comprobantes
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Input
                  label="Nombre completo"
                  type="text"
                  value={nombre}
                  onChange={(e) =>
                    setNombre(
                      e.target.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, ""),
                    )
                  }
                  placeholder="Nombre y apellidos"
                />
              </div>

              <div className="sm:col-span-2">
                <Input
                  label="Correo electrónico"
                  type="email"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="correo@gmail.com"
                />
                {correo.length > 0 && !isEmailValid && (
                  <p className="text-xs text-[#fcd34d] mt-1">
                    Usa un correo válido (gmail, outlook, hotmail, yahoo o institucional)
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <Input
                  label="Celular (9 dígitos)"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={celular}
                  onChange={(e) =>
                    setCelular(e.target.value.replace(/\D/g, "").slice(0, 9))
                  }
                  placeholder="987654321"
                  maxLength={9}
                />
                {celular.length > 0 && !isCelularValid && (
                  <p className="text-xs text-[#ff8a8a] mt-1">
                    Debe iniciar con 9 y tener 9 dígitos ({celular.length}/9)
                  </p>
                )}
              </div>

              <div>
                <Input
                  label="Contraseña"
                  type={verClave ? "text" : "password"}
                  value={clave}
                  onChange={(e) => setClave(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  minLength={8}
                  rightIcon={
                    <ButtonShowPsd
                      onClick={() => setVerClave((prev) => !prev)}
                      aria-label={verClave ? "Ocultar" : "Mostrar"}
                      className="bg-transparent border-0 cursor-pointer text-[#a9b8ca] hover:text-[#f2f6fb] p-0 flex items-center"
                    >
                      {verClave ? <IconEye size={16} /> : <IconEyeOff size={16} />}
                    </ButtonShowPsd>
                  }
                />
              </div>

              <div>
                <Input
                  label="Confirmar contraseña"
                  type={verRepetir ? "text" : "password"}
                  value={repetirClave}
                  onChange={(e) => setRepetirClave(e.target.value)}
                  placeholder="Repite la contraseña"
                  minLength={8}
                  rightIcon={
                    <ButtonShowPsd
                      onClick={() => setVerRepetir((prev) => !prev)}
                      aria-label={verRepetir ? "Ocultar" : "Mostrar"}
                      className="bg-transparent border-0 cursor-pointer text-[#a9b8ca] hover:text-[#f2f6fb] p-0 flex items-center"
                    >
                      {verRepetir ? (
                        <IconEye size={16} />
                      ) : (
                        <IconEyeOff size={16} />
                      )}
                    </ButtonShowPsd>
                  }
                />
              </div>
            </div>

            {clave.length > 0 && (
              <div className="bg-[#0a121d] border border-[#2a384a] rounded-lg p-3 text-xs space-y-1">
                <p
                  className={
                    clave.length >= 8 ? "text-[#4cc38a]" : "text-[#a9b8ca]"
                  }
                >
                  · Mínimo 8 caracteres {clave.length >= 8 ? "(completo)" : ""}
                </p>
                {repetirClave.length > 0 && (
                  <p
                    className={
                      clave === repetirClave
                        ? "text-[#4cc38a]"
                        : "text-[#ff8a8a]"
                    }
                  >
                    ·{" "}
                    {clave === repetirClave
                      ? "Las contraseñas coinciden"
                      : "Las contraseñas no coinciden"}
                  </p>
                )}
              </div>
            )}

            {error && (
              <div className="bg-[#2a1215] border border-[#ef4444]/40 text-[#ff8a8a] px-3.5 py-2.5 rounded-lg text-xs font-medium">
                {error}
              </div>
            )}

            <div className="pt-1">
              <ButtonState
                initialText="Crear cuenta"
                successText="Registrando..."
                disabled={!isFormValid || loading}
                clicked={clicked}
              />
            </div>

            <div className="pt-4 border-t border-white/[0.08] text-center space-y-3">
              <p className="text-xs text-[#7d8da1]">¿Ya tienes una cuenta?</p>
              <Link
                to="/login"
                className="btn-outline-dark w-full h-10 text-sm inline-flex items-center justify-center"
              >
                Iniciar sesión
              </Link>
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Register;
