"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Box, Scale, Truck, Calculator, Info } from "lucide-react";

export default function DimensionsSection({ form }) {
  const { watch } = form;
  const lengthVal = watch("length");
  const breadthVal = watch("breadth");
  const heightVal = watch("height");

  const [settings, setSettings] = useState({
    firstKgCharge: 100,
    additionalKgCharge: 70,
    volumeMultiplier: 1.2,
    volumetricDivisor: 5000,
  });

  const [simulateQty, setSimulateQty] = useState(1);

  // Fetch company delivery charge settings from public /limits endpoint
  useEffect(() => {
    async function loadSettings() {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000/api/v1";
        const res = await fetch(`${baseUrl}/policy/limits`);
        if (res.ok) {
          const json = await res.json();
          if (json?.data?.deliveryChargeSettings) {
            setSettings({
              firstKgCharge: Number(json.data.deliveryChargeSettings.firstKgCharge ?? 100),
              additionalKgCharge: Number(json.data.deliveryChargeSettings.additionalKgCharge ?? 70),
              volumeMultiplier: Number(json.data.deliveryChargeSettings.volumeMultiplier ?? 1.2),
              volumetricDivisor: Number(json.data.deliveryChargeSettings.volumetricDivisor ?? 5000),
            });
          }
        }
      } catch (err) {
        console.error("Failed to load delivery charge settings:", err);
      }
    }
    loadSettings();
  }, []);

  // Compute live volumetric values
  const calculations = useMemo(() => {
    const l = Math.max(0, parseFloat(lengthVal) || 0);
    const b = Math.max(0, parseFloat(breadthVal) || 0);
    const h = Math.max(0, parseFloat(heightVal) || 0);
    const qty = Math.max(1, parseInt(simulateQty, 10) || 1);

    const unitVolume = l * b * h * settings.volumeMultiplier;
    const unitWeight = settings.volumetricDivisor > 0 ? unitVolume / settings.volumetricDivisor : 0;

    const computeCharge = (weight) => {
      if (weight <= 0) return 0;
      if (weight <= 1) return settings.firstKgCharge;
      const additionalKg = Math.ceil(weight - 1);
      return Math.round(settings.firstKgCharge + additionalKg * settings.additionalKgCharge);
    };

    const unitCharge = computeCharge(unitWeight);
    const totalVolume = unitVolume * qty;
    const totalWeight = unitWeight * qty;
    const totalCharge = computeCharge(totalWeight);

    return {
      l, b, h,
      unitVolume: parseFloat(unitVolume.toFixed(2)),
      unitWeight: parseFloat(unitWeight.toFixed(3)),
      unitCharge,
      totalVolume: parseFloat(totalVolume.toFixed(2)),
      totalWeight: parseFloat(totalWeight.toFixed(3)),
      totalCharge,
      hasDimensions: l > 0 && b > 0 && h > 0,
    };
  }, [lengthVal, breadthVal, heightVal, simulateQty, settings]);

  return (
    <div className="space-y-5">
      {/* Dimension Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Length */}
        <FormField
          control={form.control}
          name="length"
          render={({ field }) => (
            <FormItem className="space-y-1.5">
              <FormLabel className="text-xs font-bold text-slate-550 uppercase tracking-wider flex items-center gap-1.5">
                <Box className="w-3.5 h-3.5 text-indigo-500" /> Length (cm)
              </FormLabel>
              <FormControl>
                <Input
                  type="number"
                  step="any"
                  min="0"
                  placeholder="e.g. 15.0"
                  value={field.value ?? ""}
                  onChange={(e) => field.onChange(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full bg-back1 border-bdr2 text-slate-700 shadow-none text-sm focus:border-indigo-500"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Breadth */}
        <FormField
          control={form.control}
          name="breadth"
          render={({ field }) => (
            <FormItem className="space-y-1.5">
              <FormLabel className="text-xs font-bold text-slate-550 uppercase tracking-wider flex items-center gap-1.5">
                <Box className="w-3.5 h-3.5 text-indigo-500" /> Breadth (cm)
              </FormLabel>
              <FormControl>
                <Input
                  type="number"
                  step="any"
                  min="0"
                  placeholder="e.g. 10.0"
                  value={field.value ?? ""}
                  onChange={(e) => field.onChange(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full bg-back1 border-bdr2 text-slate-700 shadow-none text-sm focus:border-indigo-500"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Height */}
        <FormField
          control={form.control}
          name="height"
          render={({ field }) => (
            <FormItem className="space-y-1.5">
              <FormLabel className="text-xs font-bold text-slate-550 uppercase tracking-wider flex items-center gap-1.5">
                <Box className="w-3.5 h-3.5 text-indigo-500" /> Height (cm)
              </FormLabel>
              <FormControl>
                <Input
                  type="number"
                  step="any"
                  min="0"
                  placeholder="e.g. 5.0"
                  value={field.value ?? ""}
                  onChange={(e) => field.onChange(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full bg-back1 border-bdr2 text-slate-700 shadow-none text-sm focus:border-indigo-500"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {/* Live Calculated Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
        {/* Unit Volume */}
        <div className="bg-back1 border border-bdr2 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Volume</span>
            <Box className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-extrabold text-slate-800">
              {calculations.unitVolume}
            </span>
            <span className="text-xs text-slate-400 font-medium">cm³</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">
            L × B × H × {settings.volumeMultiplier}
          </p>
        </div>

        {/* Unit Volumetric Weight */}
        <div className="bg-back1 border border-bdr2 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Volumetric Weight</span>
            <Scale className="w-4 h-4 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-extrabold text-slate-800">
              {calculations.unitWeight}
            </span>
            <span className="text-xs text-slate-400 font-medium">kg</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">
            Volume / {settings.volumetricDivisor}
          </p>
        </div>

        {/* Unit Base Delivery Charge */}
        <div className="bg-indigo-50/50 border border-indigo-200/60 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-indigo-600 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">Base Delivery Charge</span>
            <Truck className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-extrabold text-indigo-700">
              ₹{calculations.unitCharge}
            </span>
            <span className="text-xs text-indigo-500 font-medium">/ item</span>
          </div>
          <p className="text-[10px] text-indigo-600/70 mt-1">
            ₹{settings.firstKgCharge} (1st kg) + ₹{settings.additionalKgCharge}/add. kg
          </p>
        </div>
      </div>

      {/* Quantity Simulator Drawer/Card */}
      {calculations.hasDimensions && (
        <div className="bg-back1/70 border border-bdr2 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-slate-500" />
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Bulk Quantity Charge Simulator
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Simulate for:</span>
              <input
                type="number"
                min="1"
                value={simulateQty}
                onChange={(e) => setSimulateQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-16 bg-back2 border border-bdr2 rounded-lg px-2 py-1 text-xs font-bold text-center text-slate-800 focus:outline-none focus:border-indigo-500"
              />
              <span className="text-xs text-slate-500 font-medium">units</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-2.5 bg-back2 rounded-lg border border-bdr2">
              <span className="text-[10px] text-slate-400 block font-semibold">Total Volume</span>
              <span className="font-bold text-slate-700">{calculations.totalVolume} cm³</span>
            </div>
            <div className="p-2.5 bg-back2 rounded-lg border border-bdr2">
              <span className="text-[10px] text-slate-400 block font-semibold">Total Volumetric Wt</span>
              <span className="font-bold text-slate-700">{calculations.totalWeight} kg</span>
            </div>
            <div className="p-2.5 bg-indigo-50/70 rounded-lg border border-indigo-200">
              <span className="text-[10px] text-indigo-600 block font-semibold">Total Delivery Charge</span>
              <span className="font-bold text-indigo-700">₹{calculations.totalCharge}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
