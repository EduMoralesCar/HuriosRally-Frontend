import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { ProfileAvatar } from "../components/ui/ProfileAvatar";
import {
  getUserProfile,
  updateUserProfile,
  type UserProfile as UserProfileType,
} from "../api/user";
import { getToken } from "../utils/token";
import { IconCheck, IconEdit, IconReceipt } from "../components/ui/Icons";

export function UserProfile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfileType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  useEffect(() => {
    if (!getToken()) {
      navigate("/login");
      return;
    }
    void loadProfile();
  }, [navigate]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getUserProfile();
      setProfile(data);
      setFullName(data.fullName || "");
      setPhone(data.phone || "");
      setAddress(data.address || "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al cargar el perfil",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      setSuccessMessage(null);

      if (phone && !/^\d{9}$/.test(phone)) {
        throw new Error("El celular debe tener 9 dígitos");
      }

      await updateUserProfile({
        fullName,
        phone,
        address,
      });

      setSuccessMessage("Perfil actualizado correctamente");
      setEditing(false);
      await loadProfile();
      setTimeout(() => setSuccessMessage(null), 3500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al actualizar el perfil",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditing(false);
    setFullName(profile?.fullName || "");
    setPhone(profile?.phone || "");
    setAddress(profile?.address || "");
    setError(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#060b12]">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-6 border-b border-white/[0.08]">
            <div>
              <h1 className="section-heading-bars text-2xl sm:text-3xl font-bold italic text-[#f2f6fb]">
                Mi cuenta
              </h1>
              <p className="text-sm text-[#a9b8ca] mt-1">
                Administra tus datos personales y dirección predeterminada de entrega
              </p>
            </div>
            <Link
              to="/my-orders"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#0e1621] border border-[#2a384a] hover:border-[#0a7cff] text-xs font-medium text-[#d5dfeb] self-start sm:self-auto"
            >
              <IconReceipt size={15} className="text-[#5fb0ff]" />
              Ver mis pedidos
            </Link>
          </div>

          {error && (
            <div className="bg-[#e5484d]/15 border border-[#e5484d]/40 rounded-xl p-4 text-sm text-[#ff8a8a]">
              {error}
            </div>
          )}

          {successMessage && (
            <div className="bg-[#4cc38a]/15 border border-[#4cc38a]/30 rounded-xl p-4 text-sm text-[#4cc38a] inline-flex items-center gap-2 w-full">
              <IconCheck size={16} />
              {successMessage}
            </div>
          )}

          {loading ? (
            <div className="bg-[#0e1621] border border-[#2a384a] rounded-xl p-8 text-sm text-[#a9b8ca]">
              Cargando perfil...
            </div>
          ) : (
            <div className="bg-[#0e1621] border border-[#2a384a] rounded-2xl p-6 sm:p-8 space-y-6">
              {/* Cabecera del perfil */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
                <div className="flex items-center gap-4">
                  <ProfileAvatar
                    imageUrl={profile?.profileImage}
                    size="large"
                    onImageUpdate={(newUrl) =>
                      setProfile((prev) =>
                        prev ? { ...prev, profileImage: newUrl } : prev,
                      )
                    }
                  />
                  <div>
                    <h2 className="text-lg font-semibold text-[#f2f6fb]">
                      {profile?.fullName || "Usuario Hurios Rally"}
                    </h2>
                    <p className="text-sm text-[#a9b8ca]">{profile?.email}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="px-2 py-0.5 rounded bg-[#0057d9]/25 border border-[#0a7cff]/40 text-[#5fb0ff] text-[11px] font-medium">
                        {profile?.role || "CLIENTE"}
                      </span>
                      {profile?.createdAt && (
                        <span className="font-mono-num text-[11px] text-[#7d8da1]">
                          Desde{" "}
                          {new Date(profile.createdAt).toLocaleDateString(
                            "es-PE",
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {!editing && (
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="btn-outline-dark h-9 px-4 text-xs font-medium inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                  >
                    <IconEdit size={14} />
                    Editar datos
                  </button>
                )}
              </div>

              {editing ? (
                <form onSubmit={handleSave} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-[#d5dfeb] mb-1.5">
                      Nombre completo
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nombre y apellidos"
                      className="w-full h-10 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3 text-sm text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff]"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#d5dfeb] mb-1.5">
                      Celular
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) =>
                        setPhone(e.target.value.replace(/\D/g, "").slice(0, 9))
                      }
                      placeholder="987654321"
                      maxLength={9}
                      className="w-full h-10 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3 font-mono-num text-sm text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff]"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#d5dfeb] mb-1.5">
                      Dirección de entrega predeterminada
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Av. / Jr. / Mz. Lt."
                      className="w-full h-10 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3 text-sm text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff]"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-primary h-10 px-5 text-sm disabled:opacity-50 cursor-pointer"
                    >
                      {saving ? "Guardando..." : "Guardar cambios"}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancel}
                      className="btn-outline-dark h-10 px-4 text-sm font-medium cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              ) : (
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="bg-[#0a121d] border border-[#2a384a] rounded-lg p-3.5">
                    <dt className="text-xs text-[#7d8da1]">Nombre completo</dt>
                    <dd className="font-medium text-[#f2f6fb] mt-0.5">
                      {profile?.fullName || "No registrado"}
                    </dd>
                  </div>

                  <div className="bg-[#0a121d] border border-[#2a384a] rounded-lg p-3.5">
                    <dt className="text-xs text-[#7d8da1]">Celular</dt>
                    <dd className="font-mono-num font-medium text-[#f2f6fb] mt-0.5">
                      {profile?.phone || "No registrado"}
                    </dd>
                  </div>

                  <div className="sm:col-span-2 bg-[#0a121d] border border-[#2a384a] rounded-lg p-3.5">
                    <dt className="text-xs text-[#7d8da1]">
                      Dirección de entrega
                    </dt>
                    <dd className="font-medium text-[#f2f6fb] mt-0.5">
                      {profile?.address || "No registrada"}
                    </dd>
                  </div>
                </dl>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default UserProfile;
