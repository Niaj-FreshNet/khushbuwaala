"use client";

import { useState, useMemo, useRef, useEffect, Suspense } from "react";
import Image from "next/image";
import { format } from "date-fns";
import StoreContainer from "@/components/Layout/StoreContainer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  AlertCircle,
  ArrowLeft,
  ClipboardCopy,
  Truck,
  CheckCircle2,
  Clock,
  Search,
  Package,
  ChevronRight,
  User,
  Phone,
  Mail,
  MapPin,
  ListOrdered,
  HelpCircle,
  Hash,
} from "lucide-react";
import { useLazyTrackOrdersQuery } from "@/redux/store/api/order/ordersApi";
import type { Order } from "@/types/order.types";
import { useSearchParams } from "next/navigation"
import { useLocaleRouter as useRouter, useLocale, useT } from "@/i18n/client"
import { PreOrderBadge } from "@/components/ReusableUI/PreOrder";
import { fill } from "@/i18n/format"

const STATUS_STEPS = [
  { key: "PENDING", label: "Order Placed", icon: ClipboardCopy },
  { key: "PROCESSING", label: "Processing", icon: Clock },
  { key: "SHIPPED", label: "Shipped", icon: Truck },
  { key: "DELIVERED", label: "Delivered", icon: CheckCircle2 },
];

