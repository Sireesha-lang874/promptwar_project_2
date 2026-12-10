"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Crosshair,
  MapPin,
  Phone,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { useAppPreferences } from "@/components/providers/app-preferences-provider";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { LeafletMap } from "@/components/maps/leaflet-map";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import type { RequestCategory } from "@/types/database";

const CATEGORIES: RequestCategory[] = [
  "food",
  "drinking_water",
  "medical_assistance",
  "medicines",
  "shelter",
  "hygiene_supplies",
  "childcare_essentials",
  "elderly_assistance",
  "other",
];

const VULNERABILITY_OPTIONS = [
  { id: "elderly", label: "Elderly person(s)" },
  { id: "infant", label: "Infant / young child" },
  { id: "pregnant", label: "Pregnant person" },
  { id: "disability", label: "Mobility or sensory disability" },
  { id: "chronic_illness", label: "Chronic medical condition (e.g. insulin, oxygen)" },
  { id: "trapped", label: "Isolated / unable to evacuate safely" },
];

export default function CitizenRequestPage() {
  const { t } = useAppPreferences();

  const [category, setCategory] = useState<RequestCategory>("drinking_water");
  const [lat, setLat] = useState<number>(16.9891);
  const [lng, setLng] = useState<number>(82.2475);
  const [locationConfirmed, setLocationConfirmed] = useState(false);
  const [locationSource, setLocationSource] = useState<"gps" | "map_pin" | "manual">("manual");
  const [addressOrLandmark, setAddressOrLandmark] = useState("");
  const [affectedPeople, setAffectedPeople] = useState(2);
  const [quantityRequested, setQuantityRequested] = useState(2);
  const [unit, setUnit] = useState("kits");
  const [assistanceDetails, setAssistanceDetails] = useState("");
  const [vulnerabilityFlags, setVulnerabilityFlags] = useState<string[]>([]);
  const [accessibilityNeeds, setAccessibilityNeeds] = useState("");
  const [contactMethod, setContactMethod] = useState("phone");
  const [contactValue, setContactValue] = useState("");
  const [safeContactInstructions, setSafeContactInstructions] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedResult, setConfirmedResult] = useState<{
    trackingCode: string;
    priorityLevel: string;
    urgencyScore: number;
    duplicateWarning: string | null;
  } | null>(null);

  function handleUseGps() {
    setErrorMsg(null);
    if (!navigator.geolocation) {
      setGpsStatus("GPS is not supported in this browser. Please click the map or enter your address.");
      return;
    }
    setGpsStatus("Requesting GPS coordinates...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(6)));
        setLng(Number(pos.coords.longitude.toFixed(6)));
        setLocationSource("gps");
        setLocationConfirmed(true);
        setGpsStatus(`GPS captured (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}).`);
      },
      (err) => {
        setGpsStatus(`Could not read GPS (${err.message}). You can click the map pin or enter your address manually.`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function toggleFlag(flagId: string) {
    setVulnerabilityFlags((prev) =>
      prev.includes(flagId) ? prev.filter((f) => f !== flagId) : [...prev, flagId]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      let supportingImageUrl: string | null = null;
      if (imageFile) {
        const supabase = createBrowserSupabaseClient();
        if (supabase) {
          const { data: userData } = await supabase.auth.getUser();
          if (userData?.user) {
            const path = `${userData.user.id}/${Date.now()}-${imageFile.name}`;
            const { data: uploadData } = await supabase.storage
              .from("request-attachments")
              .upload(path, imageFile);
            if (uploadData?.path) {
              supportingImageUrl = uploadData.path;
            }
          }
        }
      }

      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          affectedPeople: Number(affectedPeople),
          vulnerabilityFlags,
          assistanceDetails,
          quantityRequested: Number(quantityRequested),
          unit,
          latitude: locationConfirmed ? lat : null,
          longitude: locationConfirmed ? lng : null,
          addressOrLandmark,
          locationSource,
          contactMethod,
          contactValue,
          safeContactInstructions: safeContactInstructions || null,
          accessibilityNeeds: accessibilityNeeds || null,
          supportingImageUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.confirmed) {
        setErrorMsg(
          data?.error ??
            "The server could not confirm your request. Please check your details or call official emergency services."
        );
        return;
      }

      setConfirmedResult({
        trackingCode: data.trackingCode,
        priorityLevel: data.request.priority_level,
        urgencyScore: data.request.urgency_score,
        duplicateWarning: data.duplicateWarning ?? null,
      });
    } catch {
      setErrorMsg("Network error submitting request. Your request has NOT been registered yet.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-6">
      {/* Official Services Prominent Notice */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-2xl border border-[#FECACA] bg-[#FEE2E2]/60 p-4 text-sm text-[#7F1D1D]"
      >
        <ShieldAlert className="h-5 w-5 shrink-0 text-[#B91C1C] mt-0.5" aria-hidden="true" />
        <div>
          <p className="font-semibold">Official Emergency Services Notice</p>
          <p>{t.officialServicesNotice}</p>
        </div>
      </div>

      {confirmedResult ? (
        <Card className="border-[#BBF7D0] bg-white">
          <CardHeader>
            <div className="flex items-center gap-2 text-[#146C43]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              <CardTitle className="text-2xl text-[#146C43]">
                {t.citizenForm.successTitle}
              </CardTitle>
            </div>
            <CardDescription>
              The server has safely persisted your request and generated a tracking ID.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="rounded-2xl border border-[#DCC8FA] bg-[#EDE1FF]/50 p-5 text-center space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#665B72]">
                {t.citizenForm.trackingCodeLabel}
              </span>
              <p className="text-3xl font-bold font-mono text-[#452568]">
                {confirmedResult.trackingCode}
              </p>
              <div className="pt-2 flex items-center justify-center gap-2">
                <Badge variant={confirmedResult.priorityLevel === "critical" ? "critical" : "default"}>
                  Priority: {confirmedResult.priorityLevel.toUpperCase()} ({confirmedResult.urgencyScore}/100)
                </Badge>
              </div>
            </div>

            {confirmedResult.duplicateWarning && (
              <div className="rounded-xl border border-[#FDE68A] bg-[#FEF3C7] p-3 text-xs text-[#9A3412]">
                <strong>Note:</strong> {confirmedResult.duplicateWarning}. Responders will merge or coordinate if appropriate.
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href={`/track?code=${encodeURIComponent(confirmedResult.trackingCode)}`}>
                  Track Request Timeline
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setConfirmedResult(null);
                  setAssistanceDetails("");
                }}
              >
                Submit Another Request
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl sm:text-3xl">
              {t.citizenForm.heading}
            </CardTitle>
            <CardDescription>{t.citizenForm.subheading}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-8">
              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEE2E2] p-4 text-sm text-[#B91C1C]"
                >
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Step 1: Category & Details */}
              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="category" className="text-sm font-semibold text-[#292235]">
                    {t.citizenForm.categoryLabel}
                  </label>
                  <NativeSelect
                    id="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as RequestCategory)}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {t.categories[cat] ?? cat}
                      </option>
                    ))}
                  </NativeSelect>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="affectedPeople" className="text-sm font-semibold text-[#292235]">
                      People
                    </label>
                    <Input
                      id="affectedPeople"
                      type="number"
                      min={1}
                      max={50000}
                      required
                      value={affectedPeople}
                      onChange={(e) => setAffectedPeople(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="quantityRequested" className="text-sm font-semibold text-[#292235]">
                      Quantity
                    </label>
                    <Input
                      id="quantityRequested"
                      type="number"
                      min={1}
                      required
                      value={quantityRequested}
                      onChange={(e) => setQuantityRequested(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="unit" className="text-sm font-semibold text-[#292235]">
                      Unit
                    </label>
                    <Input
                      id="unit"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      placeholder="kits / bottles"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="assistanceDetails" className="text-sm font-semibold text-[#292235]">
                  {t.citizenForm.detailsLabel}
                </label>
                <Textarea
                  id="assistanceDetails"
                  required
                  minLength={5}
                  value={assistanceDetails}
                  onChange={(e) => setAssistanceDetails(e.target.value)}
                  placeholder="Describe immediate needs, medical items, water/food quantity, or shelter barriers..."
                />
              </div>

              {/* Step 2: Location & Interactive Map Pin */}
              <div className="space-y-4 rounded-2xl border border-[#EADCF5] bg-[#FFF8FC] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-[#292235] flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[#6F45A8]" />
                      {t.citizenForm.locationLabel}
                    </h3>
                    <p className="text-xs text-[#665B72]">
                      Use GPS, click anywhere on the map to adjust your pin, or enter an address manually.
                    </p>
                  </div>
                  <Button type="button" variant="secondary" size="sm" onClick={handleUseGps}>
                    <Crosshair className="h-4 w-4" aria-hidden="true" />
                    {t.citizenForm.useGps}
                  </Button>
                </div>

                {gpsStatus && (
                  <p className="text-xs font-medium text-[#452568]">{gpsStatus}</p>
                )}

                <LeafletMap
                  center={[lat, lng]}
                  zoom={12}
                  interactivePin
                  onPinMove={(newLat, newLng) => {
                    setLat(newLat);
                    setLng(newLng);
                    setLocationSource("map_pin");
                    setLocationConfirmed(true);
                  }}
                  markers={[
                    {
                      id: "citizen-pin",
                      lat,
                      lng,
                      title: "Selected Assistance Location",
                      subtitle: addressOrLandmark || `${lat}, ${lng}`,
                      color: "pink",
                    },
                  ]}
                  heightClassName="h-[260px]"
                  ariaLabel="Click map to place emergency assistance pin"
                />

                <div className="grid gap-4 md:grid-cols-3">
                  <div className="md:col-span-2 space-y-1.5">
                    <label htmlFor="address" className="text-sm font-semibold text-[#292235]">
                      {t.citizenForm.addressLabel}
                    </label>
                    <Input
                      id="address"
                      required
                      value={addressOrLandmark}
                      onChange={(e) => setAddressOrLandmark(e.target.value)}
                      placeholder="House/Ward number, school/temple landmark, village or street"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-[#292235]">
                      Coordinates ({locationConfirmed ? locationSource : "unpinned"})
                    </label>
                    <div className="flex items-center gap-2 text-xs font-mono bg-white border border-[#DCC8FA] rounded-xl px-3 min-h-[44px]">
                      <span>{locationConfirmed ? `${lat}, ${lng}` : "Click map or GPS"}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 3: Vulnerability & Accessibility */}
              <div className="space-y-3">
                <span className="block text-sm font-semibold text-[#292235]">
                  {t.citizenForm.vulnerabilityLabel}
                </span>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {VULNERABILITY_OPTIONS.map((opt) => {
                    const checked = vulnerabilityFlags.includes(opt.id);
                    return (
                      <label
                        key={opt.id}
                        className={`flex items-center gap-2.5 rounded-xl border p-3 text-xs font-medium cursor-pointer transition-colors ${
                          checked
                            ? "border-[#6F45A8] bg-[#EDE1FF]/70 text-[#452568]"
                            : "border-[#EADCF5] bg-white text-[#292235]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleFlag(opt.id)}
                          className="h-4 w-4 accent-[#6F45A8]"
                        />
                        {opt.label}
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Step 4: Contact & Supporting Image */}
              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="contactMethod" className="text-sm font-semibold text-[#292235]">
                    {t.citizenForm.contactMethodLabel}
                  </label>
                  <NativeSelect
                    id="contactMethod"
                    value={contactMethod}
                    onChange={(e) => setContactMethod(e.target.value)}
                  >
                    <option value="phone">Phone Call</option>
                    <option value="sms">SMS / Text Message</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="email">Email</option>
                    <option value="neighbor">Neighbor / Community Relay</option>
                  </NativeSelect>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contactValue" className="text-sm font-semibold text-[#292235]">
                    <Phone className="inline h-3.5 w-3.5 mr-1 text-[#6F45A8]" />
                    {t.citizenForm.contactValueLabel}
                  </label>
                  <Input
                    id="contactValue"
                    required
                    value={contactValue}
                    onChange={(e) => setContactValue(e.target.value)}
                    placeholder="+91 98XXXXXXXX or email"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="accessibilityNeeds" className="text-sm font-semibold text-[#292235]">
                    {t.citizenForm.accessibilityLabel}
                  </label>
                  <Input
                    id="accessibilityNeeds"
                    value={accessibilityNeeds}
                    onChange={(e) => setAccessibilityNeeds(e.target.value)}
                    placeholder="Sign language, wheelchair access, Telugu/Hindi preferred..."
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="safeInstructions" className="text-sm font-semibold text-[#292235]">
                    {t.citizenForm.safeInstructionsLabel}
                  </label>
                  <Input
                    id="safeInstructions"
                    value={safeContactInstructions}
                    onChange={(e) => setSafeContactInstructions(e.target.value)}
                    placeholder="Gate code, safe approach road, low battery hours..."
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="photo" className="text-sm font-semibold text-[#292235] flex items-center gap-1.5">
                  <Upload className="h-4 w-4 text-[#6F45A8]" />
                  Optional Supporting Photo (Requires signed-in session for storage)
                </label>
                <Input
                  id="photo"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#EADCF5]">
                <p className="text-xs text-[#665B72] max-w-md">
                  Your request is confirmed only after our server stores it and
                  issues a unique Tracking ID.
                </p>
                <Button type="submit" size="lg" disabled={submitting}>
                  {submitting ? t.citizenForm.submitting : t.citizenForm.submitButton}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
