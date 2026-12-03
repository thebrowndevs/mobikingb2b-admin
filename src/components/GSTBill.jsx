'use client'
import React from 'react'
import GSTBillDownloadV2 from './GSTBillV2'

// Unified with GSTBillV2 (backend-driven invoice data API) to ensure single source of truth
const GSTBillDownload = ({ billData, paymentData }) => {
    return <GSTBillDownloadV2 billData={billData} paymentData={paymentData} />
}

export default GSTBillDownload
