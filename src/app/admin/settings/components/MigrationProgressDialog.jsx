"use client";

import React, { useEffect, useState, useRef } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, AlertCircle, RefreshCw, Truck, RotateCcw } from "lucide-react";
import toast from "react-hot-toast";
import { useAuthStore } from "@/store/useAuthStore";

const getAdminToken = () => {
    try {
        const storeToken = useAuthStore.getState().accessToken;
        if (storeToken) return storeToken;
        const str = typeof window !== "undefined" ? localStorage.getItem("authState") : null;
        if (str) {
            const parsed = JSON.parse(str);
            if (parsed?.accessToken) return parsed.accessToken;
        }
    } catch {}
    return (typeof window !== "undefined" ? localStorage.getItem("accessToken") : null) || "";
};

const SCOPE_CONFIG = {
    scope_volume: {
        title: "Full Volumetric Recalculation",
        desc: "Volume multiplier modified. Recalculating packaging volume, volumetric weights, and delivery charges.",
        badge: "Volume & Rates"
    },
    scope_weight: {
        title: "Volumetric Weight Recalculation",
        desc: "Weight divisor modified. Recalculating volumetric weights and base delivery charges.",
        badge: "Weight & Rates"
    },
    scope_rate_only: {
        title: "Delivery Rates Recalculation",
        desc: "Shipping rates modified. Recalculating base delivery charges for all products.",
        badge: "Rates Only"
    }
};

