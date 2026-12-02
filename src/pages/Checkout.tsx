import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Footer from "../components/layout/Footer";
import Navbar from "../components/layout/Navbar";
import { useCart } from "../context/CartContext";
import { getToken } from "../utils/token";
import { useRoleProtection } from "../hooks/useRoleProtection";
import { API_BASE_URL } from "../config/api";
import { getUserProfile } from "../api/user";
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconTruck,
} from "../components/ui/Icons";

type DocumentType = "dni" | "factura";
type DeliveryMethod = "pickup" | "delivery";

interface CheckoutFormData {
  fullName: string;
  phone: string;
  documentType: DocumentType;
  dni: string;
  companyName: string;
  ruc: string;
  companyAddress: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string;
  deliveryReference: string;
  deliveryDistrict: string;
}

export function Checkout() {
  useRoleProtection("checkout");
  const navigate = useNavigate();
  const { items, totalItems, totalPrice } = useCart();

  const [formData, setFormData] = useState<CheckoutFormData>({
    fullName: "",
    phone: "",
    documentType: "dni",
    dni: "",
    companyName: "",
    ruc: "",
    companyAddress: "",
    deliveryMethod: "pickup",
    deliveryAddress: "",
    deliveryReference: "",
    deliveryDistrict: "",
  });
  const [autofilledFromProfile, setAutofilledFromProfile] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const token = getToken();
    if (!token) {
      navigate("/login", { state: { from: "/checkout" } });
      return;
    }

    getUserProfile()
      .then((profile) => {
        if (profile.fullName || profile.phone || profile.address) {
          setAutofilledFromProfile(true);
        }
        setFormData((prev) => ({
          ...prev,
          fullName: prev.fullName || profile.fullName || "",
          phone: prev.phone || profile.phone || "",
          deliveryAddress: prev.deliveryAddress || profile.address || "",
        }));
      })
      .catch(() => {
        // Usuario sin perfil completo aún
      });
  }, [navigate]);

  useEffect(() => {
    if (items.length === 0) {
      navigate("/cart");
    }
  }, [items, navigate]);

  const shippingCost = totalPrice >= 200 ? 0 : 10;
  const finalTotal = totalPrice + shippingCost;

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    let nextValue = value;

    if (
      name === "fullName" ||
      name === "companyName" ||
      name === "deliveryDistrict"
    ) {
      nextValue = value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s.]/g, "");
    }

    if (name === "phone" || name === "dni" || name === "ruc") {
      nextValue = value.replace(/\D/g, "");
    }

    setFormData((prev) => ({
      ...prev,
      [name]: nextValue,
    }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (!formData.fullName.trim() || formData.fullName.trim().length < 3) {
      nextErrors.fullName = "Ingresa el nombre completo";
    }
    if (!/^\d{9}$/.test(formData.phone)) {
      nextErrors.phone = "Ingresa un celular válido de 9 dígitos";
    }

    if (formData.documentType === "dni") {
      if (!/^\d{8}$/.test(formData.dni)) {
        nextErrors.dni = "El DNI debe tener 8 dígitos";
      }
    } else {
      if (!formData.companyName.trim()) {
        nextErrors.companyName = "Ingresa la razón social";
      }
      if (!/^\d{11}$/.test(formData.ruc)) {
        nextErrors.ruc = "El RUC debe tener 11 dígitos";
      }
      if (!formData.companyAddress.trim()) {
        nextErrors.companyAddress = "Ingresa la dirección fiscal";
      }
    }

    if (formData.deliveryMethod === "delivery") {
      if (!formData.deliveryAddress.trim()) {
        nextErrors.deliveryAddress = "Ingresa la dirección de entrega";
      }
      if (!formData.deliveryDistrict.trim()) {
        nextErrors.deliveryDistrict = "Ingresa el distrito";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    sessionStorage.setItem("checkoutData", JSON.stringify(formData));
    navigate("/payment");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F9FF]">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="pb-6 border-b border-slate-200/80 mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <button
                type="button"
                onClick={() => navigate("/cart")}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#27557a] hover:underline mb-2 cursor-pointer"
              >
                <IconArrowLeft size={14} />
                Volver al carrito
              </button>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0C1424]">
                Datos de comprobante y entrega
              </h1>
            </div>
            {autofilledFromProfile && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D] bg-[#F0FDF4] border border-green-200 px-3 py-1 rounded-full self-start sm:self-auto">
                <IconCheck size={13} />
                Autocompletado desde tu perfil
              </span>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Formulario */}
              <div className="lg:col-span-8 space-y-5">
                {/* Información personal */}
                <section className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-4">
                  <h2 className="text-base font-semibold text-[#0C1424]">
                    1. Datos de contacto
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Nombre completo
                      </label>
                      <input
                        type="text"
                        name="fullName"
                        value={formData.fullName}
                        onChange={handleInputChange}
                        placeholder="Nombre y apellidos"
                        className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 text-sm text-[#0C1424] outline-none focus:border-[#27557a] focus:ring-2 focus:ring-[#27557a]/15"
                      />
                      {errors.fullName && (
                        <p className="text-xs text-[#DC2626] mt-1">
                          {errors.fullName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Celular
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="987654321"
                        maxLength={9}
                        className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 font-mono-num text-sm text-[#0C1424] outline-none focus:border-[#27557a] focus:ring-2 focus:ring-[#27557a]/15"
                      />
                      {errors.phone && (
                        <p className="text-xs text-[#DC2626] mt-1">
                          {errors.phone}
                        </p>
                      )}
                    </div>
                  </div>
                </section>

                {/* Comprobante */}
                <section className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-4">
                  <h2 className="text-base font-semibold text-[#0C1424]">
                    2. Comprobante electrónico
                  </h2>

                  <div className="grid grid-cols-2 gap-3">
                    <label
                      className={`h-11 px-4 rounded-lg border flex items-center gap-2.5 cursor-pointer transition-colors duration-150 ${
                        formData.documentType === "dni"
                          ? "border-[#27557a] bg-[#EBF3FA] text-[#27557a]"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-[#F3F9FF]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="documentType"
                        value="dni"
                        checked={formData.documentType === "dni"}
                        onChange={handleInputChange}
                        className="accent-[#27557a]"
                      />
                      <span className="text-sm font-medium">Boleta (DNI)</span>
                    </label>

                    <label
                      className={`h-11 px-4 rounded-lg border flex items-center gap-2.5 cursor-pointer transition-colors duration-150 ${
                        formData.documentType === "factura"
                          ? "border-[#27557a] bg-[#EBF3FA] text-[#27557a]"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-[#F3F9FF]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="documentType"
                        value="factura"
                        checked={formData.documentType === "factura"}
                        onChange={handleInputChange}
                        className="accent-[#27557a]"
                      />
                      <span className="text-sm font-medium">Factura (RUC)</span>
                    </label>
                  </div>

                  {formData.documentType === "dni" ? (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Número de DNI
                      </label>
                      <input
                        type="text"
                        name="dni"
                        value={formData.dni}
                        onChange={handleInputChange}
                        placeholder="8 dígitos"
                        maxLength={8}
                        className="w-full sm:w-64 h-10 bg-white border border-slate-300 rounded-lg px-3 font-mono-num text-sm text-[#0C1424] outline-none focus:border-[#27557a] focus:ring-2 focus:ring-[#27557a]/15"
                      />
                      {errors.dni && (
                        <p className="text-xs text-[#DC2626] mt-1">
                          {errors.dni}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Razón social
                        </label>
                        <input
                          type="text"
                          name="companyName"
                          value={formData.companyName}
                          onChange={handleInputChange}
                          placeholder="Empresa S.A.C."
                          className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 text-sm text-[#0C1424] outline-none focus:border-[#27557a]"
                        />
                        {errors.companyName && (
                          <p className="text-xs text-[#DC2626] mt-1">
                            {errors.companyName}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          RUC
                        </label>
                        <input
                          type="text"
                          name="ruc"
                          value={formData.ruc}
                          onChange={handleInputChange}
                          placeholder="20123456789"
                          maxLength={11}
                          className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 font-mono-num text-sm text-[#0C1424] outline-none focus:border-[#27557a]"
                        />
                        {errors.ruc && (
                          <p className="text-xs text-[#DC2626] mt-1">
                            {errors.ruc}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Dirección fiscal
                        </label>
                        <input
                          type="text"
                          name="companyAddress"
                          value={formData.companyAddress}
                          onChange={handleInputChange}
                          placeholder="Av. Principal 123, Lima"
                          className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 text-sm text-[#0C1424] outline-none focus:border-[#27557a]"
                        />
                        {errors.companyAddress && (
                          <p className="text-xs text-[#DC2626] mt-1">
                            {errors.companyAddress}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </section>

                {/* Entrega */}
                <section className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-4">
                  <h2 className="text-base font-semibold text-[#0C1424]">
                    3. Modalidad de entrega
                  </h2>

                  <div className="space-y-3">
                    <div
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          deliveryMethod: "pickup",
                        }))
                      }
                      className={`border rounded-xl p-4 cursor-pointer transition-colors duration-150 ${
                        formData.deliveryMethod === "pickup"
                          ? "border-[#27557a] bg-[#EBF3FA]/60"
                          : "border-slate-200 hover:bg-[#F3F9FF]"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="deliveryMethod"
                          value="pickup"
                          checked={formData.deliveryMethod === "pickup"}
                          onChange={handleInputChange}
                          className="mt-1 accent-[#27557a]"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#0C1424]">
                              Retiro en tienda Comas
                            </span>
                            <span className="font-mono-num text-xs font-medium text-[#15803D]">
                              Gratis
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1">
                            Av. 22 de Agosto 1012, Comas 15312 · Lun - Sáb 08:30 a 19:00
                          </p>
                        </div>
                      </div>
                    </div>

                    <div
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          deliveryMethod: "delivery",
                        }))
                      }
                      className={`border rounded-xl p-4 cursor-pointer transition-colors duration-150 ${
                        formData.deliveryMethod === "delivery"
                          ? "border-[#27557a] bg-[#EBF3FA]/60"
                          : "border-slate-200 hover:bg-[#F3F9FF]"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="deliveryMethod"
                          value="delivery"
                          checked={formData.deliveryMethod === "delivery"}
                          onChange={handleInputChange}
                          className="mt-1 accent-[#27557a]"
                        />
                        <div className="flex-1 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#0C1424]">
                              Entrega a domicilio
                            </span>
                            <span
                              className={`font-mono-num text-xs font-medium ${
                                totalPrice >= 200
                                  ? "text-[#15803D]"
                                  : "text-slate-700"
                              }`}
                            >
                              {totalPrice >= 200 ? "Gratis" : "S/ 10.00"}
                            </span>
                          </div>

                          {formData.deliveryMethod === "delivery" && (
                            <div
                              className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">
                                  Dirección exacta
                                </label>
                                <input
                                  type="text"
                                  name="deliveryAddress"
                                  value={formData.deliveryAddress}
                                  onChange={handleInputChange}
                                  placeholder="Av. / Calle / Mz. Lt."
                                  className="w-full h-9 bg-white border border-slate-300 rounded-lg px-3 text-sm text-[#0C1424] outline-none focus:border-[#27557a]"
                                />
                                {errors.deliveryAddress && (
                                  <p className="text-xs text-[#DC2626] mt-1">
                                    {errors.deliveryAddress}
                                  </p>
                                )}
                              </div>

                              <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">
                                  Distrito
                                </label>
                                <input
                                  type="text"
                                  name="deliveryDistrict"
                                  value={formData.deliveryDistrict}
                                  onChange={handleInputChange}
                                  placeholder="Comas, Carabayllo, Los Olivos"
                                  className="w-full h-9 bg-white border border-slate-300 rounded-lg px-3 text-sm text-[#0C1424] outline-none focus:border-[#27557a]"
                                />
                                {errors.deliveryDistrict && (
                                  <p className="text-xs text-[#DC2626] mt-1">
                                    {errors.deliveryDistrict}
                                  </p>
                                )}
                              </div>

                              <div className="sm:col-span-2">
                                <label className="block text-xs font-medium text-slate-700 mb-1">
                                  Referencia
                                </label>
                                <input
                                  type="text"
                                  name="deliveryReference"
                                  value={formData.deliveryReference}
                                  onChange={handleInputChange}
                                  placeholder="Cerca al paradero o taller"
                                  className="w-full h-9 bg-white border border-slate-300 rounded-lg px-3 text-sm text-[#0C1424] outline-none focus:border-[#27557a]"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              {/* Resumen */}
              <div className="lg:col-span-4 lg:sticky lg:top-20">
                <div className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-4">
                  <h2 className="text-base font-semibold text-[#0C1424]">
                    Resumen del pedido
                  </h2>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        Repuestos ({totalItems})
                      </span>
                      <span className="font-mono-num font-medium text-[#0C1424]">
                        S/ {totalPrice.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600 inline-flex items-center gap-1.5">
                        <IconTruck size={14} />
                        Envío
                      </span>
                      <span
                        className={`font-mono-num font-medium ${
                          shippingCost === 0 ? "text-[#15803D]" : "text-[#0C1424]"
                        }`}
                      >
                        {shippingCost === 0
                          ? "Gratis"
                          : `S/ ${shippingCost.toFixed(2)}`}
                      </span>
                    </div>
                    <div className="border-t border-slate-200 pt-3 flex justify-between items-baseline">
                      <span className="text-sm font-semibold text-[#0C1424]">
                        Total a pagar
                      </span>
                      <span className="font-mono-num text-xl font-semibold text-[#27557a]">
                        S/ {finalTotal.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full h-11 rounded-lg bg-[#27557a] hover:bg-[#1e4361] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer active:scale-[0.98]"
                  >
                    Continuar al pago
                    <IconArrowRight size={16} />
                  </button>

                  <div className="border-t border-slate-100 pt-4 space-y-3 max-h-60 overflow-y-auto">
                    {items.map((item) => {
                      const imgUrl = item.imageUrl
                        ? item.imageUrl.startsWith("http") ||
                          item.imageUrl.startsWith("/assets") ||
                          item.imageUrl.startsWith("blob:")
                          ? item.imageUrl
                          : `${API_BASE_URL}${item.imageUrl}`
                        : "/assets/imgs/placeholder.svg";

                      return (
                        <div key={item.id} className="flex items-center gap-3">
                          <img
                            src={imgUrl}
                            alt={item.name}
                            className="w-11 h-11 rounded-lg object-cover border border-slate-200/80 bg-[#F3F9FF] shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-[#0C1424] truncate">
                              {item.name}
                            </p>
                            <p className="font-mono-num text-[11px] text-slate-500">
                              {item.quantity} × S/ {item.price.toFixed(2)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Checkout;
