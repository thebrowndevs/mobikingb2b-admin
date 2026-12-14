'use client'
import React, { useState } from 'react'
import { Page, Text, View, Document, StyleSheet, Font, pdf, Image } from '@react-pdf/renderer'
import MiniLoaderButton from './custom/MiniLoaderButton'
import { Download } from 'lucide-react'
import api from '@/lib/api'
import toast from 'react-hot-toast'

// Register Inter font (keep font files in /public/fonts)
Font.register({
    family: 'Inter',
    fonts: [
        { src: '/fonts/Inter-Regular.ttf', fontWeight: 400 },
        { src: '/fonts/Inter-Medium.ttf', fontWeight: 500 },
        { src: '/fonts/Inter-SemiBold.ttf', fontWeight: 600 },
    ],
})

// Prevent awkward mid-word hyphenation (e.g., "Enterpris-es", "Water-proof")
Font.registerHyphenationCallback((word) => [word])

const styles = StyleSheet.create({
    // Page & Top Title
    page: {
        padding: 12,
        fontSize: 9,
        fontFamily: 'Inter',
        lineHeight: 1.2,
    },
    topTitleRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 6,
        position: 'relative',
    },
    topTitle: {
        fontSize: 12,
        fontWeight: 700,
        textAlign: 'center',
        width: '100%',
    },

    // Header Box (Seller Info + Logo on Left, Invoice No. & Date on Right)
    headerBox: {
        flexDirection: 'row',
        borderWidth: 1,
        padding: 4,
        marginBottom: 6,
    },
    headerLeft: {
        width: '62%',
        paddingRight: 4,
        borderRightWidth: 1,
        borderStyle: 'solid',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'stretch',
    },
    headerCompanyInfo: {
        flex: 1,
        paddingRight: 6,
        justifyContent: 'center',
    },
    headerLogoWrap: {
        width: 86,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerLogo: {
        width: 82,
        height: 82,
        objectFit: 'cover',
        borderRadius: 3,
    },
    headerRight: {
        width: '38%',
        paddingLeft: 5,
        justifyContent: 'space-between',
    },
    sellerName: {
        fontSize: 13,
        fontWeight: 700,
        marginBottom: 3,
    },
    smallText: { fontSize: 9 },
    smallText2: {
        fontSize: 9,
        textTransform: 'uppercase',
    },
    invoiceSmallBox: {
        borderWidth: 1,
        borderStyle: 'solid',
        paddingVertical: 4,
        paddingHorizontal: 6,
        marginBottom: 4,
    },
    invoiceLabel: { fontSize: 8, fontWeight: 600, marginBottom: 1 },

    // Bill To Box (Buyer Details)
    billBox: {
        borderWidth: 1,
        marginBottom: 6,
        padding: 6,
        flexDirection: 'row',
    },
    billLeft: {
        width: '62%',
        paddingRight: 6,
        borderRightWidth: 1,
        borderStyle: 'solid',
    },
    billRight: {
        width: '38%',
        paddingLeft: 6,
    },
    billHeading: { fontWeight: 700, marginBottom: 4 },

    // Items Table
    table: {
        borderWidth: 1,
        borderStyle: 'solid',
        borderRightWidth: 0,
        borderBottomWidth: 0,
        marginBottom: 6,
    },
    tableRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderStyle: 'solid',
    },
    tableCell: {
        padding: 4,
        borderRightWidth: 1,
        borderStyle: 'solid',
        textAlign: 'center',
        fontSize: 9,
    },
    tableHeaderCell: {
        backgroundColor: '#eee',
        fontWeight: 700,
    },

    // Summary & Totals Split (Above Tax Table)
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    lowerSplit: {
        flexDirection: 'row',
        marginTop: 4,
    },
    lowerLeft: {
        width: '62%',
        padding: 6,
        borderWidth: 1,
        borderRightWidth: 0,
        borderStyle: 'solid',
    },
    lowerRight: {
        width: '38%',
        padding: 6,
        borderWidth: 1,
        borderStyle: 'solid',
    },

    // HSN/SAC Tax Breakdown Table (Below Totals)
    taxTable: {
        borderWidth: 1,
        borderStyle: 'solid',
        marginTop: 6,
    },
    taxRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderStyle: 'solid',
    },
    taxCell: {
        padding: 6,
        borderRightWidth: 1,
        borderStyle: 'solid',
        fontSize: 9,
        textAlign: 'center',
    },

    // Bottom Section: Terms / Declaration & Authorised Signatory
    bottomSection: {
        flexDirection: 'row',
        marginTop: 8,
    },
    bottomLeft: {
        width: '74%',
        borderWidth: 1,
        borderStyle: 'solid',
        padding: 6,
    },
    bottomRight: {
        width: '26%',
        borderWidth: 1,
        borderStyle: 'solid',
        padding: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    smallNote: { fontSize: 8, marginBottom: 4 },
    footerText: { fontSize: 8, textAlign: 'center', marginTop: 6 },
})

