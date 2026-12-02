import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import Footer from "../components/layout/Footer";
import Navbar from "../components/layout/Navbar";
import { useCart } from "../context/CartContext";
import { getToken, handleUnauthorizedResponse } from "../utils/token";
import { generateBoletaPDF, generateFacturaPDF } from "../utils/pdfGenerator";
import { useRoleProtection } from "../hooks/useRoleProtection";
import { API_BASE_URL } from "../config/api";
import { recordSaleAndNotify, recordStockOverride } from "../api/realtimeSync";
import { Input } from "../components/ui/Input";
import ButtonShowPsd from "../components/ui/ButtonShowPwd";
import {
  IconArrowLeft,
  IconCheck,
  IconCreditCard,
  IconEye,
  IconEyeOff,
  IconLock,
  IconSmartphone,
} from "../components/ui/Icons";

type PaymentMethod = "card" | "yape";

interface CardData {
  cardNumber: string;
  cardName: string;
  expiry: string;
  cvc: string;
}

interface YapeData {
  phone: string;
  approvalCode: string;
}

const COMPANY_YAPE_DISPLAY = "+51 937 395 986";
const COMPANY_YAPE_NAME = "Hurios Rally E.I.R.L.";

export function Payment() {
  useRoleProtection("payment");
  const navigate = useNavigate();
  const { items, totalPrice, clearCart } = useCart();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingError, setProcessingError] = useState("");
  const [showThankYouModal, setShowThankYouModal] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [showCvc, setShowCvc] = useState(false);

  const [cardData, setCardData] = useState<CardData>({
    cardNumber: "",
    cardName: "",
    expiry: "",
    cvc: "",
  });
  const [cardBrand, setCardBrand] = useState<string>("");
  const cardInputRef = useRef<HTMLInputElement | null>(null);
  const expiryInputRef = useRef<HTMLInputElement | null>(null);
  const [cardErrors, setCardErrors] = useState<Record<string, string>>({});

  const [yapeData, setYapeData] = useState<YapeData>({
    phone: "",
    approvalCode: "",
  });
  const [yapeErrors, setYapeErrors] = useState<Record<string, string>>({});

  const checkoutInfo = React.useMemo(() => {
    try {
      return JSON.parse(sessionStorage.getItem("checkoutData") || "{}");
    } catch {
      return {};
    }
  }, []);

  useEffect(() => {
    if (checkoutInfo?.fullName) {
      setCardData((prev) =>
        prev.cardName
          ? prev
          : { ...prev, cardName: String(checkoutInfo.fullName).toUpperCase() },
      );
    }
    if (checkoutInfo?.phone) {
      setYapeData((prev) =>
        prev.phone ? prev : { ...prev, phone: String(checkoutInfo.phone) },
      );
    }
  }, [checkoutInfo]);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      navigate("/login", { state: { from: "/payment" } });
      return;
    }

    const checkoutData = sessionStorage.getItem("checkoutData");
    if (!showThankYouModal && (!checkoutData || items.length === 0)) {
      navigate("/cart");
    }
  }, [navigate, items, showThankYouModal]);

  const shippingCost = totalPrice >= 200 ? 0 : 10;
  const finalTotal = totalPrice + shippingCost;

  const sanitizeNumber = (s: string) => s.replace(/\s+/g, "");

  const detectCardBrand = (digits: string) => {
    if (/^4/.test(digits)) return "visa";
    if (/^(34|37)/.test(digits)) return "amex";
    if (/^(5[1-5])/.test(digits)) return "mastercard";
    if (/^(222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) {
      return "mastercard";
    }
    return "";
  };

  const formatCardGroups = (digits: string, brand: string) => {
    if (brand === "amex") {
      const clean = digits.slice(0, 15);
      const p1 = clean.slice(0, 4);
      const p2 = clean.slice(4, 10);
      const p3 = clean.slice(10, 15);
      return [p1, p2, p3].filter(Boolean).join(" ");
    }
    const clean = digits.slice(0, 16);
    return clean.match(/.{1,4}/g)?.join(" ") || clean;
  };

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawDigits = e.target.value.replace(/\D/g, "").slice(0, 19);
    const brand = detectCardBrand(rawDigits);
    const formatted = formatCardGroups(rawDigits, brand);
    setCardBrand(brand);
    setCardData((prev) => ({ ...prev, cardNumber: formatted }));
    if (cardErrors.cardNumber) {
      setCardErrors((prev) => ({ ...prev, cardNumber: "" }));
    }
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
    let formatted = digits;
    if (digits.length >= 3) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    setCardData((prev) => ({ ...prev, expiry: formatted }));
    if (cardErrors.expiry) {
      setCardErrors((prev) => ({ ...prev, expiry: "" }));
    }
  };

  const luhnCheck = (digits: string) => {
    let sum = 0;
    let shouldDouble = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let digit = parseInt(digits.charAt(i), 10);
      if (shouldDouble) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      shouldDouble = !shouldDouble;
    }
    return sum % 10 === 0;
  };

  const validateCardPayment = (): boolean => {
    const errors: Record<string, string> = {};
    const numSan = sanitizeNumber(cardData.cardNumber);

    if (!numSan) {
      errors.cardNumber = "Ingresa el número de tarjeta";
    } else if (numSan.length < 13 || numSan.length > 19 || !luhnCheck(numSan)) {
      errors.cardNumber = "Número de tarjeta no válido";
    }

    if (!cardData.cardName.trim()) {
      errors.cardName = "Nombre del titular requerido";
    }

    const expMatch = cardData.expiry.match(
      /^(0[1-9]|1[0-2])\/(?:(\d{2})|(\d{4}))$/,
    );
    if (!expMatch) {
      errors.expiry = "Fecha inválida (MM/AA)";
    } else {
      const month = parseInt(expMatch[1], 10);
      const yearRaw = expMatch[2] || expMatch[3];
      let year = parseInt(yearRaw, 10);
      if (yearRaw.length === 2) {
        const prefix = Math.floor(new Date().getFullYear() / 100) * 100;
        year += prefix;
        if (year < new Date().getFullYear()) year += 100;
      }
      const expDate = new Date(year, month, 0, 23, 59, 59);
      if (expDate < new Date()) errors.expiry = "Tarjeta expirada";
    }

    if (!/^\d{3,4}$/.test(cardData.cvc)) {
      errors.cvc = "CVC inválido";
    }

    setCardErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateYapePayment = (): boolean => {
    const errors: Record<string, string> = {};

    if (!yapeData.phone.trim()) {
      errors.phone = "Ingresa el celular con el que realizaste el Yape";
    } else if (!/^\d{9}$/.test(yapeData.phone)) {
      errors.phone = "El celular debe tener exactamente 9 dígitos";
    }

    if (!yapeData.approvalCode.trim()) {
      errors.approvalCode = "Código de aprobación requerido";
    } else if (!/^\d+$/.test(yapeData.approvalCode)) {
      errors.approvalCode = "El código solo debe contener números";
    } else if (yapeData.approvalCode.length !== 6) {
      errors.approvalCode = "El código debe tener exactamente 6 dígitos";
    }

    setYapeErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessingError("");

    const isValid =
      paymentMethod === "card" ? validateCardPayment() : validateYapePayment();
    if (!isValid) return;

    setIsProcessing(true);

    try {
      const token = getToken();
      if (!token) {
        throw new Error("No hay sesión activa");
      }

      const checkoutData = JSON.parse(
        sessionStorage.getItem("checkoutData") || "{}",
      );

      const paymentData = {
        checkoutInfo: checkoutData,
        paymentMethod,
        paymentDetails:
          paymentMethod === "card"
            ? {
                cardNumber: sanitizeNumber(cardData.cardNumber).slice(-4),
                cardName: cardData.cardName,
                brand: cardBrand || "visa",
              }
            : {
                phone: yapeData.phone,
                approvalCode: yapeData.approvalCode,
              },
        items: items.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
          price: item.price,
        })),
        totalPrice,
        shippingCost,
        finalTotal,
      };

      const res = await fetch(`${API_BASE_URL}/payments/process`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(paymentData),
      });

      if (res.status === 401 || res.status === 403) {
        handleUnauthorizedResponse();
      }

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(
          errorData.error || errorData.message || "Error al procesar el pago",
        );
      }

      const result = await res.json();

      // Sincronizar overrides de stock y notificar venta en tiempo real
      items.forEach((it) => {
        if (typeof it.stock === "number") {
          const updatedStock = Math.max(0, it.stock - it.quantity);
          recordStockOverride(it.id, updatedStock);
        }
      });

      const paymentMethodLabel =
        paymentMethod === "card" ? "Tarjeta" : "Yape";
      const deliveryMethodLabel =
        checkoutData.deliveryMethod === "pickup"
          ? "Recojo en tienda"
          : "Entrega a domicilio";

      await recordSaleAndNotify({
        id: result.orderId || Date.now(),
        orderId: result.orderId || Date.now(),
        fullName: checkoutData.fullName || "Cliente Web",
        customerName: checkoutData.fullName || "Cliente Web",
        total: finalTotal,
        paymentMethod: paymentMethodLabel,
        items: items.map((i) => ({
          productId: i.id,
          productName: i.name,
          category: i.category,
          quantity: i.quantity,
          unitPrice: i.price,
        })),
        createdAt: new Date().toISOString(),
      });

      const pdfItems = items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.price,
        total: item.price * item.quantity,
      }));
      const currentDate = new Date().toLocaleDateString("es-PE");
      const baseImponible = finalTotal / 1.18;
      const igvCalculado = finalTotal - baseImponible;

      if (checkoutData.documentType === "dni") {
        await generateBoletaPDF({
          boletaNumber: `B001-${result.orderId || "00001"}`,
          date: currentDate,
          clientName: checkoutData.fullName,
          clientDNI: checkoutData.dni,
          items: pdfItems,
          subtotal: totalPrice,
          igv: igvCalculado,
          total: finalTotal,
          paymentMethod: paymentMethodLabel,
          deliveryMethod: deliveryMethodLabel,
        });
      } else {
        await generateFacturaPDF({
          facturaNumber: `F001-${result.orderId || "00001"}`,
          date: currentDate,
          clientName: checkoutData.companyName,
          clientRUC: checkoutData.ruc,
          clientAddress: checkoutData.companyAddress,
          items: pdfItems,
          subtotal: totalPrice,
          anticipos: 0,
          descuentos: 0,
          valorVenta: baseImponible,
          isc: 0,
          igv: igvCalculado,
          total: finalTotal,
          paymentMethod: paymentMethodLabel,
          deliveryMethod: deliveryMethodLabel,
        });
      }

      setOrderId(String(result.orderId || "00001"));
      setIsProcessing(false);
      setShowThankYouModal(true);
    } catch (error) {
      setProcessingError(
        error instanceof Error
          ? error.message
          : "Error al procesar el pago. Intenta nuevamente.",
      );
      setIsProcessing(false);
    }
  };

  const finishOrderNavigation = (target: string) => {
    clearCart();
    sessionStorage.removeItem("checkoutData");
    setShowThankYouModal(false);
    navigate(target);
  };

  const resolveImg = (url?: string) => {
    if (!url) return "/assets/imgs/placeholder.svg";
    if (
      url.startsWith("http") ||
      url.startsWith("/assets") ||
      url.startsWith("blob:")
    ) {
      return url;
    }
    return `${API_BASE_URL}${url}`;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F9FF]">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="pb-6 border-b border-slate-200/80 mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <button
                type="button"
                onClick={() => navigate("/checkout")}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#27557a] hover:underline mb-2 cursor-pointer"
              >
                <IconArrowLeft size={14} />
                Volver a datos de entrega
              </button>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0C1424]">
                Método de pago
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Tu comprobante electrónico PDF se descargará al confirmar la compra
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <IconLock size={14} className="text-[#15803D]" />
              <span>Transacción cifrada</span>
            </div>
          </div>

          <form onSubmit={handleSubmitPayment}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Columna izquierda: 7 cols */}
              <div className="lg:col-span-7 space-y-5">
                {/* Selector método */}
                <section className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-4">
                  <h2 className="text-base font-semibold text-[#0C1424]">
                    1. Selecciona tu medio de pago
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("card")}
                      className={`p-4 rounded-xl border text-left transition-colors duration-150 cursor-pointer flex items-start justify-between ${
                        paymentMethod === "card"
                          ? "border-[#27557a] bg-[#EBF3FA]"
                          : "border-slate-200 bg-white hover:bg-[#F3F9FF]"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-white border border-slate-200/80 text-[#27557a] flex items-center justify-center shrink-0">
                          <IconCreditCard size={18} />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#0C1424]">
                            Tarjeta crédito o débito
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Visa, Mastercard o Amex
                          </p>
                        </div>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center mt-0.5 ${
                          paymentMethod === "card"
                            ? "border-[#27557a]"
                            : "border-slate-300"
                        }`}
                      >
                        {paymentMethod === "card" && (
                          <span className="w-2 h-2 rounded-full bg-[#27557a]" />
                        )}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod("yape")}
                      className={`p-4 rounded-xl border text-left transition-colors duration-150 cursor-pointer flex items-start justify-between ${
                        paymentMethod === "yape"
                          ? "border-[#27557a] bg-[#EBF3FA]"
                          : "border-slate-200 bg-white hover:bg-[#F3F9FF]"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-white border border-slate-200/80 text-[#27557a] flex items-center justify-center shrink-0">
                          <IconSmartphone size={18} />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#0C1424]">
                            Transferencia Yape
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Validación por código de 6 dígitos
                          </p>
                        </div>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center mt-0.5 ${
                          paymentMethod === "yape"
                            ? "border-[#27557a]"
                            : "border-slate-300"
                        }`}
                      >
                        {paymentMethod === "yape" && (
                          <span className="w-2 h-2 rounded-full bg-[#27557a]" />
                        )}
                      </span>
                    </button>
                  </div>
                </section>

                {/* Vista Tarjeta */}
                {paymentMethod === "card" && (
                  <section className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-5">
                    <h2 className="text-base font-semibold text-[#0C1424]">
                      2. Detalles de la tarjeta
                    </h2>

                    {/* Tarjeta física en código (pizarra mate, sin gradientes) */}
                    <div className="rounded-xl bg-[#16324F] border border-slate-700/80 p-6 text-white space-y-6">
                      <div className="flex items-center justify-between">
                        <div className="w-10 h-7 rounded bg-slate-700/80 border border-slate-500/50 flex items-center justify-center">
                          <span className="w-5 h-3.5 border border-slate-400/60 rounded-sm" />
                        </div>
                        <span className="font-mono-num text-xs font-medium tracking-wider text-slate-300">
                          {cardBrand ? cardBrand.toUpperCase() : "HURIOS PAY"}
                        </span>
                      </div>

                      <div className="font-mono-num text-lg sm:text-xl tracking-[0.16em] text-white">
                        {cardData.cardNumber || "•••• •••• •••• ••••"}
                      </div>

                      <div className="flex items-end justify-between gap-4 pt-1">
                        <div className="min-w-0">
                          <p className="text-[10px] text-slate-400">Titular</p>
                          <p className="text-xs sm:text-sm font-medium text-slate-100 truncate mt-0.5">
                            {cardData.cardName || "NOMBRE DEL TITULAR"}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[10px] text-slate-400">Vence</p>
                          <p className="font-mono-num text-xs sm:text-sm font-medium text-slate-100 mt-0.5">
                            {cardData.expiry || "MM/AA"}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Número de tarjeta
                        </label>
                        <div className="relative">
                          <input
                            ref={cardInputRef}
                            value={cardData.cardNumber}
                            onChange={handleCardNumberChange}
                            placeholder="4532 0151 1283 0366"
                            inputMode="numeric"
                            maxLength={23}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 pr-24 font-mono-num text-sm text-[#0C1424] outline-none focus:border-[#27557a] focus:ring-2 focus:ring-[#27557a]/15"
                          />
                          {cardBrand && (
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono-num text-[11px] font-medium text-[#27557a] bg-[#EBF3FA] px-2 py-0.5 rounded">
                              {cardBrand.toUpperCase()}
                            </span>
                          )}
                        </div>
                        {cardErrors.cardNumber && (
                          <p className="text-xs text-[#DC2626] mt-1">
                            {cardErrors.cardNumber}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Nombre del titular
                        </label>
                        <input
                          type="text"
                          value={cardData.cardName}
                          onChange={(e) =>
                            setCardData((prev) => ({
                              ...prev,
                              cardName: e.target.value,
                            }))
                          }
                          placeholder="Como figura en la tarjeta"
                          className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 text-sm text-[#0C1424] outline-none focus:border-[#27557a] focus:ring-2 focus:ring-[#27557a]/15"
                        />
                        {cardErrors.cardName && (
                          <p className="text-xs text-[#DC2626] mt-1">
                            {cardErrors.cardName}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1.5">
                            Expiración (MM/AA)
                          </label>
                          <input
                            ref={expiryInputRef}
                            value={cardData.expiry}
                            onChange={handleExpiryChange}
                            placeholder="MM/AA"
                            inputMode="numeric"
                            maxLength={5}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 font-mono-num text-sm text-[#0C1424] outline-none focus:border-[#27557a] focus:ring-2 focus:ring-[#27557a]/15"
                          />
                          {cardErrors.expiry && (
                            <p className="text-xs text-[#DC2626] mt-1">
                              {cardErrors.expiry}
                            </p>
                          )}
                        </div>

                        <div>
                          <Input
                            type={showCvc ? "text" : "password"}
                            value={cardData.cvc}
                            onChange={(e) =>
                              setCardData((prev) => ({
                                ...prev,
                                cvc: e.target.value.replace(/\D/g, "").slice(0, 4),
                              }))
                            }
                            label="Código CVC"
                            placeholder="123"
                            inputMode="numeric"
                            maxLength={4}
                            rightIcon={
                              <ButtonShowPsd
                                onClick={() => setShowCvc((prev) => !prev)}
                                aria-label={showCvc ? "Ocultar CVC" : "Ver CVC"}
                                className="bg-transparent border-0 cursor-pointer text-slate-500 p-0 flex items-center"
                              >
                                {showCvc ? (
                                  <IconEye size={16} />
                                ) : (
                                  <IconEyeOff size={16} />
                                )}
                              </ButtonShowPsd>
                            }
                          />
                          {cardErrors.cvc && (
                            <p className="text-xs text-[#DC2626] mt-1">
                              {cardErrors.cvc}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {/* Vista Yape */}
                {paymentMethod === "yape" && (
                  <section className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-5">
                    <div>
                      <h2 className="text-base font-semibold text-[#0C1424]">
                        2. Confirmar transferencia Yape
                      </h2>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Transfiere el monto total a la cuenta oficial e ingresa tu celular y código de aprobación.
                      </p>
                    </div>

                    <div className="bg-[#EBF3FA] border border-[#27557a]/20 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <span className="text-xs font-medium text-[#27557a]">
                          Cuenta oficial {COMPANY_YAPE_NAME}
                        </span>
                        <p className="font-mono-num text-xl font-semibold text-[#0C1424] mt-0.5">
                          {COMPANY_YAPE_DISPLAY}
                        </p>
                      </div>
                      <div className="sm:text-right">
                        <span className="text-xs text-slate-600">Monto exacto</span>
                        <p className="font-mono-num text-xl font-semibold text-[#27557a]">
                          S/ {finalTotal.toFixed(2)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Celular Yape origen
                        </label>
                        <input
                          type="tel"
                          value={yapeData.phone}
                          onChange={(e) =>
                            setYapeData((prev) => ({
                              ...prev,
                              phone: e.target.value.replace(/\D/g, "").slice(0, 9),
                            }))
                          }
                          placeholder="9 dígitos"
                          inputMode="numeric"
                          maxLength={9}
                          className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 font-mono-num text-sm text-[#0C1424] outline-none focus:border-[#27557a] focus:ring-2 focus:ring-[#27557a]/15"
                        />
                        {yapeErrors.phone && (
                          <p className="text-xs text-[#DC2626] mt-1">
                            {yapeErrors.phone}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Código de aprobación
                        </label>
                        <input
                          type="text"
                          value={yapeData.approvalCode}
                          onChange={(e) =>
                            setYapeData((prev) => ({
                              ...prev,
                              approvalCode: e.target.value
                                .replace(/\D/g, "")
                                .slice(0, 6),
                            }))
                          }
                          placeholder="6 dígitos"
                          inputMode="numeric"
                          maxLength={6}
                          className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 font-mono-num text-sm tracking-widest text-[#0C1424] outline-none focus:border-[#27557a] focus:ring-2 focus:ring-[#27557a]/15"
                        />
                        {yapeErrors.approvalCode && (
                          <p className="text-xs text-[#DC2626] mt-1">
                            {yapeErrors.approvalCode}
                          </p>
                        )}
                      </div>
                    </div>
                  </section>
                )}

                {processingError && (
                  <div className="bg-[#FEF2F2] border border-red-200 rounded-xl p-4 text-sm text-[#DC2626]">
                    {processingError}
                  </div>
                )}
              </div>

              {/* Columna derecha: 5 cols resumen */}
              <div className="lg:col-span-5 lg:sticky lg:top-20">
                <div className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-5">
                  <h2 className="text-base font-semibold text-[#0C1424] border-b border-slate-100 pb-3">
                    Resumen de compra ({items.length})
                  </h2>

                  <div className="max-h-56 overflow-y-auto space-y-3 pr-1">
                    {items.map((item) => (
                      <div key={item.id} className="flex items-center gap-3">
                        <img
                          src={resolveImg(item.imageUrl)}
                          alt={item.name}
                          className="w-12 h-12 rounded-lg object-cover border border-slate-200/80 bg-[#F3F9FF] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-[#0C1424] truncate">
                            {item.name}
                          </p>
                          <p className="font-mono-num text-[11px] text-slate-500">
                            {item.quantity} × S/ {item.price.toFixed(2)}
                          </p>
                        </div>
                        <span className="font-mono-num text-xs font-semibold text-[#0C1424] shrink-0">
                          S/ {(item.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-slate-200 pt-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Subtotal</span>
                      <span className="font-mono-num font-medium text-[#0C1424]">
                        S/ {totalPrice.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Envío</span>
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
                        Total (inc. IGV)
                      </span>
                      <span className="font-mono-num text-xl font-semibold text-[#27557a]">
                        S/ {finalTotal.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="w-full h-11 rounded-lg bg-[#27557a] hover:bg-[#1e4361] text-white text-sm font-medium transition-colors duration-150 disabled:opacity-50 cursor-pointer active:scale-[0.98]"
                  >
                    {isProcessing
                      ? "Procesando pago..."
                      : `Pagar S/ ${finalTotal.toFixed(2)}`}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </main>

      {showThankYouModal &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5 text-center animate-scaleIn">
              <div className="w-12 h-12 rounded-full bg-[#F0FDF4] border border-green-200 text-[#15803D] flex items-center justify-center mx-auto">
                <IconCheck size={24} />
              </div>

              <div className="space-y-1.5">
                <span className="font-mono-num text-xs font-medium text-[#27557a]">
                  Pedido #{orderId}
                </span>
                <h2 className="text-xl font-semibold text-[#0C1424]">
                  Compra registrada con éxito
                </h2>
                <p className="text-sm text-slate-600">
                  El stock fue actualizado y tu comprobante electrónico en formato PDF ya se generó.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => finishOrderNavigation("/my-orders")}
                  className="flex-1 h-10 rounded-lg bg-[#27557a] hover:bg-[#1e4361] text-white text-sm font-medium cursor-pointer"
                >
                  Ver mis pedidos
                </button>
                <button
                  type="button"
                  onClick={() => finishOrderNavigation("/products")}
                  className="flex-1 h-10 rounded-lg bg-[#E3E8F6] hover:bg-slate-200/80 text-slate-800 text-sm font-medium cursor-pointer"
                >
                  Seguir comprando
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      <Footer />
    </div>
  );
}

export default Payment;