function TrackOrderContent() {
  const router = useRouter();
  const k = useT().track;
  const locale = useLocale();
  // dates in the page's language, digits stay English
  const fmtDate = (d: string | Date, withTime = false) =>
    locale === "bn"
      ? new Date(d).toLocaleString("bn-BD-u-nu-latn", { day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}) })
      : format(new Date(d), withTime ? "dd MMM yyyy, p" : "dd MMM yyyy");
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("query");

  const [searchQuery, setSearchQuery] = useState(urlQuery || "");
  const [selectedIndex, setSelectedIndex] = useState(0);
  // Phone number used on the order: the shop shows the name and address only when it matches.
  const [verifyPhone, setVerifyPhone] = useState("");
  const [phoneTried, setPhoneTried] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const detailSectionRef = useRef<HTMLDivElement | null>(null);

  const [triggerTrackOrders, { data, isFetching, isUninitialized }] =
    useLazyTrackOrdersQuery();

  // Single Source of Truth: Listen directly to URL query param
  useEffect(() => {
    if (urlQuery && urlQuery.trim()) {
      setSearchQuery(urlQuery.trim());
      setSelectedIndex(0);
      setPhoneTried(false);
      triggerTrackOrders({ query: urlQuery.trim() });
    }
  }, [urlQuery, triggerTrackOrders]);

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/shop");
    }
  };

  const orders: Order[] = data?.data || [];
  const selectedOrder = orders[selectedIndex] || orders[0] || null;

  // Update URL param; the useEffect triggers data fetching
  const onSearch = () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    router.replace(`/track-order?query=${encodeURIComponent(trimmed)}`, { scroll: false });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") onSearch();
  };

  const showDetails = () => {
    const query = (urlQuery || searchQuery).trim();
    const phone = verifyPhone.replace(/\D/g, "");
    if (!query || phone.length < 10) return;
    setPhoneTried(true);
    triggerTrackOrders({ query, phone });
  };

  const selectOrder = (idx: number) => {
    setSelectedIndex(idx);
    setIsPickerOpen(false);

    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setTimeout(() => {
        detailSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  };

  const activeStepIndex = useMemo(() => {
    if (!selectedOrder) return 0;
    const s = String(selectedOrder.status || "").toUpperCase();
    if (s === "DELIVERED" || s === "COMPLETED") return 3;
    if (s === "SHIPPED") return 2;
    if (s === "PROCESSING" || s === "CONFIRMED") return 1;
    return 0;
  }, [selectedOrder]);

  const formatBDT = (amount: number) => `৳${Math.round(amount || 0).toLocaleString("en-BD")}`;

  const renderStatusBadge = (status: string) => {
    const s = String(status || "").toUpperCase();
    if (s === "DELIVERED" || s === "COMPLETED") {
      return <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs px-2 py-0.5">{k.delivered}</Badge>;
    }
    if (s === "PROCESSING" || s === "CONFIRMED") {
      return <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-xs px-2 py-0.5">{k.processing}</Badge>;
    }
    if (s === "SHIPPED") {
      return <Badge className="bg-purple-50 text-purple-700 border-purple-200 text-xs px-2 py-0.5">{k.shipped}</Badge>;
    }
    if (s === "CANCELED") {
      return <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-xs px-2 py-0.5">{k.canceled}</Badge>;
    }
    return <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-xs px-2 py-0.5">{k.pending}</Badge>;
  };

  return (
    <StoreContainer>
      <div className="min-h-screen bg-gray-50/70 pt-10 sm:pt-14 pb-4 sm:pb-6 px-3 sm:px-6 lg:px-8">
        <div className="container mx-auto px-3 sm:px-6 max-w-6xl space-y-3.5">
          {/* Header */}
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleBack}
              aria-label={k.goBack}
              className="h-8 w-8 rounded-full bg-white shadow-2xs hover:bg-gray-100 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 text-gray-700" />
            </Button>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900 leading-tight">
                {k.title}
              </h1>
              <p className="text-xs sm:text-xs text-gray-500">
                {k.subtitle}
              </p>
            </div>
          </div>

          {/* Search Box */}
          <Card className="border-gray-200/80 shadow-2xs bg-white">
            <CardContent className="p-2.5 sm:p-3.5">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder={k.placeholder}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={onKeyDown}
                    className="h-9 sm:h-10 pl-9 text-xs sm:text-sm bg-gray-50/50 border-gray-200 focus-visible:ring-emerald-500"
                  />
                </div>
                <Button
                  onClick={onSearch}
                  className="h-9 sm:h-10 px-5 text-xs sm:text-sm font-semibold bg-emerald-700 hover:bg-emerald-800 text-white shadow-2xs shrink-0"
                  disabled={!searchQuery.trim() || isFetching}
                >
                  {isFetching ? k.searching : k.track}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Search Guide Instructions */}
          {isUninitialized && orders.length === 0 && (
            <div className="rounded-xl border border-gray-200/70 bg-white p-3.5 sm:p-4 space-y-2.5 shadow-2xs">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-800">
                <HelpCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>{k.how}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left">
                <div className="p-2.5 rounded-lg bg-gray-50/80 border border-gray-100 flex items-start gap-2">
                  <div className="p-1 rounded-md bg-emerald-100 text-emerald-700 shrink-0 mt-0.5">
                    <Hash className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-800">{k.byId}</p>
                    <p className="text-[10.5px] text-gray-500 mt-0.5">{k.byIdText}</p>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-gray-50/80 border border-gray-100 flex items-start gap-2">
                  <div className="p-1 rounded-md bg-blue-100 text-blue-600 shrink-0 mt-0.5">
                    <Phone className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-800">{k.byPhone}</p>
                    <p className="text-[10.5px] text-gray-500 mt-0.5">{k.byPhoneText}</p>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-gray-50/80 border border-gray-100 flex items-start gap-2">
                  <div className="p-1 rounded-md bg-purple-100 text-purple-600 shrink-0 mt-0.5">
                    <Mail className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-800">{k.byEmail}</p>
                    <p className="text-[10.5px] text-gray-500 mt-0.5">{k.byEmailText}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Not Found State */}
          {!isFetching && orders.length === 0 && !isUninitialized && (
            <Card className="border-amber-200 bg-amber-50/70 shadow-2xs">
              <CardContent className="p-3.5 sm:p-4 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-amber-900 text-xs sm:text-sm">{k.noneFound}</h3>
                  <p className="text-xs text-amber-700 mt-0.5">
                    {k.noneMatch1} <span className="font-semibold text-amber-900">&ldquo;{searchQuery}&rdquo;</span>.{" "}
                    {k.noneMatch2}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Loading Indicator */}
          {isFetching && (
            <div className="space-y-3 animate-pulse">
              <div className="h-16 bg-gray-200 rounded-xl" />
              <div className="h-44 bg-gray-200 rounded-xl" />
            </div>
          )}

          {/* Results: Stepper & Details */}
          {orders.length > 0 && selectedOrder && (
            <div className="space-y-3">
              {/* Mobile Multi-Order Selector */}
              {orders.length > 1 && (
                <div className="lg:hidden space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                      {fill(k.ordersFound, { n: orders.length })}
                    </span>

                    <Sheet open={isPickerOpen} onOpenChange={setIsPickerOpen}>
                      <SheetTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-6 text-xs text-emerald-700 flex items-center gap-1 px-1">
                          <ListOrdered className="h-3 w-3" /> {fill(k.viewAll, { n: orders.length })}
                        </Button>
                      </SheetTrigger>
                      <SheetContent side="bottom" className="rounded-t-2xl max-h-[75vh] p-3.5">
                        <SheetHeader className="pb-2 text-left">
                          <SheetTitle className="text-sm font-bold">{k.select}</SheetTitle>
                        </SheetHeader>
                        <ScrollArea className="h-[55vh] pr-1">
                          <div className="space-y-1.5 pb-4">
                            {orders.map((ord, idx) => (
                              <div
                                key={ord.id}
                                onClick={() => selectOrder(idx)}
                                className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${idx === selectedIndex ? "border-emerald-500 bg-emerald-50/50" : "border-gray-200 bg-white"
                                  }`}
                              >
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-xs text-gray-900">
                                      #{ord.invoice || ord.id.slice(-6)}
                                    </span>
                                    {renderStatusBadge(ord.status)}
                                  </div>
                                  <p className="text-xs text-gray-500 mt-0.5">
                                    {ord.createdAt ? fmtDate(ord.createdAt) : ""} • {formatBDT(ord.amount)}
                                  </p>
                                </div>
                                <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </SheetContent>
                    </Sheet>
                  </div>

                  {/* Horizontal Scrollable Pills */}
                  <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none snap-x">
                    {orders.map((ord, idx) => {
                      const isSelected = idx === selectedIndex;
                      return (
                        <div
                          key={ord.id}
                          onClick={() => selectOrder(idx)}
                          className={`snap-start shrink-0 px-2.5 py-1.5 rounded-lg border text-left cursor-pointer transition-all ${isSelected
                            ? "bg-white border-emerald-500 ring-1 ring-emerald-100 shadow-2xs"
                            : "bg-white/80 border-gray-200"
                            }`}
                        >
                          <div className="flex items-center gap-1">
                            <span className="font-bold text-xs text-gray-900">
                              #{ord.invoice || ord.id.slice(-6)}
                            </span>
                            {renderStatusBadge(ord.status)}
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">{formatBDT(ord.amount)}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Master-Detail Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
                {/* Desktop Left Sidebar: Order List */}
                {orders.length > 1 && (
                  <div className="hidden lg:block lg:col-span-4 space-y-2">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">
                      {fill(k.ordersFound, { n: orders.length })}
                    </span>

                    <ScrollArea className="h-[520px] rounded-xl border border-gray-200/80 bg-white p-1.5">
                      <div className="space-y-1.5 pr-1.5">
                        {orders.map((ord, idx) => {
                          const isSelected = idx === selectedIndex;
                          return (
                            <div
                              key={ord.id}
                              onClick={() => selectOrder(idx)}
                              className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${isSelected
                                ? "bg-emerald-50/50 border-emerald-500 ring-1 ring-emerald-500/20 shadow-2xs"
                                : "bg-white border-gray-200/70 hover:border-gray-300"
                                }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-gray-900 text-xs">
                                    #{ord.invoice || ord.id.slice(-6)}
                                  </span>
                                  {renderStatusBadge(ord.status)}
                                </div>
                                <p className="text-[10.5px] text-gray-500 mt-0.5">
                                  {ord.createdAt ? fmtDate(ord.createdAt) : ""} •{" "}
                                  <span className="font-semibold text-gray-800">{formatBDT(ord.amount)}</span>
                                </p>
                              </div>
                              <ChevronRight className={`h-3.5 w-3.5 shrink-0 ${isSelected ? "text-emerald-700" : "text-gray-300"}`} />
                            </div>
                          );
                        })}
                      </div>
                    </ScrollArea>
                  </div>
                )}

                {/* Right Side: Selected Order Details */}
                <div
                  ref={detailSectionRef}
                  className={`space-y-3.5 ${orders.length > 1 ? "lg:col-span-8" : "lg:col-span-12"}`}
                >
                  {/* Status Progress Stepper */}
                  <Card className="border-gray-200/80 shadow-2xs overflow-hidden bg-white">
                    <CardHeader className="p-3 border-b bg-gray-50/50">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div>
                          <CardTitle className="text-xs sm:text-sm font-bold text-gray-900">
                            {k.invoice} <span className="text-emerald-700 font-bold">#{selectedOrder.invoice || selectedOrder.id}</span>
                          </CardTitle>
                          <p className="text-xs sm:text-xs text-gray-400 mt-0.5">
                            {fill(k.placedOn, { date: selectedOrder.createdAt ? fmtDate(selectedOrder.createdAt, true) : "—" })}
                          </p>
                        </div>
                        {renderStatusBadge(selectedOrder.status)}
                      </div>
                    </CardHeader>
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center justify-between relative">
                        {STATUS_STEPS.map((step, idx) => {
                          const Icon = step.icon;
                          const isDone = idx <= activeStepIndex;
                          return (
                            <div key={step.key} className="flex-1 flex flex-col items-center z-10">
                              <div
                                className={`h-8 w-8 sm:h-9 sm:w-9 rounded-full flex items-center justify-center border transition-all ${isDone
                                  ? "bg-emerald-500 border-emerald-500 text-white shadow-xs"
                                  : "bg-white border-gray-200 text-gray-300"
                                  }`}
                              >
                                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              </div>
                              <span
                                className={`text-xs sm:text-xs mt-1.5 text-center font-medium ${isDone ? "text-gray-900 font-semibold" : "text-gray-400"
                                  }`}
                              >
                                {k.steps[idx]}
                              </span>

                              {idx < STATUS_STEPS.length - 1 && (
                                <div
                                  className={`absolute top-4 sm:top-4.5 h-0.5 -z-10 transition-colors ${idx < activeStepIndex ? "bg-emerald-500" : "bg-gray-200"
                                    }`}
                                  style={{
                                    left: `${(100 / (STATUS_STEPS.length * 2)) * (idx * 2 + 1)}%`,
                                    width: `${100 / STATUS_STEPS.length}%`,
                                  }}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Items List */}
                  <Card className="border-gray-200/80 shadow-2xs bg-white">
                    <CardHeader className="border-b bg-gray-50/50 p-2.5 sm:p-3">
                      <CardTitle className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                        <Package className="h-3.5 w-3.5 text-emerald-600" />
                        {fill(k.items, { n: selectedOrder.orderItems?.reduce((a, b) => a + (b.quantity || 1), 0) || 0 })}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-2.5 sm:p-3 divide-y divide-gray-100">
                      {(selectedOrder.orderItems || []).map((item) => {
                        const sizePart = item.size || item.variant?.size;
                        const unitPart = item.unit || item.variant?.unit;
                        return (
                          <div key={item.id} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="relative h-10 w-10 sm:h-11 sm:w-11 rounded-lg overflow-hidden bg-gray-100 border shrink-0">
                                <Image
                                  src={item.product?.primaryImage || "/placeholder.png"}
                                  alt={item.product?.name || k.product}
                                  fill
                                  className="object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-xs font-semibold text-gray-900 truncate">
                                  {item.product?.name || k.perfumeItem}
                                </h4>
                                <p className="text-xs text-gray-400 mt-0.5">
                                  {k.size} {sizePart} {String(unitPart || "").toUpperCase()}
                                </p>
                                {item.isPreOrder && <PreOrderBadge />}
                                <span className="text-[10.5px] text-gray-600 font-medium sm:hidden">
                                  {k.qty} {item.quantity} × {formatBDT(item.price)}
                                </span>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <p className="text-xs text-gray-400 hidden sm:block">{k.qty} {item.quantity}</p>
                              <p className="text-xs font-bold text-gray-900">
                                {formatBDT(item.price * item.quantity)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>

                  {/* Summary & Address Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* Financial Summary */}
                    <Card className="border-gray-200/80 shadow-2xs bg-white">
                      <CardHeader className="p-2.5 border-b bg-gray-50/50">
                        <CardTitle className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                          {k.paymentDetails}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-2.5 space-y-1.5 text-xs">
                        <div className="flex justify-between text-gray-600">
                          <span>{k.method}</span>
                          <span className="font-semibold text-gray-900 capitalize">
                            {selectedOrder.method === "cashOnDelivery" ? k.cod : selectedOrder.method}
                          </span>
                        </div>
                        <div className="flex justify-between text-gray-600">
                          <span>{k.status}</span>
                          <span className={`font-semibold ${selectedOrder.isPaid ? "text-emerald-600" : "text-amber-600"}`}>
                            {selectedOrder.isPaid ? k.paid : k.due}
                          </span>
                        </div>
                        <div className="flex justify-between text-gray-600">
                          <span>{k.deliveryFee}</span>
                          <span className="text-gray-900">{formatBDT(selectedOrder.shippingCost || 0)}</span>
                        </div>
                        {(selectedOrder.discountAmount ?? 0) > 0 && (
                          <div className="flex justify-between text-emerald-600 font-medium">
                            <span>{k.discount}</span>
                            <span>-{formatBDT(selectedOrder.discountAmount ?? 0)}</span>
                          </div>
                        )}
                        <Separator />
                        <div className="flex justify-between text-xs font-bold text-gray-900 pt-0.5">
                          <span>{k.total}</span>
                          <span className="text-emerald-700">{formatBDT(selectedOrder.amount)}</span>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Delivery Destination */}
                    <Card className="border-gray-200/80 shadow-2xs bg-white">
                      <CardHeader className="p-2.5 border-b bg-gray-50/50">
                        <CardTitle className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-emerald-600" />
                          {k.destination}
                        </CardTitle>
                      </CardHeader>
                      {selectedOrder.detailsHidden && selectedOrder.needsInvoice ? (
                        <CardContent className="p-3 text-sm leading-snug text-gray-700">
                          {k.privacyInvoice}
                        </CardContent>
                      ) : selectedOrder.detailsHidden ? (
                        <CardContent className="p-3 space-y-2 text-sm text-gray-700">
                          <p className="leading-snug">
                            {k.privacyPhone}
                          </p>
                          <div className="flex gap-2">
                            <input
                              type="tel"
                              inputMode="numeric"
                              autoComplete="tel"
                              value={verifyPhone}
                              onChange={(e) => setVerifyPhone(e.target.value)}
                              onKeyDown={(e) => { if (e.key === "Enter") showDetails(); }}
                              placeholder="01XXXXXXXXX"
                              aria-label={k.phoneLabel}
                              className="h-11 min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 text-base text-gray-900 outline-none focus:border-emerald-600"
                            />
                            <button
                              type="button"
                              onClick={showDetails}
                              disabled={isFetching || verifyPhone.replace(/\D/g, "").length < 10}
                              className="h-11 shrink-0 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white disabled:opacity-50"
                            >
                              {k.showDetails}
                            </button>
                          </div>
                          {phoneTried && !isFetching ? (
                            <p className="text-sm font-medium text-rose-600" role="alert">
                              {k.noMatch}
                            </p>
                          ) : null}
                        </CardContent>
                      ) : (
                      <CardContent className="p-2.5 space-y-1 text-xs text-gray-700">
                        <div className="font-semibold text-gray-900 flex items-center gap-1.5">
                          <User className="h-3 w-3 text-gray-400" />
                          {selectedOrder.shipping?.name || selectedOrder.name || k.customer}
                        </div>
                        <div className="flex items-center gap-1.5 text-gray-600">
                          <Phone className="h-3 w-3 text-gray-400" />
                          {selectedOrder.shipping?.phone || selectedOrder.phone || "—"}
                        </div>
                        <div className="pt-1 text-gray-600 leading-relaxed border-t mt-1">
                          {selectedOrder.shipping?.address || selectedOrder.address || k.addressAtCheckout}
                          {selectedOrder.shipping?.district ? `, ${selectedOrder.shipping.district}` : ""}
                        </div>
                      </CardContent>
                      )}
                    </Card>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </StoreContainer>
  );
}

// Shown while the page loads, and the part search engines read: the page's name and what it is for.
function TrackOrderLoading() {
  const k = useT().track;
  return (
    <StoreContainer>
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-center">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900 leading-tight">{k.title}</h1>
          <p className="text-xs text-gray-500">{k.subtitle}</p>
        </div>
        <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </StoreContainer>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={<TrackOrderLoading />}
    >
      <TrackOrderContent />
    </Suspense>
  );
}