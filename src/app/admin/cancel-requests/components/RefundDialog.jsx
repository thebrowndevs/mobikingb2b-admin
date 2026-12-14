'use client'
import React, { useState, useEffect, useMemo } from 'react'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useOrders } from '@/hooks/useOrders'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'
import { toast } from 'react-hot-toast'
import LoaderButton from '@/components/custom/LoaderButton'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, CheckCircle2 } from 'lucide-react'
import {
    Table,
    TableHeader,
    TableRow,
    TableHead,
    TableBody,
    TableCell,
} from '@/components/ui/table'

export default function RefundDialog({ open, onOpenChange, order, maxRefundCap = null }) {
    const { refundOrder } = useOrders()
    const [selectedPaymentId, setSelectedPaymentId] = useState('')
    const [refundAmount, setRefundAmount] = useState('')
    const [refundNotes, setRefundNotes] = useState('')

    const { data: paymentsRes, isLoading: paymentsLoading } = useQuery({
        queryKey: ["order-payments", order?._id],
        queryFn: () => api.get(`/orders/payments/list/${order._id}`).then(res => res.data),
        enabled: Boolean(open && order?._id),
    })

    const paidPayments = useMemo(() => {
        const list = paymentsRes?.data || []
        return list.filter(p => p.status === "Paid")
    }, [paymentsRes])

    const hasPaymentRecords = paidPayments.length > 0

    const selectedPayment = useMemo(() => {
        return paidPayments.find(p => p._id === selectedPaymentId) || null
    }, [paidPayments, selectedPaymentId])

    const getRemainingForPayment = (p) => {
        if (!p) return 0
        return Math.max(0, parseFloat((Number(p.amount || 0) - Number(p.refundAmount || 0)).toFixed(2)))
    }

    const legacyMaxRefundable = useMemo(() => {
        return Math.max(0, parseFloat((Number(order?.amountPaid || order?.orderAmount || 0) - Number(order?.refundAmount || 0)).toFixed(2)))
    }, [order])

    const rawMaxRefundable = hasPaymentRecords
        ? getRemainingForPayment(selectedPayment)
        : legacyMaxRefundable

    const parsedCap = maxRefundCap !== null && maxRefundCap !== undefined ? Math.max(0, Number(maxRefundCap)) : null
    const maxRefundable = parsedCap !== null
        ? parseFloat(Math.min(rawMaxRefundable, parsedCap).toFixed(2))
        : rawMaxRefundable

    useEffect(() => {
        if (!open) return
        setRefundNotes('')
        if (paidPayments.length > 0) {
            const firstRefundable = paidPayments.find(p => getRemainingForPayment(p) > 0) || paidPayments[0]
            setSelectedPaymentId(firstRefundable._id)
            const rem = getRemainingForPayment(firstRefundable)
            const initAmt = parsedCap !== null ? Math.min(rem, parsedCap) : rem
            setRefundAmount(initAmt > 0 ? parseFloat(initAmt.toFixed(2)).toString() : '')
        } else {
            setSelectedPaymentId('')
            const initAmt = parsedCap !== null ? Math.min(legacyMaxRefundable, parsedCap) : legacyMaxRefundable
            setRefundAmount(initAmt > 0 ? parseFloat(initAmt.toFixed(2)).toString() : '')
        }
    }, [open, paidPayments, legacyMaxRefundable, parsedCap])

    const handleSelectPayment = (payment) => {
        setSelectedPaymentId(payment._id)
        const rem = getRemainingForPayment(payment)
        const initAmt = parsedCap !== null ? Math.min(rem, parsedCap) : rem
        setRefundAmount(initAmt > 0 ? parseFloat(initAmt.toFixed(2)).toString() : '')
    }

    const handleRefund = async () => {
        if (hasPaymentRecords && !selectedPayment) {
            toast.error("Please select a paid payment record to refund.")
            return
        }

        const amt = parseFloat(refundAmount)
        if (isNaN(amt) || amt <= 0) {
            toast.error("Please enter a valid positive refund amount.")
            return
        }
        if (amt > maxRefundable) {
            toast.error(`Refund amount cannot exceed remaining refundable amount of ₹${maxRefundable.toFixed(2)}.`)
            return
        }

        try {
            await refundOrder.mutateAsync({
                orderId: order._id,
                ...(selectedPayment ? { paymentId: selectedPayment._id } : {}),
                refundAmount: amt,
                refundNotes: refundNotes.trim()
            })
            onOpenChange(false)
        } catch {
            // Error toast handled by useMutation onError
        }
    }

    const getPaymentGatewayLabel = (p) => {
        if (!p) return "Unknown"
        if (p.method === "Online") {
            if (p.gateway === "razorpay") return "Online (Razorpay)"
            if (p.gateway === "phonepe") return "Online (PhonePe)"
            if (p.gateway === "hdfc") return "Online (HDFC)"
            return "Online"
        }
        return `Manual (${p.method || "Cash"})`
    }

    const getPaymentTxnId = (p) => {
        return p?.razorpayPaymentId || p?.phonepeOrderId || p?.hdfcOrderId || p?.paymentId || p?.transactionId || "—"
    }

    const legacyGateway = order?.razorpayPaymentId || order?.razorpayOrderId
        ? "Razorpay"
        : order?.phonepePaymentId || order?.phonepeOrderId
            ? "PhonePe"
            : order?.hdfcOrderId
                ? "HDFC"
                : "Manual / Unknown"

    const totalPaidDisplay = Number(order?.amountPaid || 0) ||
        paidPayments.reduce((s, p) => s + Number(p.amount || 0), 0)

    const allRefunded = hasPaymentRecords
        ? paidPayments.every(p => getRemainingForPayment(p) <= 0)
        : (order?.refundStatus === "Success" && legacyMaxRefundable <= 0)

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[650px] max-h-[88vh] overflow-y-auto bg-white rounded-xl border border-slate-200 shadow-none p-6">
                <DialogHeader className="border-b border-slate-100 pb-3 mb-2">
                    <DialogTitle className="text-lg font-bold text-slate-800">Refund Order Payment</DialogTitle>
                </DialogHeader>

                <div className="space-y-4 text-sm text-slate-600">
                    {/* Order Summary */}
                    <div className="grid grid-cols-2 gap-4 border-b border-slate-100 pb-3">
                        <div className="space-y-1">
                            <p><strong>Order ID:</strong> <span className="font-mono text-slate-850 font-bold">{order?.orderId || '-'}</span></p>
                            <p><strong>Customer:</strong> <span className="text-slate-850 font-bold">{order?.name || '-'}</span></p>
                            <p><strong>Phone:</strong> <span className="text-slate-850 font-medium">{order?.phoneNo || '-'}</span></p>
                        </div>
                        <div className="space-y-1">
                            <p><strong>Order Total:</strong> <span className="text-slate-850 font-semibold">₹{Number(order?.orderAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></p>
                            <p><strong>Total Paid:</strong> <span className="text-emerald-700 font-bold">₹{totalPaidDisplay.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></p>
                            {Number(order?.refundAmount || 0) > 0 && (
                                <p><strong>Total Refunded:</strong> <span className="text-rose-600 font-bold">₹{Number(order.refundAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></p>
                            )}
                        </div>
                    </div>

                    {/* Payment Records Selector */}
                    <div>
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                            Select Paid Payment Record to Refund
                        </span>

                        {paymentsLoading ? (
                            <div className="flex items-center justify-center py-6 border border-slate-200 rounded-lg text-xs text-slate-500 gap-2">
                                <Loader2 className="w-4 h-4 animate-spin" /> Loading payment records...
                            </div>
                        ) : hasPaymentRecords ? (
                            <div className="border border-slate-200 rounded-lg overflow-hidden">
                                <Table className="text-xs">
                                    <TableHeader className="bg-slate-50 border-b border-slate-200">
                                        <TableRow>
                                            <TableHead className="w-8"></TableHead>
                                            <TableHead className="font-semibold text-slate-600">Method / Gateway</TableHead>
                                            <TableHead className="font-semibold text-slate-600">Txn / Payment ID</TableHead>
                                            <TableHead className="text-right font-semibold text-slate-600">Paid</TableHead>
                                            <TableHead className="text-right font-semibold text-slate-600">Refunded</TableHead>
                                            <TableHead className="text-right font-semibold text-slate-600">Remaining</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody className="divide-y divide-slate-100">
                                        {paidPayments.map((p) => {
                                            const rem = getRemainingForPayment(p)
                                            const isSelected = p._id === selectedPaymentId
                                            const isFullyRefunded = rem <= 0
                                            return (
                                                <TableRow
                                                    key={p._id}
                                                    onClick={() => !isFullyRefunded && handleSelectPayment(p)}
                                                    className={`${isFullyRefunded ? 'opacity-55 bg-slate-50 cursor-not-allowed' : 'cursor-pointer hover:bg-indigo-50/40'} ${isSelected ? 'bg-indigo-50/70' : ''}`}
                                                >
                                                    <TableCell className="text-center">
                                                        {isFullyRefunded ? (
                                                            <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto" />
                                                        ) : (
                                                            <input
                                                                type="radio"
                                                                name="selectedPayment"
                                                                checked={isSelected}
                                                                onChange={() => handleSelectPayment(p)}
                                                                className="accent-indigo-600 cursor-pointer"
                                                            />
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="font-semibold text-slate-800">
                                                        {getPaymentGatewayLabel(p)}
                                                        {p.refundStatus === "Success" && (
                                                            <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold">
                                                                {isFullyRefunded ? "Refunded" : "Partial"}
                                                            </span>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="font-mono text-[11px] text-slate-500 max-w-[130px] truncate" title={getPaymentTxnId(p)}>
                                                        {getPaymentTxnId(p)}
                                                    </TableCell>
                                                    <TableCell className="text-right font-semibold text-slate-700">
                                                        ₹{Number(p.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                    </TableCell>
                                                    <TableCell className="text-right font-semibold text-rose-600">
                                                        ₹{Number(p.refundAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                    </TableCell>
                                                    <TableCell className="text-right font-bold text-slate-900">
                                                        ₹{rem.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        })}
                                    </TableBody>
                                </Table>
                            </div>
                        ) : (
                            <div className="p-3 rounded-lg border border-amber-200 bg-amber-50/60 text-xs text-amber-800">
                                No individual Paid payment records found. Falling back to order-level gateway: <strong>{legacyGateway}</strong>.
                            </div>
                        )}
                    </div>

                    {/* Refund Input Section */}
                    {allRefunded ? (
                        <div className="p-3 bg-emerald-50/50 border border-emerald-200 text-emerald-800 rounded-lg">
                            <p className="font-bold text-xs uppercase tracking-wider">All Paid Amounts Refunded</p>
                            <p className="text-xs mt-1 leading-relaxed">
                                Total amount of <strong>₹{Number(order?.refundAmount || totalPaidDisplay).toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong> has already been refunded for this order.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                            <div className="space-y-1.5">
                                <Label htmlFor="refund-amount" className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                    Refund Amount (₹) — Max ₹{maxRefundable.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </Label>
                                <Input
                                    id="refund-amount"
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    max={maxRefundable}
                                    placeholder="Enter refund amount..."
                                    value={refundAmount}
                                    onChange={(e) => setRefundAmount(e.target.value)}
                                    disabled={refundOrder.isPending || maxRefundable <= 0}
                                    className="bg-white border-slate-200 focus:border-slate-400 rounded-lg"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="refund-notes" className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                    Refund Notes (Optional)
                                </Label>
                                <Input
                                    id="refund-notes"
                                    type="text"
                                    placeholder="e.g. Refunded via bank transfer / partial cancellation..."
                                    value={refundNotes}
                                    onChange={(e) => setRefundNotes(e.target.value)}
                                    disabled={refundOrder.isPending}
                                    className="bg-white border-slate-200 focus:border-slate-400 rounded-lg"
                                />
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="flex justify-end space-x-2 mt-4 border-t border-slate-100 pt-3">
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={refundOrder.isPending}
                        className="text-xs px-4 h-9 border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg"
                    >
                        Close
                    </Button>
                    {!allRefunded && (
                        <LoaderButton
                            onClick={handleRefund}
                            loading={refundOrder.isPending}
                            disabled={refundOrder.isPending || maxRefundable <= 0}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-9 px-5 rounded-lg text-xs border border-transparent"
                        >
                            Process Refund
                        </LoaderButton>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
