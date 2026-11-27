'use client'
import React, { useState } from 'react'
import {
    Dialog,
    DialogTrigger,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
    Table,
    TableHeader,
    TableRow,
    TableHead,
    TableBody,
    TableCell,
} from '@/components/ui/table'
import { format } from 'date-fns'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'
import { useOrders } from '@/hooks/useOrders'
import CancelDialog from './CancelDialog'
import CancelRejectDialog from './CancelRejectDialog'
import RefundDialog from './RefundDialog'

// Map each order status to a Badge variant
const STATUS_VARIANTS = {
    New: 'default',
    Accepted: 'success',
    Rejected: 'destructive',
    Shipped: 'warning',
    Delivered: 'success',
    Cancelled: 'destructive',
    Returned: 'destructive',
    Replaced: 'outline',
    Hold: 'secondary',
}

const COUPON_TYPE = {
    online: "Prepaid",
    oneTime: "One Time",
    firstTime: "First Time",
    general: "General"
}

export function OrderViewDialog({ order, children, canEditCancel }) {
    const safe = (value) => (value !== null && value !== undefined && value !== '' ? value : '-')
    const safeDate = (dateVal, fmt = 'dd MMM yyyy, hh:mm a') => {
        if (!dateVal) return '-';
        const d = new Date(dateVal);
        return isNaN(d.getTime()) ? '-' : format(d, fmt);
    }
    const [dialogOpen, setDialogOpen] = useState(false)
    const [rejectDialog, setRejectDialog] = useState(false)
    const [rejectCancelDialog, setRejectCancelDialog] = useState(false)
    const [refundDialogOpen, setRefundDialogOpen] = useState(false)
    const { permissions: { canProcessRefund } = {}, onlyAdmin } = useOrders()

    const { data: paymentsRes } = useQuery({
        queryKey: ["order-payments", order?._id],
        queryFn: () => api.get(`/orders/payments/list/${order._id}`).then(res => res.data),
        enabled: Boolean(dialogOpen && order?._id),
    })

    const paidPayments = (paymentsRes?.data || []).filter(p => p.status === "Paid")
    const totalPaidAmount = paidPayments.length > 0
        ? paidPayments.reduce((s, p) => s + Number(p.amount || 0), 0)
        : Number(order?.amountPaid || 0)
    const totalRefundedAmount = paidPayments.length > 0
        ? paidPayments.reduce((s, p) => s + Number(p.refundAmount || 0), 0)
        : Number(order?.refundAmount || 0)
    const remainingRefundableAmount = Math.max(0, parseFloat((totalPaidAmount - totalRefundedAmount).toFixed(2)))
    const hasUnrefundedPayments = paidPayments.length > 0
        ? paidPayments.some(p => (Number(p.amount || 0) - Number(p.refundAmount || 0)) > 0)
        : Boolean((order?.amountPaid > 0 || order?.paymentStatus === "Paid" || order?.razorpayOrderId || order?.phonepeOrderId || order?.hdfcOrderId) && Number(order?.refundAmount || 0) < Number(order?.amountPaid || order?.orderAmount || 0))
    const derivedRefundStatus = totalRefundedAmount > 0
        ? (remainingRefundableAmount <= 0 ? 'Success' : 'Partial')
        : order?.refundStatus

    // console.log(order)

    const lastRequestOf = (order) =>
        Array.isArray(order?.requests) && order?.requests?.length > 0
            ? order?.requests[order?.requests?.length - 1]
            : null

    return (
        <>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                    {children}
                </DialogTrigger>

                <DialogContent className="max-w-3xl overflow-auto max-h-[90vh]">
                    <DialogHeader>
                        <div className="flex justify-between items-center">
                            <DialogTitle>Order #{safe(order?.orderId)}</DialogTitle>
                        </div>
                        <DialogDescription>
                            <Badge variant={STATUS_VARIANTS[order?.status] || 'default'}>
                                {safe(order?.status)}
                            </Badge>
                            {' • '}{safe(order?.type)}{' • '}{safe(order?.method)}{' • '}
                            {order?.isAppOrder ? 'App' : 'Website'}
                        </DialogDescription>
                    </DialogHeader>

                    <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-2 text-sm">
                        <div>
                            <Badge variant={'secondary'} className={'mb-1'}>Customer Details</Badge>
                            <p><strong>Name:</strong> {safe(order?.name)}</p>
                            <p><strong>Email:</strong> {safe(order?.email)}</p>
                            <p><strong>Phone:</strong> {safe(order?.phoneNo)}</p>
                            <p><strong>Address:</strong> {safe(order?.address)}</p>
                            {
                                order?.status == "Accepted" && (
                                    <p><strong>Accepted At:</strong> {safe(order?.acceptedAt ? safeDate(order?.acceptedAt, 'dd MMM yyyy, hh:mm a') : '-')}</p>
                                )
                            }
                            {
                                order?.status == "Shipped" && (
                                    <p><strong>Shipped At:</strong> {safe(order?.shippedAt ? safeDate(order?.shippedAt, 'dd MMM yyyy, hh:mm a') : '-')}</p>
                                )
                            }
                            {
                                order?.status == "Delivered" && (
                                    <p><strong>Delivered At:</strong> {safe(order?.deliveredAt ? safeDate(order?.deliveredAt, 'dd MMM yyyy, hh:mm a') : '-')}</p>
                                )
                            }
                            {
                                order?.status == "Accepted" && order?.acceptedReason && (
                                    <p><strong>Remarks:</strong> {safe(order?.acceptedReason)}</p>
                                )
                            }
                            {
                                order?.status == "Shipped" && order?.shippedReason && (
                                    <p><strong>Remarks:</strong> {safe(order?.shippedReason)}</p>
                                )
                            }
                        </div>
                        <div>
                            <Badge variant={'secondary'} className={'mb-1'}>Shipping</Badge>
                            <p><strong>Created:</strong>{' '}{order?.createdAt ? safeDate(order?.createdAt, 'dd MMM yyyy, hh:mm a') : '-'}</p>
                            <p><strong>Ship Status:</strong> {safe(order?.shippingStatus)}</p>
                            <p><strong>AWB:</strong> {safe(order?.awbCode)}</p>
                            <p><strong>Courier:</strong> {safe(order?.courierName)}</p>
                            <p>
                                <strong>ETA:</strong>{' '}
                                {order?.expectedDeliveryDate ? safeDate(order?.expectedDeliveryDate, 'dd MMM yyyy') : '-'}
                            </p>
                            <p>
                                <strong>Label Generated:</strong>{' '}
                                {order?.labelGeneratedAt ? safeDate(order?.labelGeneratedAt, 'dd MMM yyyy, hh:mm a') : '-'}
                            </p>
                            <p>
                                <strong>Manifest Generated:</strong>{' '}
                                {order?.manifestGeneratedAt ? safeDate(order?.manifestGeneratedAt, 'dd MMM yyyy, hh:mm a') : '-'}
                            </p>
                        </div>
                    </section>

                    {/* Payment & Refund Details */}
                    {(paidPayments.length > 0 || order?.razorpayOrderId || order?.phonepeOrderId || order?.hdfcOrderId || derivedRefundStatus) && (
                        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-2 border-t pt-3 text-sm">
                            <div className="space-y-2">
                                <Badge variant={'secondary'} className={'mb-1'}>Payment Details</Badge>
                                {paidPayments.length > 0 ? (
                                    <div className="space-y-2">
                                        {paidPayments.map((p) => {
                                            const pRef = Number(p.refundAmount || 0)
                                            const pRem = Math.max(0, parseFloat((Number(p.amount || 0) - pRef).toFixed(2)))
                                            const gwLabel = p.method === "Online" ? (p.gateway || "Online").toUpperCase() : (p.method || "Manual")
                                            const txn = p.razorpayPaymentId || p.phonepeOrderId || p.hdfcOrderId || p.paymentId || p.transactionId
                                            return (
                                                <div key={p._id} className="p-2 rounded border border-slate-200 bg-slate-50/70 text-xs space-y-0.5">
                                                    <div className="flex items-center justify-between">
                                                        <span className="font-bold text-slate-800">{gwLabel}</span>
                                                        <span className="font-bold text-emerald-700">₹{Number(p.amount || 0).toFixed(2)}</span>
                                                    </div>
                                                    {txn && <p className="text-[11px] font-mono text-slate-500 truncate" title={txn}>ID: {txn}</p>}
                                                    {pRef > 0 && (
                                                        <p className="text-[11px] font-semibold text-rose-600">
                                                            Refunded: ₹{pRef.toFixed(2)} {pRem > 0 ? `• Remaining: ₹${pRem.toFixed(2)}` : '• Fully Refunded'}
                                                        </p>
                                                    )}
                                                </div>
                                            )
                                        })}
                                    </div>
                                ) : (
                                    <>
                                        {order?.razorpayOrderId && (
                                            <>
                                                <p><strong>Gateway:</strong> <span className="ml-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-[#0052cc] text-white">Razorpay</span></p>
                                                <p><strong>Razorpay Order ID:</strong> {safe(order?.razorpayOrderId)}</p>
                                                <p><strong>Razorpay Payment ID:</strong> {safe(order?.razorpayPaymentId)}</p>
                                            </>
                                        )}
                                        {order?.phonepeOrderId && (
                                            <>
                                                <p><strong>Gateway:</strong> <span className="ml-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-[#5f259f] text-white">PhonePe</span></p>
                                                <p><strong>PhonePe Order ID:</strong> {safe(order?.phonepeOrderId)}</p>
                                                <p><strong>PhonePe Payment ID:</strong> {safe(order?.phonepePaymentId)}</p>
                                                <p><strong>PhonePe UTR:</strong> {safe(order?.phonepeUtr)}</p>
                                                <p><strong>PhonePe Payment Mode:</strong> {safe(order?.phonepePaymentMode)}</p>
                                            </>
                                        )}
                                    </>
                                )}
                            </div>
                            <div>
                                {derivedRefundStatus && (
                                    <>
                                        <Badge variant={'secondary'} className={'mb-1 bg-red-50 text-red-700 border border-red-200'}>Refund Details</Badge>
                                        <p><strong>Refund Status:</strong> <span className={`ml-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${derivedRefundStatus === 'Success' ? 'bg-emerald-600 text-white' : derivedRefundStatus === 'Partial' ? 'bg-amber-500 text-white' : 'bg-rose-600 text-white'}`}>{derivedRefundStatus}</span></p>
                                        {totalRefundedAmount > 0 && <p><strong>Refund Amount:</strong> <span className="text-red-600 font-bold font-mono">₹{totalRefundedAmount.toFixed(2)}</span></p>}
                                        {remainingRefundableAmount > 0 && totalRefundedAmount > 0 && (
                                            <p><strong>Remaining Refundable:</strong> <span className="text-amber-700 font-bold font-mono">₹{remainingRefundableAmount.toFixed(2)}</span></p>
                                        )}
                                        {order?.refundId && <p><strong>Latest Refund ID:</strong> <span className="font-mono text-xs">{safe(order?.refundId)}</span></p>}
                                        {order?.refundedAt && <p><strong>Refunded At:</strong> {safe(safeDate(order?.refundedAt, 'dd MMM yyyy, hh:mm a'))}</p>}
                                        {order?.refundedBy && (
                                            <p><strong>Refunded By:</strong> {safe(order?.refundedBy?.name || order?.refundedBy?.email || order?.refundedBy)}</p>
                                        )}
                                    </>
                                )}
                            </div>
                        </section>
                    )}

                    {/* Items Table */}
                    <Table className="text-sm">
                        <TableHeader>
                            <TableRow className="bg-gray-100">
                                <TableHead>#</TableHead>
                                <TableHead>Product</TableHead>
                                <TableHead>Variant</TableHead>
                                <TableHead>Qty</TableHead>
                                <TableHead>Price</TableHead>
                                <TableHead>Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {(order.items || []).map((it, i) => (
                                <TableRow key={i}>
                                    <TableCell>{i + 1}</TableCell>
                                    <TableCell className={'max-w-80'}>
                                        <div className='text-wrap flex items-center gap-1.5'>
                                            <span>{safe(it?.productId?.fullName || it?.fullName)}</span>
                                            {it?.isScratchy && (
                                                <span className="bg-green-100 text-green-700 text-[10px] font-bold px-1.5 py-0.5 rounded leading-none">
                                                    Scratchy
                                                </span>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className={'max-w-80'}> <div className='text-wrap'>{safe(it?.variantName)}</div></TableCell>
                                    <TableCell>{safe(it?.quantity)}</TableCell>
                                    <TableCell>{it?.price != null ? `₹${it?.price}` : '-'}</TableCell>
                                    <TableCell>{it?.price != null && it?.quantity != null ? `₹${(it?.price * it?.quantity)?.toFixed(2)}` : '-'}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>

                    <section className="mt-4 space-y-1 text-sm">
                        <div className="flex justify-between">
                            <span>Subtotal</span>
                            <span>₹{order?.subtotal != null ? order?.subtotal?.toFixed(2) : '-'}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Delivery Charge</span>
                            <span>₹{order?.deliveryCharge != null ? order?.deliveryCharge?.toFixed(2) : '-'}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Discount</span>
                            <span>₹{order?.discount != null ? order?.discount?.toFixed(2) : '-'}</span>
                        </div>
                        {
                            (order?.coupon?.code || order?.couponCode) && (
                                <div className="flex justify-between text-green-600">
                                    <span>
                                        Coupon Applied (
                                        {order?.coupon?.code || order?.couponCode}
                                        {order?.coupon?.type || order?.couponType
                                            ? ` - ${COUPON_TYPE[order?.coupon?.type] || COUPON_TYPE[order?.couponType]}`
                                            : ""}
                                        )
                                    </span>
                                    <span>-₹{order?.discount != null ? order?.discount?.toFixed(2) : '-'}</span>
                                </div>
                            )
                        }
                        <div className="flex justify-between font-bold border-t pt-1">
                            <span>Total</span>
                            <span>₹{order?.orderAmount != null ? order?.orderAmount?.toFixed(2) : '-'}</span>
                        </div>
                        {order?.refundAmount > 0 && (
                            <div className="flex justify-between font-bold text-red-600">
                                <span>Refunded Amount</span>
                                <span>-₹{order?.refundAmount?.toFixed(2)}</span>
                            </div>
                        )}
                    </section>

                    {/* Hold Order Display Reason */}
                    {
                        order?.status == "Hold" &&
                        <section className="mt-6 text-sm p-4 rounded-md border border-blue-600 bg-blue-100 text-blue-600">
                            <p>
                                <strong>Order on Hold: </strong>
                                <span>{order?.reason}</span>
                            </p>
                        </section>
                    }

                    {/* Requests History */}
                    {order?.requests && order?.requests?.length > 0 && (
                        <section className="mt-6 text-sm">
                            <h4 className="font-medium mb-2">Request History</h4>
                            <ul className="space-y-2">
                                {order?.requests?.map((r, i) => (
                                    <li key={i} className="border rounded p-2">
                                        <p><strong>Type:</strong> {safe(r.type)}</p>
                                        <p><strong>Raised: </strong>
                                            {r.isRaised ? `Yes at ${safeDate(r.raisedAt, 'dd MMM yyyy hh:mm a')}` : 'No'}
                                        </p>
                                        <p><strong>Status:</strong> {safe(r.status)}</p>
                                        <p><strong>Reason:</strong> {safe(r.reason)}</p>
                                        <p><strong>Resolved: </strong>
                                            {r.resolvedAt ? safeDate(r.resolvedAt, 'dd MMM yyyy hh:mm a') : '-'}
                                        </p>
                                    </li>
                                ))}

                            </ul>
                        </section>
                    )}

                    {/* Action buttons */}
                    <DialogFooter className="mt-6 flex gap-1 justify-between items-end">
                        {/* cancel order */}
                        {canEditCancel &&
                            order?.requests && order?.requests?.length > 0
                            && lastRequestOf(order).type === 'Cancel' && lastRequestOf(order).isRaised && lastRequestOf(order).status === 'Pending'
                            && <div className="flex flex-col gap-1">
                                <p className='text-sm text-gray-500'>Cancel Request</p>
                                <div className="flex gap-1">
                                    <Button variant="outline" onClick={() => { setRejectDialog(true) }}>Accept</Button>
                                    <Button variant="outline" onClick={() => { setRejectCancelDialog(true) }}>Reject</Button>
                                </div>
                            </div>
                        }

                        {/* refund order */}
                        {(canProcessRefund || onlyAdmin()) && hasUnrefundedPayments &&
                            (order?.status === "Cancelled" || order?.status === "Rejected" || (order?.requests && order?.requests?.length > 0 && lastRequestOf(order).status === 'Accepted')) && (
                                <div className="flex flex-col gap-1">
                                    <p className='text-sm text-gray-500'>Refund Payment</p>
                                    <div>
                                        <Button
                                            className="bg-indigo-600 hover:bg-indigo-700 text-white"
                                            onClick={() => setRefundDialogOpen(true)}
                                        >
                                            Refund Payment
                                        </Button>
                                    </div>
                                </div>
                            )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <CancelDialog
                open={rejectDialog}
                onOpenChange={setRejectDialog}
                order={order}
            />
            <CancelRejectDialog
                open={rejectCancelDialog}
                onOpenChange={setRejectCancelDialog}
                order={order}
            />

            <RefundDialog
                open={refundDialogOpen}
                onOpenChange={setRefundDialogOpen}
                order={order}
            />

        </>
    )
}