export default function MigrationProgressDialog({
    isOpen,
    onClose,
    scope,
    previousSettings,
    onRollback,
    onComplete
}) {
    const [progress, setProgress] = useState(0);
    const [processed, setProcessed] = useState(0);
    const [total, setTotal] = useState(0);
    const [status, setStatus] = useState("connecting"); // connecting, progress, completed, rolled_back, error
    const [errorMessage, setErrorMessage] = useState("");
    const [isRollingBack, setIsRollingBack] = useState(false);
    const eventSourceRef = useRef(null);
    const isFinishedRef = useRef(false);

    const scopeInfo = SCOPE_CONFIG[scope] || SCOPE_CONFIG.scope_rate_only;

    const executeRollback = async () => {
        if (!previousSettings) return;
        setIsRollingBack(true);
        try {
            const token = getAdminToken();
            const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000/api/v1";
            const res = await fetch(`${baseUrl}/policy/delivery-settings/rollback`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                },
                body: JSON.stringify({ previousSettings })
            });

            if (res.ok) {
                setStatus("rolled_back");
                setErrorMessage("Settings were safely rolled back to previous values to prevent data inconsistency.");
                toast.success("Delivery settings rolled back safely.");
                if (onRollback) onRollback(previousSettings);
            } else {
                toast.error("Rollback request failed.");
            }
        } catch (err) {
            console.error("Rollback error:", err);
            toast.error("Failed to execute rollback.");
        } finally {
            setIsRollingBack(false);
        }
    };

    const tryBatchMigration = async () => {
        try {
            setStatus("progress");
            const token = getAdminToken();
            const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000/api/v1";
            const res = await fetch(`${baseUrl}/policy/delivery-settings/migrate-batch`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                },
                body: JSON.stringify({ scope })
            });

            if (res.ok) {
                const json = await res.json();
                const count = json?.data?.processed ?? 0;
                setProcessed(count);
                setTotal(count);
                setProgress(100);
                setStatus("completed");
                isFinishedRef.current = true;
                toast.success("Products delivery charges updated successfully!");
                if (onComplete) onComplete();
                return true;
            } else {
                throw new Error("Batch migration failed");
            }
        } catch (err) {
            console.error("Batch migration error:", err);
            await executeRollback();
            return false;
        }
    };

    useEffect(() => {
        if (!isOpen || !scope) return;

        isFinishedRef.current = false;
        setProgress(0);
        setProcessed(0);
        setTotal(0);
        setStatus("connecting");
        setErrorMessage("");

        const token = getAdminToken();
        const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000/api/v1";
        const url = `${baseUrl}/policy/delivery-settings/migrate-stream?scope=${encodeURIComponent(scope)}${token ? `&token=${encodeURIComponent(token)}` : ""}`;

        let es;
        try {
            es = new EventSource(url);
            eventSourceRef.current = es;

            es.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (data.processed !== undefined) setProcessed(data.processed);
                    if (data.total !== undefined) setTotal(data.total);
                    if (data.percent !== undefined) setProgress(data.percent);

                    if (data.status === "completed") {
                        isFinishedRef.current = true;
                        setStatus("completed");
                        setProgress(100);
                        toast.success("Products delivery charges updated successfully!");
                        try { es.close(); } catch {}
                        if (onComplete) onComplete();
                    } else if (data.status === "progress") {
                        setStatus("progress");
                    }
                } catch (err) {
                    console.error("Error parsing migration SSE event:", err);
                }
            };

            es.onerror = (err) => {
                console.warn("SSE stream closed or interrupted. Switching to batch migration...", err);
                try { es.close(); } catch {}
                if (!isFinishedRef.current) {
                    tryBatchMigration();
                }
            };
        } catch (err) {
            console.warn("Direct batch fallback due to EventSource exception:", err);
            tryBatchMigration();
        }

        return () => {
            isFinishedRef.current = true;
            if (eventSourceRef.current) {
                try { eventSourceRef.current.close(); } catch {}
            }
        };
    }, [isOpen, scope]);

    return (
        <Dialog open={isOpen} onOpenChange={(open) => {
            if (!open && status !== "progress" && !isRollingBack) {
                onClose();
            }
        }}>
            <DialogContent className="max-w-md bg-back2 border border-bdr2 p-6 rounded-xl shadow-xl text-slate-800">
                {/* Header Section */}
                <DialogHeader className="border-b border-bdr2 pb-4 space-y-1 text-left">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 border border-bdr2 flex items-center justify-center text-slate-700">
                                <Truck className="w-4 h-4" />
                            </div>
                            <div>
                                <DialogTitle className="text-base font-bold text-slate-800">
                                    Updating Delivery Charges
                                </DialogTitle>
                                <DialogDescription className="text-xs text-slate-400 mt-0.5">
                                    {scopeInfo.desc}
                                </DialogDescription>
                            </div>
                        </div>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-bdr2 shrink-0">
                            {scopeInfo.badge}
                        </span>
                    </div>
                </DialogHeader>

                {/* Body Content */}
                <div className="py-2 space-y-4">
                    {/* Live Progress Section */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold">
                            <span className="text-slate-600 uppercase tracking-wider text-[11px]">
                                {status === "connecting" && "Synchronizing products with new rates..."}
                                {status === "progress" && `Processing batch updates (${processed} / ${total || 5})`}
                                {status === "completed" && "Migration Complete"}
                                {status === "rolled_back" && "Settings Reverted (Safe State)"}
                                {status === "error" && "Migration Interrupted"}
                            </span>
                            <span className={`font-bold text-sm ${status === "rolled_back" ? "text-amber-600" : "text-slate-800"}`}>
                                {status === "rolled_back" ? "0%" : `${progress}%`}
                            </span>
                        </div>

                        {/* Progress Bar unified with Primary button theme */}
                        <div className="w-full bg-slate-100 border border-bdr2 rounded-full h-2 overflow-hidden">
                            <div
                                className={`h-full transition-all duration-300 rounded-full ${
                                    status === "completed"
                                        ? "bg-primary-btn"
                                        : status === "rolled_back"
                                        ? "bg-amber-500"
                                        : status === "error"
                                        ? "bg-rose-500"
                                        : "bg-primary-btn"
                                }`}
                                style={{ width: `${status === "rolled_back" ? 0 : progress}%` }}
                            />
                        </div>
                    </div>

                    {/* Status Feedback Cards matching Settings Page Cards */}
                    {status === "connecting" && (
                        <div className="flex items-center gap-2.5 p-3.5 bg-back1 rounded-lg border border-bdr2 text-xs text-slate-600">
                            <Loader2 className="w-4 h-4 animate-spin text-slate-700 shrink-0" />
                            <span>Connecting to database update stream...</span>
                        </div>
                    )}

                    {status === "progress" && (
                        <div className="flex items-center justify-between p-3.5 bg-back1 rounded-lg border border-bdr2 text-xs text-slate-600">
                            <div className="flex items-center gap-2.5">
                                <RefreshCw className="w-4 h-4 animate-spin text-slate-700 shrink-0" />
                                <span>Recalculating charges across product catalog...</span>
                            </div>
                            <span className="font-bold text-slate-800">
                                {processed} / {total || 5}
                            </span>
                        </div>
                    )}

                    {status === "completed" && (
                        <div className="p-3.5 bg-back1 border border-bdr2 rounded-lg flex items-start gap-3">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <div className="space-y-0.5">
                                <p className="text-xs font-semibold text-slate-800">
                                    Catalog Synchronized Successfully
                                </p>
                                <p className="text-[11px] text-slate-500 leading-relaxed">
                                    All <strong>{total || processed}</strong> eligible products have been updated with the new delivery rates and volumetric parameters.
                                </p>
                            </div>
                        </div>
                    )}

                    {status === "rolled_back" && (
                        <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-lg space-y-1">
                            <div className="flex items-center gap-2 text-amber-900 text-xs font-bold">
                                <RotateCcw className="w-4 h-4 text-amber-600 shrink-0" />
                                <span>Automatic Rollback Executed</span>
                            </div>
                            <p className="text-[11px] text-amber-800 leading-relaxed">
                                To prevent database inconsistency, company delivery rates were safely restored to:
                                <br />
                                <strong>1st kg: ₹{previousSettings?.firstKgCharge ?? 100}</strong> | <strong>Add. kg: ₹{previousSettings?.additionalKgCharge ?? 70}</strong>.
                            </p>
                        </div>
                    )}

                    {status === "error" && (
                        <div className="p-3.5 bg-rose-50/80 border border-rose-200 rounded-lg space-y-1">
                            <div className="flex items-center gap-2 text-rose-800 text-xs font-bold">
                                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                                <span>Migration Interrupted</span>
                            </div>
                            <p className="text-[11px] text-rose-700 leading-relaxed">
                                {errorMessage || "An error occurred while updating the product catalog."}
                            </p>
                        </div>
                    )}
                </div>

                {/* Footer Controls matching Settings page button style */}
                <DialogFooter className="border-t border-bdr2 pt-4 flex items-center justify-end gap-3 mt-1">
                    {status === "error" && previousSettings && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={executeRollback}
                            disabled={isRollingBack}
                            className="bg-back2 border-amber-300 text-amber-800 hover:bg-amber-50 font-semibold text-xs h-9 px-4 rounded-lg shadow-none flex items-center gap-1.5"
                        >
                            {isRollingBack ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                            Rollback Settings
                        </Button>
                    )}

                    <Button
                        type="button"
                        onClick={onClose}
                        disabled={status === "progress" || isRollingBack}
                        className="bg-primary-btn hover:bg-primary-btn-hover text-primary-btn-text font-semibold text-xs h-9 px-6 rounded-lg shadow-none transition-all duration-200"
                    >
                        Done
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
