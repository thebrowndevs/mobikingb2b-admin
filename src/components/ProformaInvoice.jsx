'use client'
import React, { useState } from 'react'
import { Page, Text, View, Document, StyleSheet, Font, pdf, Image } from '@react-pdf/renderer'
import MiniLoaderButton from './custom/MiniLoaderButton'
import { Button } from '@/components/ui/button'
import { Download, Loader2 } from 'lucide-react'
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

// Prevent mid-word hyphenation breaks in PDF text
Font.registerHyphenationCallback((word) => [word])

const styles = StyleSheet.create({
    // Page Container
    page: {
        padding: 16,
        fontSize: 8.5,
        fontFamily: 'Inter',
        lineHeight: 1.25,
    },

    // Outer Invoice Frame
    outerFrame: {
        borderWidth: 1,
        borderColor: '#000',
        borderStyle: 'solid',
    },

    // Top 3-Column Header (Logo | Seller & Title | Right Spacer)
    topHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
        paddingHorizontal: 10,
        borderBottomWidth: 1,
        borderColor: '#000',
    },
    logoCol: {
        width: 82,
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoImg: {
        width: 72,
        height: 72,
        objectFit: 'cover',
        borderRadius: 3,
    },
    centerHeaderCol: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: 8,
    },
    companyTitle: {
        fontSize: 10.5,
        fontWeight: 700,
        textAlign: 'center',
        marginBottom: 2,
    },
    companySub: {
        fontSize: 8.5,
        fontWeight: 600,
        textAlign: 'center',
        marginBottom: 1,
    },
    brandHeading: {
        fontSize: 11,
        fontWeight: 700,
        textAlign: 'center',
        marginTop: 4,
    },
    docTitle: {
        fontSize: 11,
        fontWeight: 700,
        textAlign: 'center',
        marginTop: 1,
    },

    // Order Meta Row (Order No | Bill No | Date)
    metaRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderColor: '#000',
    },
    metaCell: {
        paddingVertical: 4,
        paddingHorizontal: 6,
        borderRightWidth: 1,
        borderColor: '#000',
        fontSize: 8.5,
        fontWeight: 700,
    },

    // Two-Column Bill To & Shipping Details Grid
    partyHeaderRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderColor: '#000',
        marginTop: 6,
        borderTopWidth: 1,
    },
    partyHeaderCell: {
        width: '50%',
        paddingVertical: 4,
        paddingHorizontal: 6,
        fontWeight: 700,
        fontSize: 9,
    },
    partyRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderColor: '#000',
    },
    partyCellLeft: {
        width: '50%',
        paddingVertical: 3.5,
        paddingHorizontal: 6,
        borderRightWidth: 1,
        borderColor: '#000',
        fontSize: 8.5,
    },
    partyCellRight: {
        width: '50%',
        paddingVertical: 3.5,
        paddingHorizontal: 6,
        fontSize: 8.5,
    },

    // Items Table (Black Header Row)
    itemsHeaderRow: {
        flexDirection: 'row',
        backgroundColor: '#000',
        color: '#fff',
        marginTop: 6,
    },
    itemsHeaderCell: {
        paddingVertical: 5,
        paddingHorizontal: 4,
        fontSize: 8.5,
        fontWeight: 700,
        textAlign: 'center',
        borderRightWidth: 1,
        borderColor: '#333',
    },
    itemRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderColor: '#000',
    },
    itemCell: {
        paddingVertical: 4,
        paddingHorizontal: 5,
        fontSize: 8.5,
        borderRightWidth: 1,
        borderColor: '#000',
    },

    // Box Dimension & Summary Section
    dimSummaryRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderColor: '#000',
    },
    dimSubCell: {
        paddingVertical: 4,
        paddingHorizontal: 5,
        borderRightWidth: 1,
        borderColor: '#000',
        fontSize: 8.5,
        fontWeight: 700,
    },
    grayFill: {
        backgroundColor: '#d1d5db',
    },
    blueFill: {
        backgroundColor: '#bfdbfe',
    },

    // Payment Details Table (Black Header Row)
    paymentSectionTitle: {
        fontSize: 9,
        fontWeight: 700,
        paddingVertical: 5,
        paddingHorizontal: 6,
        marginTop: 6,
    },
    paymentHeaderRow: {
        flexDirection: 'row',
        backgroundColor: '#000',
        color: '#fff',
    },
    paymentHeaderCell: {
        paddingVertical: 5,
        paddingHorizontal: 4,
        fontSize: 8.5,
        fontWeight: 700,
        textAlign: 'center',
        borderRightWidth: 1,
        borderColor: '#333',
    },
    paymentRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderColor: '#000',
    },
    paymentCell: {
        paddingVertical: 4,
        paddingHorizontal: 5,
        fontSize: 8.5,
        borderRightWidth: 1,
        borderColor: '#000',
        textAlign: 'center',
    },

    // Footer Strip
    footerBar: {
        paddingVertical: 5,
        textAlign: 'center',
        fontSize: 9,
        fontWeight: 700,
    },
})