// Format number to 2 decimal places safely
const fmt = (val) => Number(val || 0).toFixed(2)

/**
 * Pure PDF Invoice Document Renderer.
 * All tax, discount, HSN grouping, and summary totals are pre-calculated by the backend
 * endpoint `GET /api/v1/orders/:id/invoice-data`.
 */
const GSTBillDocument = ({ invoice }) => {
    const {
        invoiceNo,
        invoiceDate,
        seller,
        buyer,
        isIntraState,
        hasItemDiscount,
        hasOrderDiscount,
        hasAnyDiscount,
        items = [],
        taxTable = [],
        summary = {},
    } = invoice

    const showDiscountColumn = Boolean(hasAnyDiscount ?? (hasItemDiscount || hasOrderDiscount))

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                {/* Top title */}
                <View style={styles.topTitleRow}>
                    <Text style={styles.topTitle}>TAX INVOICE</Text>
                </View>

                {/* Header box */}
                <View style={styles.headerBox}>
                    <View style={styles.headerLeft}>
                        <View style={styles.headerCompanyInfo}>
                            <Text style={styles.sellerName}>{seller.name}</Text>
                            <Text style={styles.smallText}>{seller.addressLine1}</Text>
                            <Text style={styles.smallText}>{seller.addressLine2}</Text>
                            <Text style={styles.smallText}>Contact : {seller.contact}</Text>
                            <Text style={styles.smallText}>Email : {seller.email}</Text>
                            <Text style={{ ...styles.smallText, marginTop: 6, fontWeight: 600 }}>GSTIN : {seller.gstin}</Text>
                        </View>
                        <View style={styles.headerLogoWrap}>
                            <Image src={seller.logoPath || '/logo1.png'} style={styles.headerLogo} />
                        </View>
                    </View>

                    <View style={styles.headerRight}>
                        <View style={styles.invoiceSmallBox}>
                            <Text style={styles.invoiceLabel}>Invoice No.</Text>
                            <Text>{invoiceNo}</Text>
                        </View>
                        <View style={{ ...styles.invoiceSmallBox, marginBottom: 0 }}>
                            <Text style={styles.invoiceLabel}>Date</Text>
                            <Text>{invoiceDate}</Text>
                        </View>
                    </View>
                </View>

                {/* Bill To box */}
                <View style={styles.billBox}>
                    <View style={styles.billLeft}>
                        <Text style={styles.billHeading}>Bill To :</Text>
                        <Text style={{ fontWeight: 700 }}>{buyer.name}</Text>
                        <Text style={styles.smallText}>{buyer.address}</Text>
                        <Text style={styles.smallText}>Contact: {buyer.phoneNo}</Text>
                        {buyer.gst ? <Text style={styles.smallText2}>GST: {buyer.gst}</Text> : null}
                    </View>
                    <View style={styles.billRight}></View>
                </View>

                {/* Items Table: Shows DISC column whenever per-item or order-level discount is applied */}
                <View style={styles.table}>
                    {showDiscountColumn ? (
                        <>
                            {/* Items Header (With Discount Column) */}
                            <View style={{ ...styles.tableRow, ...styles.tableHeaderCell }}>
                                <Text style={{ ...styles.tableCell, width: '6%' }}>S.No.</Text>
                                <Text style={{ ...styles.tableCell, width: '36%', textAlign: 'left' }}>PARTICULARS</Text>
                                <Text style={{ ...styles.tableCell, width: '11%' }}>HSN/SAC</Text>
                                <Text style={{ ...styles.tableCell, width: '7%' }}>QTY</Text>
                                <Text style={{ ...styles.tableCell, width: '11%' }}>UNIT PRICE</Text>
                                <Text style={{ ...styles.tableCell, width: '11%' }}>DISC</Text>
                                <Text style={{ ...styles.tableCell, width: '7%' }}>GST</Text>
                                <Text style={{ ...styles.tableCell, width: '11%' }}>AMOUNT</Text>
                            </View>

                            {items.map((item, idx) => {
                                const lineDisc = Number(item.totalDiscountExcl ?? item.itemDiscountExcl ?? 0)
                                return (
                                    <View style={styles.tableRow} key={idx}>
                                        <Text style={{ ...styles.tableCell, width: '6%' }}>{item.sNo}</Text>
                                        <Text style={{ ...styles.tableCell, width: '36%', textAlign: 'left' }}>{item.name}</Text>
                                        <Text style={{ ...styles.tableCell, width: '11%' }}>{item.hsn}</Text>
                                        <Text style={{ ...styles.tableCell, width: '7%' }}>{item.quantity}</Text>
                                        <Text style={{ ...styles.tableCell, width: '11%' }}>{fmt(item.grossUnitExcl)}</Text>
                                        <Text style={{ ...styles.tableCell, width: '11%' }}>
                                            {lineDisc > 0 ? fmt(lineDisc) : '-'}
                                        </Text>
                                        <Text style={{ ...styles.tableCell, width: '7%' }}>{item.gstRate}%</Text>
                                        <Text style={{ ...styles.tableCell, width: '11%' }}>{fmt(item.taxableValue)}</Text>
                                    </View>
                                )
                            })}

                            <View style={{ ...styles.tableRow, borderBottomWidth: 1 }}>
                                <Text style={{ ...styles.tableCell, width: '6%' }}></Text>
                                <Text style={{ ...styles.tableCell, width: '36%', textAlign: 'left', fontWeight: 700 }}>TOTAL</Text>
                                <Text style={{ ...styles.tableCell, width: '11%' }}></Text>
                                <Text style={{ ...styles.tableCell, width: '7%' }}>{summary.totalQty}</Text>
                                <Text style={{ ...styles.tableCell, width: '11%' }}></Text>
                                <Text style={{ ...styles.tableCell, width: '11%', fontWeight: 700 }}>
                                    {Number(summary.totalDiscountExcl || 0) > 0 ? fmt(summary.totalDiscountExcl) : ''}
                                </Text>
                                <Text style={{ ...styles.tableCell, width: '7%' }}></Text>
                                <Text style={{ ...styles.tableCell, width: '11%', fontWeight: 700 }}>{fmt(summary.subTotal)}</Text>
                            </View>
                        </>
                    ) : (
                        <>
                            <View style={{ ...styles.tableRow, ...styles.tableHeaderCell }}>
                                <Text style={{ ...styles.tableCell, width: '6%' }}>S.No.</Text>
                                <Text style={{ ...styles.tableCell, width: '44%', textAlign: 'left' }}>PARTICULARS</Text>
                                <Text style={{ ...styles.tableCell, width: '12%' }}>HSN/SAC</Text>
                                <Text style={{ ...styles.tableCell, width: '8%' }}>QTY</Text>
                                <Text style={{ ...styles.tableCell, width: '11%' }}>UNIT PRICE</Text>
                                <Text style={{ ...styles.tableCell, width: '8%' }}>GST</Text>
                                <Text style={{ ...styles.tableCell, width: '11%' }}>AMOUNT</Text>
                            </View>

                            {items.map((item, idx) => (
                                <View style={styles.tableRow} key={idx}>
                                    <Text style={{ ...styles.tableCell, width: '6%' }}>{item.sNo}</Text>
                                    <Text style={{ ...styles.tableCell, width: '44%', textAlign: 'left' }}>{item.name}</Text>
                                    <Text style={{ ...styles.tableCell, width: '12%' }}>{item.hsn}</Text>
                                    <Text style={{ ...styles.tableCell, width: '8%' }}>{item.quantity}</Text>
                                    <Text style={{ ...styles.tableCell, width: '11%' }}>{fmt(item.netUnitExcl)}</Text>
                                    <Text style={{ ...styles.tableCell, width: '8%' }}>{item.gstRate}%</Text>
                                    <Text style={{ ...styles.tableCell, width: '11%' }}>{fmt(item.taxableValue)}</Text>
                                </View>
                            ))}

                            <View style={{ ...styles.tableRow, borderBottomWidth: 1 }}>
                                <Text style={{ ...styles.tableCell, width: '6%' }}></Text>
                                <Text style={{ ...styles.tableCell, width: '44%', textAlign: 'left', fontWeight: 700 }}>TOTAL</Text>
                                <Text style={{ ...styles.tableCell, width: '12%' }}></Text>
                                <Text style={{ ...styles.tableCell, width: '8%' }}>{summary.totalQty}</Text>
                                <Text style={{ ...styles.tableCell, width: '11%' }}></Text>
                                <Text style={{ ...styles.tableCell, width: '8%' }}></Text>
                                <Text style={{ ...styles.tableCell, width: '11%', fontWeight: 700 }}>{fmt(summary.subTotal)}</Text>
                            </View>
                        </>
                    )}
                </View>

                {/* Summary split above Tax Table */}
                <View style={styles.lowerSplit}>
                    <View style={styles.lowerLeft}>
                        <Text style={{ fontWeight: 700, marginBottom: 4 }}>Delivery Terms :</Text>
                        {Boolean(invoice?.deliveryNote) && (
                            <Text style={styles.smallText}>{invoice.deliveryNote}</Text>
                        )}
                    </View>
                    <View style={styles.lowerRight}>
                        <View style={styles.summaryRow}>
                            <Text>Sub Total</Text>
                            <Text>₹ {fmt(summary.subTotal)}</Text>
                        </View>
                        <View style={styles.summaryRow}>
                            <Text>Tax Amount (+)</Text>
                            <Text>₹ {fmt(summary.totalTaxAmount)}</Text>
                        </View>
                        {Math.abs(Number(summary.roundOff || 0)) >= 0.005 && (
                            <View style={{ ...styles.summaryRow, marginBottom: 0 }}>
                                <Text>{summary.roundOff >= 0 ? 'Round Off (+)' : 'Round Off (-)'}</Text>
                                <Text>₹ {fmt(Math.abs(summary.roundOff))}</Text>
                            </View>
                        )}
                    </View>
                </View>

                {/* Amount in Words & Totals split above Tax Table */}
                <View style={{ ...styles.lowerSplit, marginTop: 0 }}>
                    <View style={{ ...styles.lowerLeft, borderTopWidth: 0 }}>
                        <Text style={{ fontWeight: 700, marginBottom: 4 }}>Amount in Words :</Text>
                        <Text style={styles.smallText}>Amount (in words) : {summary.amountInWords}</Text>
                    </View>
                    <View style={{ ...styles.lowerRight, borderTopWidth: 0 }}>
                        <View style={{ ...styles.summaryRow, fontWeight: 700 }}>
                            <Text>TOTAL AMOUNT</Text>
                            <Text>₹ {fmt(summary.totalAmount)}</Text>
                        </View>
                        <View style={styles.summaryRow}>
                            <Text>Amount Paid</Text>
                            <Text>₹ {fmt(summary.paidAmount)}</Text>
                        </View>
                        {!invoice?.isUpdatedAfterReturn && Number(summary.refundedAmount || 0) > 0 && (
                            <View style={styles.summaryRow}>
                                <Text>Refunded</Text>
                                <Text>₹ {fmt(summary.refundedAmount)}</Text>
                            </View>
                        )}
                        {Boolean(invoice?.isUpdatedAfterReturn) && Number(summary.refundableAmount || 0) > 0 && (
                            <View style={styles.summaryRow}>
                                <Text>Refundable</Text>
                                <Text>₹ {fmt(summary.refundableAmount)}</Text>
                            </View>
                        )}
                        <View style={{ ...styles.summaryRow, marginBottom: 0 }}>
                            <Text>Balance</Text>
                            <Text>₹ {fmt(summary.balanceAmount)}</Text>
                        </View>
                    </View>
                </View>

                {/* HSN/SAC Grouped Tax Breakdown Table (Below Totals) — CGST+SGST for intra-state (07), IGST otherwise */}
                <View style={styles.taxTable}>
                    {isIntraState ? (
                        <>
                            {/* Intra-State Header: CGST + SGST */}
                            <View style={{ ...styles.taxRow, backgroundColor: '#eee' }}>
                                <Text style={{ ...styles.taxCell, width: '16%', fontWeight: 700 }}>HSN/SAC</Text>
                                <Text style={{ ...styles.taxCell, width: '20%', fontWeight: 700 }}>Taxable Amount</Text>
                                <Text style={{ ...styles.taxCell, width: '10%', fontWeight: 700 }}>CGST %</Text>
                                <Text style={{ ...styles.taxCell, width: '14%', fontWeight: 700 }}>CGST Amt</Text>
                                <Text style={{ ...styles.taxCell, width: '10%', fontWeight: 700 }}>SGST %</Text>
                                <Text style={{ ...styles.taxCell, width: '14%', fontWeight: 700 }}>SGST Amt</Text>
                                <Text style={{ ...styles.taxCell, width: '16%', fontWeight: 700, borderRightWidth: 0 }}>Total Tax Amount</Text>
                            </View>
                            {taxTable.map((row, i) => (
                                <View style={styles.taxRow} key={i}>
                                    <Text style={{ ...styles.taxCell, width: '16%' }}>{row.hsn}</Text>
                                    <Text style={{ ...styles.taxCell, width: '20%' }}>₹ {fmt(row.taxableValue)}</Text>
                                    <Text style={{ ...styles.taxCell, width: '10%' }}>{row.cgstRate}%</Text>
                                    <Text style={{ ...styles.taxCell, width: '14%' }}>₹ {fmt(row.cgstAmount)}</Text>
                                    <Text style={{ ...styles.taxCell, width: '10%' }}>{row.sgstRate}%</Text>
                                    <Text style={{ ...styles.taxCell, width: '14%' }}>₹ {fmt(row.sgstAmount)}</Text>
                                    <Text style={{ ...styles.taxCell, width: '16%', borderRightWidth: 0 }}>₹ {fmt(row.totalTaxAmount)}</Text>
                                </View>
                            ))}
                            <View style={{ ...styles.taxRow, borderBottomWidth: 0 }}>
                                <Text style={{ ...styles.taxCell, width: '16%', fontWeight: 700 }}>Total</Text>
                                <Text style={{ ...styles.taxCell, width: '20%', fontWeight: 700 }}>₹ {fmt(summary.subTotal)}</Text>
                                <Text style={{ ...styles.taxCell, width: '10%' }}>-</Text>
                                <Text style={{ ...styles.taxCell, width: '14%', fontWeight: 700 }}>₹ {fmt(summary.totalCgstAmount)}</Text>
                                <Text style={{ ...styles.taxCell, width: '10%' }}>-</Text>
                                <Text style={{ ...styles.taxCell, width: '14%', fontWeight: 700 }}>₹ {fmt(summary.totalSgstAmount)}</Text>
                                <Text style={{ ...styles.taxCell, width: '16%', fontWeight: 700, borderRightWidth: 0 }}>₹ {fmt(summary.totalTaxAmount)}</Text>
                            </View>
                        </>
                    ) : (
                        <>
                            <View style={{ ...styles.taxRow, backgroundColor: '#eee' }}>
                                <Text style={{ ...styles.taxCell, width: '22%', fontWeight: 700 }}>HSN/SAC</Text>
                                <Text style={{ ...styles.taxCell, width: '24%', fontWeight: 700 }}>Taxable Amount</Text>
                                <Text style={{ ...styles.taxCell, width: '14%', fontWeight: 700 }}>IGST %</Text>
                                <Text style={{ ...styles.taxCell, width: '20%', fontWeight: 700 }}>IGST Amount</Text>
                                <Text style={{ ...styles.taxCell, width: '20%', fontWeight: 700, borderRightWidth: 0 }}>Total Tax Amount</Text>
                            </View>
                            {taxTable.map((row, i) => (
                                <View style={styles.taxRow} key={i}>
                                    <Text style={{ ...styles.taxCell, width: '22%' }}>{row.hsn}</Text>
                                    <Text style={{ ...styles.taxCell, width: '24%' }}>₹ {fmt(row.taxableValue)}</Text>
                                    <Text style={{ ...styles.taxCell, width: '14%' }}>{row.igstRate}%</Text>
                                    <Text style={{ ...styles.taxCell, width: '20%' }}>₹ {fmt(row.igstAmount)}</Text>
                                    <Text style={{ ...styles.taxCell, width: '20%', borderRightWidth: 0 }}>₹ {fmt(row.totalTaxAmount)}</Text>
                                </View>
                            ))}
                            <View style={{ ...styles.taxRow, borderBottomWidth: 0 }}>
                                <Text style={{ ...styles.taxCell, width: '22%', fontWeight: 700 }}>Total</Text>
                                <Text style={{ ...styles.taxCell, width: '24%', fontWeight: 700 }}>₹ {fmt(summary.subTotal)}</Text>
                                <Text style={{ ...styles.taxCell, width: '14%' }}>-</Text>
                                <Text style={{ ...styles.taxCell, width: '20%', fontWeight: 700 }}>₹ {fmt(summary.totalIgstAmount)}</Text>
                                <Text style={{ ...styles.taxCell, width: '20%', fontWeight: 700, borderRightWidth: 0 }}>₹ {fmt(summary.totalTaxAmount)}</Text>
                            </View>
                        </>
                    )}
                </View>

                {/* Bottom section */}
                <View style={styles.bottomSection}>
                    <View style={styles.bottomLeft}>
                        <Text style={{ fontWeight: 700, marginBottom: 6 }}>Terms / Declaration</Text>
                        <Text style={styles.smallNote}>1. Goods once sold will not be taken back or exchange</Text>
                        <Text style={styles.smallNote}>2. New Pinnacle Enterprises will not be responsible for any warranty</Text>
                        <Text style={styles.smallNote}>3. All products are checked before dispatch; any physical damage or missing item must be reported at the time of delivery.</Text>
                        <Text style={styles.smallNote}>4. The buyer is responsible for verifying the product quantity, and condition before accepting the goods.</Text>
                        <Text style={styles.smallNote}>5. New Pinnacle Enterprises will not be liable for any loss, damage, or delay caused during transportation by third-party courier or logistics providers.</Text>
                        <Text style={styles.smallNote}>6. Payment must be made as per agreed terms; any delay in payment may attract additional charges or cancellation of future orders.</Text>
                        <Text style={styles.smallNote}>7. All the disputes are subject to delhi jurisdiction only</Text>
                    </View>

                    <View style={styles.bottomRight}>
                        <Text style={{ fontWeight: 700, textAlign: 'center', fontSize: 8.5 }}>For, New Pinnacle Enterprises</Text>
                        <Text style={{ marginTop: 28 }}> </Text>
                        <Text style={{ marginTop: 8, fontSize: 9, textAlign: 'center' }}>Authorised Signatory</Text>
                    </View>
                </View>

                <Text style={styles.footerText}>This is a computer generated invoice and does not require signature</Text>
            </Page>
        </Document>
    )
}

