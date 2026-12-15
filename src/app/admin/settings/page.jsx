"use client";

import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import LoaderButton from "@/components/custom/LoaderButton";
import MigrationProgressDialog from "./components/MigrationProgressDialog";
import { useAuthStore } from "@/store/useAuthStore";
import { usePermissions } from "@/hooks/usePermissions";
import { Resources } from "@/lib/permissions";
import NotAuthorizedPage from "@/components/notAuthorized";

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

export default function SettingsPage() {
    const { checkView, checkEdit } = usePermissions();
    const canView = checkView(Resources.SETTINGS);
    const canEdit = checkEdit(Resources.SETTINGS);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [isMigrationOpen, setIsMigrationOpen] = useState(false);
    const [migrationScope, setMigrationScope] = useState(null);
    const [previousSettings, setPreviousSettings] = useState(null);

    const [companyDetails, setCompanyDetails] = useState({
        phoneNo: "",
        whatsappNo: "",
        email: "",
        address: "",
        instaLink: "",
        facebookLink: "",
        twitterLink: "",
        websiteLink: "",
        androidAppLink: "",
        iosAppLink: "",
        logoImage: "",
        minOrderLimit: "",
        minQuotationLimit: "",
        minQuotationQty: "",
        enableRazorpay: true,
        enablePhonepe: true,
        enableHdfc: false,
        firstKgCharge: 100,
        additionalKgCharge: 70,
        volumeMultiplier: 1.2,
        volumetricDivisor: 5000
    });

    useEffect(() => {
        fetchDetails();
    }, []);

    async function fetchDetails() {
        try {
            const token = getAdminToken();
            const res = await fetch(
                (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000/api/v1") + "/policy/company-details",
                {
                    headers: {
                        ...(token ? { Authorization: `Bearer ${token}` } : {})
                    }
                }
            );
            if (res.ok) {
                const data = await res.json();
                if (data?.success && data?.data) {
                    setCompanyDetails({
                        phoneNo: data.data.phoneNo || "",
                        whatsappNo: data.data.whatsappNo || "",
                        email: data.data.email || "",
                        address: data.data.address || "",
                        instaLink: data.data.instaLink || "",
                        facebookLink: data.data.facebookLink || "",
                        twitterLink: data.data.twitterLink || "",
                        websiteLink: data.data.websiteLink || "",
                        androidAppLink: data.data.androidAppLink || "",
                        iosAppLink: data.data.iosAppLink || "",
                        logoImage: data.data.logoImage || "",
                        minOrderLimit: data.data.minOrderLimit !== undefined ? String(data.data.minOrderLimit) : "0",
                        minQuotationLimit: data.data.minQuotationLimit !== undefined ? String(data.data.minQuotationLimit) : "0",
                        minQuotationQty: data.data.minQuotationQty !== undefined ? String(data.data.minQuotationQty) : "0",
                        enableRazorpay: data.data.paymentGatewaySettings?.enableRazorpay !== undefined ? data.data.paymentGatewaySettings.enableRazorpay : true,
                        enablePhonepe: data.data.paymentGatewaySettings?.enablePhonepe !== undefined ? data.data.paymentGatewaySettings.enablePhonepe : true,
                        enableHdfc: data.data.paymentGatewaySettings?.enableHdfc !== undefined ? data.data.paymentGatewaySettings.enableHdfc : false,
                        firstKgCharge: data.data.deliveryChargeSettings?.firstKgCharge !== undefined ? data.data.deliveryChargeSettings.firstKgCharge : 100,
                        additionalKgCharge: data.data.deliveryChargeSettings?.additionalKgCharge !== undefined ? data.data.deliveryChargeSettings.additionalKgCharge : 70,
                        volumeMultiplier: data.data.deliveryChargeSettings?.volumeMultiplier !== undefined ? data.data.deliveryChargeSettings.volumeMultiplier : 1.2,
                        volumetricDivisor: data.data.deliveryChargeSettings?.volumetricDivisor !== undefined ? data.data.deliveryChargeSettings.volumetricDivisor : 5000,
                    });
                }
            }
        } catch (error) {
            console.error("Failed to fetch company details:", error);
        } finally {
            setLoading(false);
        }
    }

    async function handleSave(e) {
        e.preventDefault();
        if (!canEdit) {
            toast.error("You don't have permission to edit settings");
            return;
        }
        setSaving(true);
        try {
            const token = getAdminToken();
            const prevSettings = {
                firstKgCharge: companyDetails.firstKgCharge,
                additionalKgCharge: companyDetails.additionalKgCharge,
                volumeMultiplier: companyDetails.volumeMultiplier,
                volumetricDivisor: companyDetails.volumetricDivisor
            };
            const payload = {
                ...companyDetails,
                minOrderLimit: Number(companyDetails.minOrderLimit || 0),
                minQuotationLimit: Number(companyDetails.minQuotationLimit || 0),
                minQuotationQty: Number(companyDetails.minQuotationQty || 0),
                paymentGatewaySettings: {
                    enableRazorpay: !!companyDetails.enableRazorpay,
                    enablePhonepe: !!companyDetails.enablePhonepe,
                    enableHdfc: !!companyDetails.enableHdfc
                },
                deliveryChargeSettings: {
                    firstKgCharge: Number(companyDetails.firstKgCharge ?? 100),
                    additionalKgCharge: Number(companyDetails.additionalKgCharge ?? 70),
                    volumeMultiplier: Number(companyDetails.volumeMultiplier ?? 1.2),
                    volumetricDivisor: Number(companyDetails.volumetricDivisor ?? 5000)
                }
            };
            const res = await fetch(
                (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000/api/v1") + "/policy/company-details",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        ...(token ? { Authorization: `Bearer ${token}` } : {})
                    },
                    body: JSON.stringify(payload)
                }
            );

            if (res.ok) {
                const data = await res.json();
                if (data.success) {
                    toast.success("Settings saved successfully!");
                    if (data.data) {
                        setCompanyDetails(prev => ({
                            ...prev,
                            phoneNo: data.data.phoneNo || "",
                            whatsappNo: data.data.whatsappNo || "",
                            email: data.data.email || "",
                            address: data.data.address || "",
                            instaLink: data.data.instaLink || "",
                            facebookLink: data.data.facebookLink || "",
                            twitterLink: data.data.twitterLink || "",
                            websiteLink: data.data.websiteLink || "",
                            androidAppLink: data.data.androidAppLink || "",
                            iosAppLink: data.data.iosAppLink || "",
                            logoImage: data.data.logoImage || "",
                            minOrderLimit: data.data.minOrderLimit !== undefined ? String(data.data.minOrderLimit) : "0",
                            minQuotationLimit: data.data.minQuotationLimit !== undefined ? String(data.data.minQuotationLimit) : "0",
                            minQuotationQty: data.data.minQuotationQty !== undefined ? String(data.data.minQuotationQty) : "0",
                            enableRazorpay: data.data.paymentGatewaySettings?.enableRazorpay !== undefined ? data.data.paymentGatewaySettings.enableRazorpay : prev.enableRazorpay,
                            enablePhonepe: data.data.paymentGatewaySettings?.enablePhonepe !== undefined ? data.data.paymentGatewaySettings.enablePhonepe : prev.enablePhonepe,
                            enableHdfc: data.data.paymentGatewaySettings?.enableHdfc !== undefined ? data.data.paymentGatewaySettings.enableHdfc : prev.enableHdfc,
                            firstKgCharge: data.data.deliveryChargeSettings?.firstKgCharge !== undefined ? data.data.deliveryChargeSettings.firstKgCharge : prev.firstKgCharge,
                            additionalKgCharge: data.data.deliveryChargeSettings?.additionalKgCharge !== undefined ? data.data.deliveryChargeSettings.additionalKgCharge : prev.additionalKgCharge,
                            volumeMultiplier: data.data.deliveryChargeSettings?.volumeMultiplier !== undefined ? data.data.deliveryChargeSettings.volumeMultiplier : prev.volumeMultiplier,
                            volumetricDivisor: data.data.deliveryChargeSettings?.volumetricDivisor !== undefined ? data.data.deliveryChargeSettings.volumetricDivisor : prev.volumetricDivisor,
                        }));

                        // Trigger smart migration modal if scope returned
                        if (data.data.migrationScope) {
                            setPreviousSettings(data.data.previousSettings || prevSettings);
                            setMigrationScope(data.data.migrationScope);
                            setIsMigrationOpen(true);
                        }
                    }
                } else {
                    toast.error(data.message || "Failed to save settings");
                }
            } else {
                toast.error("HTTP error saving details");
            }
        } catch (error) {
            console.error("Error saving details:", error);
            toast.error("An error occurred. Please try again.");
        } finally {
            setSaving(false);
        }
    }

    if (!canView) {
        return <NotAuthorizedPage />;
    }

    if (loading) {
        return (
            <div className="flex h-full items-center justify-center p-6 bg-back1">
                <span className="text-slate-500 font-medium animate-pulse">Loading settings details...</span>
            </div>
        );
    }

    return (
        <div className="p-6 max-w-4xl mx-auto space-y-6">
            <div className="flex justify-between items-center mb-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800 tracking-tighter">Settings</h1>
                    <p className="text-sm text-slate-500">Configure company info and application platform links</p>
                </div>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
                {/* Company Contact Details Section */}
                <div className="bg-back2 p-6 rounded-xl  border border-bdr2 space-y-5">
                    <div className="border-b border-bdr2 pb-3">
                        <h2 className="text-lg font-bold text-slate-800">
                            Contact Details
                        </h2>
                        <p className="text-xs text-slate-400">Specify general contact parameters for support channels</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Phone Number</label>
                            <input
                                type="text"
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                                value={companyDetails.phoneNo || ""}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, phoneNo: e.target.value }))}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">WhatsApp Number</label>
                            <input
                                type="text"
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                                value={companyDetails.whatsappNo || ""}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, whatsappNo: e.target.value }))}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Email Address</label>
                            <input
                                type="email"
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                                value={companyDetails.email || ""}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, email: e.target.value }))}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Website URL</label>
                            <input
                                type="text"
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                                value={companyDetails.websiteLink || ""}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, websiteLink: e.target.value }))}
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Office Address</label>
                            <textarea
                                rows={3}
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200 resize-none"
                                value={companyDetails.address || ""}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, address: e.target.value }))}
                            />
                        </div>
                    </div>
                </div>

                {/* Social & App Links */}
                <div className="bg-back2 p-6 rounded-xl  border border-bdr2 space-y-5">
                    <div className="border-b border-bdr2 pb-3">
                        <h2 className="text-lg font-bold text-slate-800">
                            Social Networks & App Links
                        </h2>
                        <p className="text-xs text-slate-400">Configure public listings and official storefront app downloads</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Instagram Link</label>
                            <input
                                type="text"
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                                value={companyDetails.instaLink || ""}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, instaLink: e.target.value }))}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Facebook Link</label>
                            <input
                                type="text"
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                                value={companyDetails.facebookLink || ""}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, facebookLink: e.target.value }))}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Android App Link</label>
                            <input
                                type="text"
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                                value={companyDetails.androidAppLink || ""}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, androidAppLink: e.target.value }))}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">iOS App Link</label>
                            <input
                                type="text"
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                                value={companyDetails.iosAppLink || ""}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, iosAppLink: e.target.value }))}
                            />
                        </div>
                    </div>
                </div>

                {/* Payment Gateways Toggle Section */}
                <div className="bg-back2 p-6 rounded-xl border border-bdr2 space-y-5">
                    <div className="border-b border-bdr2 pb-3">
                        <h2 className="text-lg font-bold text-slate-800">
                            Payment Gateway Status
                        </h2>
                        <p className="text-xs text-slate-400">Enable or disable payment gateways for website and app checkouts</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <label className="flex items-center justify-between p-4 border border-bdr2 rounded-xl bg-back1 cursor-pointer hover:border-slate-300 transition-all">
                            <div className="flex items-center gap-3">
                                <img src="/razorpay-icon.png" alt="Razorpay" className="w-8 h-8 object-contain" />
                                <div>
                                    <p className="font-semibold text-sm text-slate-800">Razorpay</p>
                                    <p className="text-xs text-slate-400">UPI, Cards, NetBanking, Wallets</p>
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                className="h-5 w-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                checked={!!companyDetails.enableRazorpay}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, enableRazorpay: e.target.checked }))}
                            />
                        </label>

                        <label className="flex items-center justify-between p-4 border border-bdr2 rounded-xl bg-back1 cursor-pointer hover:border-slate-300 transition-all">
                            <div className="flex items-center gap-3">
                                <img src="/phonepe-icon.webp" alt="PhonePe" className="w-8 h-8 object-contain" />
                                <div>
                                    <p className="font-semibold text-sm text-slate-800">PhonePe</p>
                                    <p className="text-xs text-slate-400">PhonePe UPI, QR, Cards, NetBanking</p>
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                className="h-5 w-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                checked={!!companyDetails.enablePhonepe}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, enablePhonepe: e.target.checked }))}
                            />
                        </label>

                        <label className="flex items-center justify-between p-4 border border-bdr2 rounded-xl bg-back1 cursor-pointer hover:border-slate-300 transition-all">
                            <div className="flex items-center gap-3">
                                <img src="/hdfc-icon.png" alt="HDFC SmartGateway" className="w-8 h-8 object-contain" />
                                <div>
                                    <p className="font-semibold text-sm text-slate-800">HDFC SmartGateway</p>
                                    <p className="text-xs text-slate-400">Cards, UPI, NetBanking via HDFC</p>
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                className="h-5 w-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                checked={!!companyDetails.enableHdfc}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, enableHdfc: e.target.checked }))}
                            />
                        </label>
                    </div>
                </div>

                {/* Checkout Value Limits Section */}
                <div className="bg-back2 p-6 rounded-xl border border-bdr2 space-y-5">
                    <div className="border-b border-bdr2 pb-3">
                        <h2 className="text-lg font-bold text-slate-800">
                            Checkout Limits Configuration
                        </h2>
                        <p className="text-xs text-slate-400">Configure minimum checkout thresholds for Quotations and Buy Now paths</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Minimum Order Amount (Buy Now)</label>
                            <input
                                type="number"
                                min="0"
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                                value={companyDetails.minOrderLimit || ""}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, minOrderLimit: e.target.value }))}
                            />
                            <p className="text-[10px] text-slate-400 mt-1">Minimum cart subtotal required to use direct Buy Now / checkout</p>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Minimum Quotation Amount</label>
                            <input
                                type="number"
                                min="0"
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                                value={companyDetails.minQuotationLimit || ""}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, minQuotationLimit: e.target.value }))}
                            />
                            <p className="text-[10px] text-slate-400 mt-1">Minimum cart subtotal required to submit a Quotation (OR with units)</p>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Minimum Quotation Units</label>
                            <input
                                type="number"
                                min="0"
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                                value={companyDetails.minQuotationQty || ""}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, minQuotationQty: e.target.value }))}
                            />
                            <p className="text-[10px] text-slate-400 mt-1">Minimum total units across all cart items required to submit a Quotation (OR with amount)</p>
                        </div>
                    </div>
                </div>

                {/* Delivery Charge & Volumetric Settings Section */}
                <div className="bg-back2 p-6 rounded-xl border border-bdr2 space-y-5">
                    <div className="border-b border-bdr2 pb-3 flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-slate-800">
                                Delivery Charge & Volumetric Settings
                            </h2>
                            <p className="text-xs text-slate-400">Configure volumetric multiplier, weight divisor, and base delivery shipping rates</p>
                        </div>
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                            Auto-Migrating
                        </span>
                    </div>

                    {/* Formula Summary Card */}
                    <div className="p-3.5 bg-back1 rounded-lg border border-bdr2 text-xs text-slate-600 space-y-1">
                        <p className="font-semibold text-slate-700">Calculation Formula:</p>
                        <p>• <span className="font-mono text-indigo-600 font-semibold">Volume (cm³)</span> = Length × Breadth × Height × {companyDetails.volumeMultiplier || 1.2}</p>
                        <p>• <span className="font-mono text-indigo-600 font-semibold">Volumetric Weight (kg)</span> = Volume / {companyDetails.volumetricDivisor || 5000}</p>
                        <p>• <span className="font-mono text-indigo-600 font-semibold">Base Charge (₹)</span> = ₹{companyDetails.firstKgCharge || 100} (1st kg) + ceil(Weight - 1) × ₹{companyDetails.additionalKgCharge || 70} (additional kg)</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">First Kg Charge (₹)</label>
                            <input
                                type="number"
                                min="0"
                                step="any"
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                                value={companyDetails.firstKgCharge ?? 100}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, firstKgCharge: e.target.value }))}
                            />
                            <p className="text-[10px] text-slate-400 mt-1">Base shipping charge applied for the first 1 kg</p>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Additional Kg Charge (₹)</label>
                            <input
                                type="number"
                                min="0"
                                step="any"
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                                value={companyDetails.additionalKgCharge ?? 70}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, additionalKgCharge: e.target.value }))}
                            />
                            <p className="text-[10px] text-slate-400 mt-1">Rate charged per each additional kg after 1st kg</p>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Volume Multiplier</label>
                            <input
                                type="number"
                                min="0.1"
                                step="any"
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                                value={companyDetails.volumeMultiplier ?? 1.2}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, volumeMultiplier: e.target.value }))}
                            />
                            <p className="text-[10px] text-slate-400 mt-1">Packaging allowance factor (default 1.2)</p>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Volumetric Divisor</label>
                            <input
                                type="number"
                                min="1"
                                step="any"
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                                value={companyDetails.volumetricDivisor ?? 5000}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, volumetricDivisor: e.target.value }))}
                            />
                            <p className="text-[10px] text-slate-400 mt-1">Standard logistics divisor (default 5000)</p>
                        </div>
                    </div>
                    <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 p-2.5 rounded-lg">
                        ⚡ <strong>Smart Migration:</strong> Modifying these settings will automatically recalculate volumetric weights and base delivery charges across existing products in batches with real-time progress.
                    </p>
                </div>

                {/* Save Button */}
                {canEdit && (
                    <div className="flex justify-end pt-2">
                        <LoaderButton
                            type="submit"
                            className="bg-primary-btn text-primary-btn-text font-semibold hover:bg-primary-btn-hover px-6 py-2.5 rounded-lg shadow-none transition-all duration-200"
                            isLoading={saving}
                        >
                            Save Configuration
                        </LoaderButton>
                    </div>
                )}
            </form>

            {/* Smart Product Migration Dialog */}
            <MigrationProgressDialog
                isOpen={isMigrationOpen}
                onClose={() => setIsMigrationOpen(false)}
                scope={migrationScope}
                previousSettings={previousSettings}
                onRollback={(rolledBack) => {
                    setCompanyDetails(curr => ({
                        ...curr,
                        firstKgCharge: rolledBack.firstKgCharge,
                        additionalKgCharge: rolledBack.additionalKgCharge,
                        volumeMultiplier: rolledBack.volumeMultiplier,
                        volumetricDivisor: rolledBack.volumetricDivisor
                    }));
                }}
                onComplete={() => {
                    // Optional callback when done
                }}
            />
        </div>
    );
}