const fmt = (val) => Number(val || 0).toFixed(2)

/**
 * Pure PDF Proforma Invoice (Payment Milestone Receipt) Renderer.
 * Consumes pre-calculated JSON from `GET /api/v1/orders/:id/proforma-data`.
 */
const ProformaInvoiceDocument = ({ data }) => {
    const {
        seller = {},
        meta = {},
        billTo = {},
        shippingDetails = {},
        items = [],
        boxDimensions = {},
        summary = {},
        payments = [],
        footer = "OPEN BOX B2B | India's Trusted B2B Partner",
    } = data

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                <View style={styles.outerFrame}>
                    {/* 1. Top Header: Open Box B2B Logo + Seller Entity + Proforma Title */}
                    <View style={styles.topHeader}>
                        <View style={styles.logoCol}>
                            <Image src={seller.logoPath || '/logo1.png'} style={styles.logoImg} />
                        </View>
                        <View style={styles.centerHeaderCol}>
                            <Text style={styles.companyTitle}>{seller.name}</Text>
                            <Text style={styles.companySub}>GSTIN : {seller.gstin}</Text>
                            <Text style={styles.companySub}>{seller.addressLine1}</Text>
                            <Text style={styles.companySub}>{seller.addressLine2}</Text>
                            <Text style={styles.companySub}>{seller.contact}</Text>
                            <Text style={styles.brandHeading}>{seller.brand || 'OPEN BOX B2B'}</Text>
                            <Text style={styles.docTitle}>{seller.title || 'PROFORMA INVOICE'}</Text>
                        </View>
                        {/* Balanced right spacer matching left logo width */}
                        <View style={styles.logoCol} />
                    </View>

                    {/* 2. Order Meta Strip: Order No | Bill No | Date */}
                    <View style={styles.metaRow}>
                        <Text style={{ ...styles.metaCell, width: '38%' }}>Order No (Shipping) - {meta.orderNoShipping}</Text>
                        <Text style={{ ...styles.metaCell, width: '37%' }}>Bill No - {meta.billNo}</Text>
                        <Text style={{ ...styles.metaCell, width: '25%', borderRightWidth: 0 }}>Date: {meta.date}</Text>
                    </View>

                    {/* 3. Two-Column Bill To & Shipping Details */}
                    <View style={styles.partyHeaderRow}>
                        <Text style={{ ...styles.partyHeaderCell, borderRightWidth: 1, borderColor: '#000' }}>Bill To</Text>
                        <Text style={styles.partyHeaderCell}>Shipping Details</Text>
                    </View>

                    <View style={styles.partyRow}>
                        <Text style={styles.partyCellLeft}>Name: {billTo.name}</Text>
                        <Text style={styles.partyCellRight}>Name: {shippingDetails.name}</Text>
                    </View>
                    <View style={styles.partyRow}>
                        <Text style={styles.partyCellLeft}>Company Name : {billTo.companyName || 'N/A'}</Text>
                        <Text style={styles.partyCellRight}>Address: {shippingDetails.address}</Text>
                    </View>
                    <View style={styles.partyRow}>
                        <Text style={styles.partyCellLeft}>GSTIN: {billTo.gstin}</Text>
                        <Text style={styles.partyCellRight}>City: {shippingDetails.city || 'N/A'}</Text>
                    </View>
                    <View style={styles.partyRow}>
                        <Text style={styles.partyCellLeft}>Address : {billTo.address}</Text>
                        <Text style={styles.partyCellRight}>State - {shippingDetails.state || 'N/A'}</Text>
                    </View>
                    <View style={styles.partyRow}>
                        <Text style={styles.partyCellLeft}>City, State, ZIP Code: {billTo.cityStateZip || 'N/A'}</Text>
                        <Text style={styles.partyCellRight}>Pin: {shippingDetails.pin || 'N/A'}</Text>
                    </View>
                    <View style={styles.partyRow}>
                        <Text style={styles.partyCellLeft}>Pin: {billTo.pin || 'N/A'}</Text>
                        <Text style={styles.partyCellRight}>Ph No - {shippingDetails.phone}</Text>
                    </View>
                    <View style={styles.partyRow}>
                        <Text style={styles.partyCellLeft}>Phone: {billTo.phone}</Text>
                        <Text style={styles.partyCellRight}>Email - {shippingDetails.email}</Text>
                    </View>

                    {/* 4. Items Table (Black Header Row) */}
                    <View style={styles.itemsHeaderRow}>
                        <Text style={{ ...styles.itemsHeaderCell, width: '8%' }}>S. No.</Text>
                        <Text style={{ ...styles.itemsHeaderCell, width: '37%' }}>Description</Text>
                        <Text style={{ ...styles.itemsHeaderCell, width: '17%' }}>Colour</Text>
                        <Text style={{ ...styles.itemsHeaderCell, width: '11%' }}>Quantity</Text>
                        <Text style={{ ...styles.itemsHeaderCell, width: '13%' }}>Price (₹)</Text>
                        <Text style={{ ...styles.itemsHeaderCell, width: '14%', borderRightWidth: 0 }}>Total (₹)</Text>
                    </View>

                    {items.map((item, idx) => (
                        <View style={styles.itemRow} key={idx}>
                            <Text style={{ ...styles.itemCell, width: '8%', textAlign: 'center', fontWeight: 700 }}>{item.sNo}</Text>
                            <Text style={{ ...styles.itemCell, width: '37%', fontWeight: 600 }}>{item.description}</Text>
                            <Text style={{ ...styles.itemCell, width: '17%', textAlign: 'center' }}>{item.colour || '-'}</Text>
                            <Text style={{ ...styles.itemCell, width: '11%', textAlign: 'right' }}>{item.quantity}</Text>
                            <Text style={{ ...styles.itemCell, width: '13%', textAlign: 'right' }}>{fmt(item.price)}</Text>
                            <Text style={{ ...styles.itemCell, width: '14%', textAlign: 'right', borderRightWidth: 0 }}>{fmt(item.total)}</Text>
                        </View>
                    ))}

                    {/* 5. Box Dimensions (B / H / L) & Financial Summary */}
                    <View style={styles.dimSummaryRow}>
                        <Text style={{ ...styles.dimSubCell, width: '8%' }}></Text>
                        <Text style={{ ...styles.dimSubCell, width: '25%' }}>B</Text>
                        <Text style={{ ...styles.dimSubCell, width: '25%' }}>H</Text>
                        <Text style={{ ...styles.dimSubCell, width: '15%' }}>L</Text>
                        <Text style={{ ...styles.dimSubCell, width: '13%' }}>Sub-Total</Text>
                        <Text style={{ ...styles.dimSubCell, width: '14%', textAlign: 'right', borderRightWidth: 0 }}>{fmt(summary.subTotal)}</Text>
                    </View>

                    <View style={styles.dimSummaryRow}>
                        <Text style={{ ...styles.dimSubCell, width: '8%', fontSize: 7.5 }}>Box Dimension in CM</Text>
                        <Text style={{ ...styles.dimSubCell, ...styles.grayFill, width: '25%', textAlign: 'center' }}>{boxDimensions.b || '-'}</Text>
                        <Text style={{ ...styles.dimSubCell, ...styles.grayFill, width: '25%', textAlign: 'center' }}>{boxDimensions.h || '-'}</Text>
                        <Text style={{ ...styles.dimSubCell, ...styles.grayFill, width: '15%', textAlign: 'center' }}>{boxDimensions.l || '-'}</Text>
                        <Text style={{ ...styles.dimSubCell, ...styles.blueFill, width: '13%' }}>Delivery Charge</Text>
                        <Text style={{ ...styles.dimSubCell, ...styles.blueFill, width: '14%', textAlign: 'right', borderRightWidth: 0 }}>{fmt(summary.deliveryCharge)}</Text>
                    </View>

                    <View style={styles.dimSummaryRow}>
                        <Text style={{ ...styles.dimSubCell, width: '73%', borderRightWidth: 1 }}></Text>
                        <Text style={{ ...styles.dimSubCell, width: '13%' }}>Grand Total</Text>
                        <Text style={{ ...styles.dimSubCell, width: '14%', textAlign: 'right', borderRightWidth: 0 }}>{fmt(summary.grandTotal)}</Text>
                    </View>

                    <View style={styles.dimSummaryRow}>
                        <Text style={{ ...styles.dimSubCell, width: '73%', borderRightWidth: 1 }}></Text>
                        <Text style={{ ...styles.dimSubCell, ...styles.blueFill, width: '13%' }}>Discount</Text>
                        <Text style={{ ...styles.dimSubCell, ...styles.blueFill, width: '14%', textAlign: 'right', borderRightWidth: 0 }}>{fmt(summary.discount)}</Text>
                    </View>

                    <View style={styles.dimSummaryRow}>
                        <Text style={{ ...styles.dimSubCell, width: '73%', borderRightWidth: 1 }}></Text>
                        <Text style={{ ...styles.dimSubCell, width: '13%' }}>Net Total</Text>
                        <Text style={{ ...styles.dimSubCell, width: '14%', textAlign: 'right', borderRightWidth: 0 }}>{fmt(summary.netTotal)}</Text>
                    </View>

                    {/* 6. Payment Details (Milestone Receipt History) */}
                    <Text style={styles.paymentSectionTitle}>Payment Details</Text>
                    <View style={styles.paymentHeaderRow}>
                        <Text style={{ ...styles.paymentHeaderCell, width: '10%' }}>S. No.</Text>
                        <Text style={{ ...styles.paymentHeaderCell, width: '40%' }}>Date</Text>
                        <Text style={{ ...styles.paymentHeaderCell, width: '25%' }}>Mode of Payment</Text>
                        <Text style={{ ...styles.paymentHeaderCell, width: '25%', borderRightWidth: 0 }}>Amount Received (₹)</Text>
                    </View>

                    {payments.length > 0 ? (
                        payments.map((p, idx) => (
                            <View style={styles.paymentRow} key={idx}>
                                <Text style={{ ...styles.paymentCell, width: '10%' }}>{p.sNo}</Text>
                                <Text style={{ ...styles.paymentCell, width: '40%' }}>{p.date}</Text>
                                <Text style={{ ...styles.paymentCell, width: '25%' }}>{p.mode}</Text>
                                <Text style={{ ...styles.paymentCell, width: '25%', textAlign: 'right', borderRightWidth: 0 }}>{fmt(p.amount)}</Text>
                            </View>
                        ))
                    ) : (
                        <View style={styles.paymentRow}>
                            <Text style={{ ...styles.paymentCell, width: '100%', borderRightWidth: 0 }}>No paid payments recorded yet</Text>
                        </View>
                    )}

                    {/* Payment Summary Row (Total Paid & Remaining Balance) */}
                    <View style={styles.paymentRow}>
                        <Text style={{ ...styles.paymentCell, width: '50%', textAlign: 'left', fontWeight: 700 }}>
                            Balance Remaining: ₹ {fmt(summary.remainingBalance)}
                        </Text>
                        <Text style={{ ...styles.paymentCell, width: '25%', fontWeight: 700 }}>Total Paid</Text>
                        <Text style={{ ...styles.paymentCell, width: '25%', textAlign: 'right', fontWeight: 700, borderRightWidth: 0 }}>
                            ₹ {fmt(summary.totalPaid)}
                        </Text>
                    </View>

                    {/* 7. Footer Strip */}
                    <Text style={styles.footerBar}>{footer}</Text>
                </View>
            </Page>
        </Document>
    )
}

