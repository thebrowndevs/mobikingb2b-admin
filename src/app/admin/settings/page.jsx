"use client";

import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import LoaderButton from "@/components/custom/LoaderButton";

export default function SettingsPage() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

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
        enableRazorpay: true,
        enablePhonepe: true,
        enableHdfc: false
    });

    useEffect(() => {
        fetchDetails();
    }, []);

    async function fetchDetails() {
        try {
            const token = localStorage.getItem("accessToken");
            const res = await fetch(
                (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000/api/v1") + "/policy/company-details",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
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
                        enableRazorpay: data.data.paymentGatewaySettings?.enableRazorpay !== undefined ? data.data.paymentGatewaySettings.enableRazorpay : true,
                        enablePhonepe: data.data.paymentGatewaySettings?.enablePhonepe !== undefined ? data.data.paymentGatewaySettings.enablePhonepe : true,
                        enableHdfc: data.data.paymentGatewaySettings?.enableHdfc !== undefined ? data.data.paymentGatewaySettings.enableHdfc : false,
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
        setSaving(true);
        try {
            const token = localStorage.getItem("accessToken");
            const payload = {
                ...companyDetails,
                minOrderLimit: Number(companyDetails.minOrderLimit || 0),
                minQuotationLimit: Number(companyDetails.minQuotationLimit || 0),
                paymentGatewaySettings: {
                    enableRazorpay: !!companyDetails.enableRazorpay,
                    enablePhonepe: !!companyDetails.enablePhonepe,
                    enableHdfc: !!companyDetails.enableHdfc
                }
            };
            const res = await fetch(
                (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000/api/v1") + "/policy/company-details",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify(payload)
                }
            );

            if (res.ok) {
                const data = await res.json();
                if (data.success) {
                    toast.success("Settings saved successfully!");
                    if (data.data) {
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
                        });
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
                                <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center font-bold text-[10px] text-blue-700">
                                    HDFC
                                </div>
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
                        <p className="text-xs text-slate-400">Configure minimum checkout thresholds for Order Requests and Buy Now paths</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Minimum Quotation Amount (Order Request)</label>
                            <input
                                type="number"
                                min="0"
                                className="w-full bg-back1 border border-bdr2 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                                value={companyDetails.minQuotationLimit || ""}
                                onChange={(e) => setCompanyDetails(prev => ({ ...prev, minQuotationLimit: e.target.value }))}
                            />
                            <p className="text-[10px] text-slate-400 mt-1">Minimum cart subtotal required to submit an Order Request</p>
                        </div>
                    </div>
                </div>

                {/* Save Button */}
                <div className="flex justify-end pt-2">
                    <LoaderButton
                        type="submit"
                        className="bg-primary-btn text-primary-btn-text font-semibold hover:bg-primary-btn-hover px-6 py-2.5 rounded-lg shadow-none transition-all duration-200"
                        isLoading={saving}
                    >
                        Save Configuration
                    </LoaderButton>
                </div>
            </form>
        </div>
    );
}