// Download button component — fetches pre-calculated GST invoice JSON from backend and exports PDF
const GSTBillDownloadV2 = ({ billData, paymentData }) => {
    const [loadingVersion, setLoadingVersion] = useState(null)

    const hasReturns = Boolean(
        !paymentData && (
            (billData?.returnOrderRef && billData.returnOrderRef.length > 0) ||
            billData?.items?.some(
                (it) =>
                    Number(it?.returnQuantity || 0) > 0 &&
                    (it?.isReturned || ['Returned', 'Partially Returned'].includes(it?.returnStatus))
            )
        )
    )

    const handleDownload = async (version = 'auto') => {
        setLoadingVersion(version)
        try {
            const orderIdentifier = billData?._id || billData?.orderId
            const query = version === 'original' ? '?version=original' : ''
            const res = await api.get(`/orders/${orderIdentifier}/invoice-data${query}`)
            let invoiceData = res?.data?.data

            if (!invoiceData) {
                throw new Error('Failed to load invoice data')
            }

            // Override invoice number, date, and paid/balance when generating a per-payment receipt
            if (paymentData) {
                const suffix = paymentData._id ? paymentData._id.substring(paymentData._id.length - 4).toUpperCase() : ''
                const paid = Number(paymentData.amount || 0)
                const paymentDate = new Date(paymentData.paidAt || paymentData.createdAt).toLocaleDateString('en-IN', {
                    day: '2-digit', month: '2-digit', year: 'numeric'
                })
                invoiceData = {
                    ...invoiceData,
                    invoiceNo: suffix ? `${invoiceData.invoiceNo}-${suffix}` : invoiceData.invoiceNo,
                    invoiceDate: paymentDate,
                    summary: {
                        ...invoiceData.summary,
                        paidAmount: paid,
                        balanceAmount: Math.max(0, Number(invoiceData.summary.totalAmount || 0) - paid),
                    },
                }
            }

            const blob = await pdf(<GSTBillDocument invoice={invoiceData} />).toBlob()
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            const baseName = invoiceData.invoiceNo || `GST_${billData.orderId}`
            const fileSuffix = invoiceData.isUpdatedAfterReturn
                ? '-Updated'
                : version === 'original' && hasReturns
                    ? '-Original'
                    : ''
            link.download = `${baseName}${fileSuffix}.pdf`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            URL.revokeObjectURL(url)
        } catch (err) {
            console.error('Error generating PDF:', err)
            toast.error(err?.response?.data?.message || 'Failed to generate GST bill')
        } finally {
            setLoadingVersion(null)
        }
    }

    return (
        <div className="inline-flex items-center gap-1.5">
            <MiniLoaderButton
                loading={loadingVersion === 'auto'}
                onClick={() => handleDownload('auto')}
                className="text-white cursor-pointer flex items-center gap-1"
                title={hasReturns ? 'Download Updated Bill (After Return)' : 'Download GST Bill'}
            >
                <Download size={12} />
                {hasReturns && <span className="text-[11px] font-semibold">Updated Bill</span>}
            </MiniLoaderButton>
            {hasReturns && (
                <MiniLoaderButton
                    loading={loadingVersion === 'original'}
                    onClick={() => handleDownload('original')}
                    className="bg-slate-600 hover:bg-slate-700 text-white cursor-pointer flex items-center gap-1"
                    title="Download Original Bill (Before Return)"
                >
                    <Download size={12} />
                    <span className="text-[11px] font-semibold">Original</span>
                </MiniLoaderButton>
            )}
        </div>
    )
}

export { GSTBillDocument }
export default GSTBillDownloadV2