// Download button component — fetches pre-calculated Proforma Invoice JSON from backend and exports PDF
const ProformaInvoiceDownload = ({ billData, paymentData, label = "", buttonClassName = "" }) => {
    const [isLoading, setIsLoading] = useState(false)

    const handleDownload = async () => {
        setIsLoading(true)
        try {
            const orderIdentifier = billData?._id || billData?.orderId
            const query = paymentData?._id ? `?paymentId=${paymentData._id}` : ''
            const res = await api.get(`/orders/${orderIdentifier}/proforma-data${query}`)
            const proformaData = res?.data?.data

            if (!proformaData) {
                throw new Error('Failed to load proforma invoice data')
            }

            const blob = await pdf(<ProformaInvoiceDocument data={proformaData} />).toBlob()
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            const suffix = paymentData?._id ? `_${paymentData._id.slice(-4).toUpperCase()}` : ''
            link.download = `Proforma_${billData?.orderId || orderIdentifier}${suffix}.pdf`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            URL.revokeObjectURL(url)
        } catch (err) {
            console.error('Error generating Proforma PDF:', err)
            toast.error(err?.response?.data?.message || 'Failed to generate Proforma Invoice')
        } finally {
            setIsLoading(false)
        }
    }

    if (label) {
        return (
            <Button
                type="button"
                size="sm"
                disabled={isLoading}
                onClick={handleDownload}
                className={buttonClassName || "bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center gap-1.5 shadow-sm"}
            >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>{label}</span>
            </Button>
        )
    }

    return (
        <MiniLoaderButton
            loading={isLoading}
            onClick={handleDownload}
            className={buttonClassName || "text-white cursor-pointer flex items-center gap-1.5"}
        >
            <Download size={14} />
        </MiniLoaderButton>
    )
}

export { ProformaInvoiceDocument }
export default ProformaInvoiceDownload
