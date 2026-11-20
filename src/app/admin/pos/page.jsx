"use client"
import React, { useEffect, useState } from 'react'
import InnerDashboardLayout from '@/components/dashboard/InnerDashboardLayout'
import { Form } from '@/components/ui/form'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useUsers } from '@/hooks/useUsers'
import { useProducts } from '@/hooks/useProducts'
import { useOrders } from '@/hooks/useOrders'
import { getPaginationRange } from "@/lib/services/getPaginationRange"
import { useSubCategories } from '@/hooks/useSubCategories'
import api from '@/lib/api'
import { posSchema } from '@/lib/validations/posSchema'
import SuccessMessage from './components/SuccessMessage'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import NotAuthorizedPage from '@/components/notAuthorized'
import { toast } from 'sonner'
import { getSlabPrice } from './components/ProductCard'

// Modular POS sub-components
import ProductsSection from './components/ProductsSection'
import CartSection from './components/CartSection'
import BillingForm from './components/BillingForm'

const FILTERS = [
    { key: 'InStock', label: 'In stock' },
    { key: 'OutOfStock', label: 'Out of stock' },
    { key: 'Active', label: 'Active' },
    { key: 'Inactive', label: 'Not Active' },
]

function Page() {
    const { createCustomer } = useUsers()
    const [createdOrder, setCreatedOrder] = useState(null)
    const [categoryFilter, setCategoryFilter] = useState()
    const [typeFilter, setTypeFilter] = useState('InStock')

    // Debounce search state
    const [searchTerm, setSearchTerm] = useState("")
    const [debouncedSearch, setDebouncedSearch] = useState("")
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(searchTerm)
            setPage(1)
        }, 550)
        return () => clearTimeout(handler)
    }, [searchTerm])

    const [page, setPage] = useState(1)
    const [limit, setLimit] = useState(10)

    const { productsPaginationQuery } = useProducts()
    const products = productsPaginationQuery({
        page: page,
        limit: limit,
        searchQuery: debouncedSearch,
        category: categoryFilter,
        filterBy: typeFilter,
    })

    const { subCategoriesQuery } = useSubCategories()
    const activeSubCategoriesQuery = subCategoriesQuery()
    const subCategories = activeSubCategoriesQuery.data?.data || []

    const allProducts = products.data?.products || []
    const totalPages = products.data?.pagination?.totalPages || 1
    const paginationRange = getPaginationRange(page, totalPages)

    const { createPosOrder, permissionsPos: { canAddPos, canViewPos } } = useOrders()
    const [addedProducts, setAddedProducts] = useState([])
    const [linkSent, setLinkSent] = useState(false)
    const [loading, setLoading] = useState(false)

    // GST verification
    const [gstVerifying, setGstVerifying] = useState(false)
    const [isGstVerified, setIsGstVerified] = useState(false)
    const [customerLoading, setCustomerLoading] = useState(false)
    const [verificationStatus, setVerificationStatus] = useState("")
    const [billingSameAsRegistered, setBillingSameAsRegistered] = useState(true)

    // Volumetric Delivery Settings & Calculation
    const [deliverySettings, setDeliverySettings] = useState({
        firstKgCharge: 100,
        additionalKgCharge: 60,
        volumeMultiplier: 1.2,
        volumetricDivisor: 5000
    })
    const [totalVolumetricWeight, setTotalVolumetricWeight] = useState(0)
    const [suggestedDeliveryCharge, setSuggestedDeliveryCharge] = useState(0)
    const [isDeliveryManuallyOverridden, setIsDeliveryManuallyOverridden] = useState(false)

    // Address override states
    const [billAddress, setBillAddress] = useState("")
    const [billAddress2, setBillAddress2] = useState("")
    const [billCity, setBillCity] = useState("")
    const [billState, setBillState] = useState("")
    const [billPincode, setBillPincode] = useState("")
    const [billCountry, setBillCountry] = useState("India")

    // Fetch delivery settings on mount
    useEffect(() => {
        const fetchLimits = async () => {
            try {
                const res = await api.get("/policy/limits")
                if (res?.data?.data?.deliveryChargeSettings) {
                    setDeliverySettings(res.data.data.deliveryChargeSettings)
                }
            } catch (err) {
                console.error("Error fetching delivery charge settings for POS:", err)
            }
        }
        fetchLimits()
    }, [])

    // Cache products from paginated queries
    useEffect(() => {
        if (allProducts && allProducts.length > 0) {
            setAddedProducts(prev => {
                const existingIds = new Set(prev.map(p => p._id));
                const newProducts = allProducts.filter(p => !existingIds.has(p._id));
                if (newProducts.length > 0) {
                    return [...prev, ...newProducts];
                }
                return prev;
            });
        }
    }, [allProducts]);

    // React Hook Form
    const form = useForm({
        resolver: zodResolver(posSchema),
        mode: "onSubmit",
        defaultValues: {
            userId: "",
            name: "",
            phoneNo: "",
            email: "",
            gst: "",
            method: "Cash",
            paymentMode: "complete",
            address: "",
            address2: "",
            city: "",
            state: "",
            pincode: "",
            country: "India",
            subtotal: 0,
            discount: 0,
            discountPercent: 0,
            deliveryCharge: 0,
            orderAmount: 0,
            comments: '',
            items: []
        }
    })

    const { watch, setValue, reset, control, setError, clearErrors } = form
    const { fields, append, remove } = useFieldArray({ control, name: "items" })
    const items = useWatch({ control, name: "items" })
    const discount = watch('discount')
    const discountPercent = watch('discountPercent')
    const deliveryCharge = watch('deliveryCharge')
    const phoneNo = watch('phoneNo')
    const gst = watch('gst')

    // Clear GST errors on any input value change
    useEffect(() => {
        clearErrors('gst')
    }, [gst, clearErrors])

    // Deeply serialize items so any change to quantity, price, discount, or items array triggers effects
    const itemsSerialized = JSON.stringify(
        (items || []).map(it => ({
            productId: String(it.productId?._id || it.productId || ""),
            variantName: it.variantName,
            quantity: Number(it.quantity || 0),
            price: Number(it.price || 0),
            discount: Number(it.discount || 0),
            discountPercent: Number(it.discountPercent || 0)
        }))
    )

    useEffect(() => {
        const productQuantities = {}
        ;(items || []).forEach((item) => {
            const pId = String(item.productId?._id || item.productId || "")
            if (!pId) return
            productQuantities[pId] = (productQuantities[pId] || 0) + (Number(item.quantity) || 0)
        })

        ;(items || []).forEach((item, idx) => {
            const pId = String(item.productId?._id || item.productId || "")
            if (!pId) return
            const selectedProduct = addedProducts.find(p => String(p._id) === pId) || allProducts.find(p => String(p._id) === pId)
            if (selectedProduct) {
                const totalQty = productQuantities[pId]
                const resolvedSlabPrice = getSlabPrice(selectedProduct, totalQty)

                const lastSlabPrice = form.getValues(`items.${idx}._lastSlabPrice`)
                if (lastSlabPrice !== resolvedSlabPrice) {
                    setValue(`items.${idx}.price`, resolvedSlabPrice)
                    setValue(`items.${idx}._lastSlabPrice`, resolvedSlabPrice)
                }
            }
        })
    }, [itemsSerialized, addedProducts, allProducts, setValue, items])

    // Update totals and calculate product-grouped volumetric delivery charge
    useEffect(() => {
        const subtotal = (items || []).reduce((a, item) => {
            const unitPrice = Number(item.price || 0)
            const qty = Number(item.quantity || 0)
            const itemDiscFlat = Number(item.discount || 0)

            // Calculate item subtotal
            const rowTotal = Math.max(0, unitPrice - itemDiscFlat) * qty;

            return a + rowTotal
        }, 0)

        // Calculate Volumetric Weight grouped by productId
        let totalWeight = 0
        const productWeightMap = new Map()

        ;(items || []).forEach((item) => {
            const pId = String(item.productId?._id || item.productId || "")
            if (!pId) return
            const prod = addedProducts.find(p => String(p._id) === pId) || allProducts.find(p => String(p._id) === pId)
            const dims = item.dimensions || prod?.dimensions
            const qty = Number(item.quantity) || 1
            let unitWeight = 0
            if (dims) {
                const l = Math.max(0, Number(dims.length) || 0)
                const b = Math.max(0, Number(dims.breadth) || 0)
                const h = Math.max(0, Number(dims.height) || 0)
                const mult = Number(deliverySettings?.volumeMultiplier) || 1.2
                const div = Number(deliverySettings?.volumetricDivisor) || 5000
                const unitVol = l * b * h * mult
                unitWeight = div > 0 ? (unitVol / div) : 0
            }
            const itemTotalWeight = unitWeight * qty
            totalWeight += itemTotalWeight
            productWeightMap.set(pId, (productWeightMap.get(pId) || 0) + itemTotalWeight)
        })

        let calculatedDelivery = 0
        const firstKg = Number(deliverySettings?.firstKgCharge) || 100
        const addKg = Number(deliverySettings?.additionalKgCharge) || 60

        for (const [pId, pWeight] of productWeightMap.entries()) {
            if (pWeight > 0) {
                if (pWeight <= 1.0) {
                    calculatedDelivery += firstKg
                } else {
                    const addUnits = Math.ceil(pWeight - 1.0)
                    calculatedDelivery += firstKg + (addUnits * addKg)
                }
            }
        }
        calculatedDelivery = Math.round(calculatedDelivery)

        const finalVolWeight = parseFloat(totalWeight.toFixed(3))
        setTotalVolumetricWeight(finalVolWeight)
        setSuggestedDeliveryCharge(calculatedDelivery)

        if (!items || items.length === 0) {
            setIsDeliveryManuallyOverridden(false)
            if (form.getValues("deliveryCharge") !== 0) setValue("deliveryCharge", 0)
        } else if (!isDeliveryManuallyOverridden) {
            // Auto update delivery charge when quantity or items change
            if (form.getValues("deliveryCharge") !== calculatedDelivery) {
                setValue("deliveryCharge", calculatedDelivery)
            }
        }

        const currentDelCharge = isDeliveryManuallyOverridden
            ? (Number(form.getValues("deliveryCharge")) || 0)
            : calculatedDelivery
        const total = Math.max(0, subtotal - Number(discount || 0)) + Number(currentDelCharge || 0)

        if (form.getValues("subtotal") !== subtotal) setValue("subtotal", subtotal)
        if (form.getValues("orderAmount") !== total) setValue("orderAmount", total)
    }, [itemsSerialized, discount, deliverySettings, addedProducts, allProducts, isDeliveryManuallyOverridden, setValue])

    // Auto-fetch Customer info on 10 digits
    useEffect(() => {
        const fetchCustomer = async () => {
            if (phoneNo?.length === 10) {
                setCustomerLoading(true)
                try {
                    const res = await api.get(`/users/customer/${phoneNo}`)
                    if (res?.data?.statusCode === 201 && res?.data?.data) {
                        const userId = res.data.data
                        const userRes = await api.get(`/users/customer/id/${userId}`)
                        const user = userRes?.data?.data

                        if (user) {
                            setValue('userId', user._id)
                            setValue('name', user.business?.businessName || user.name || "")
                            setValue('email', user.email || "")
                            setValue('gst', user.business?.gstNumber || "")

                            const bName = user.business?.businessName ? ` (${user.business.businessName})` : ""
                            setVerificationStatus(
                                user.business?.isApproved
                                    ? `Verified Customer${bName}`
                                    : `Pending Verification${bName}`
                            )

                            const addr = user.business?.regsiteredAddress || {}
                            setValue('address', addr.street || "")
                            setValue('address2', addr.street2 || "")
                            setValue('city', addr.city || "")
                            setValue('state', addr.state || "")
                            setValue('pincode', addr.pinCode || "")
                            setValue('country', addr.country || "India")
                        }
                    } else {
                        setValue('userId', '')
                        setVerificationStatus("New Customer (Unregistered)")
                    }
                } catch (e) {
                    console.error("Error fetching customer details", e)
                } finally {
                    setCustomerLoading(false)
                }
            } else {
                setVerificationStatus("")
            }
        }
        fetchCustomer()
    }, [phoneNo, setValue])

    // Auto-verify GST on 15 digits
    useEffect(() => {
        const verifyGstInput = async () => {
            if (gst?.length === 15 && !isGstVerified) {
                setGstVerifying(true)
                try {
                    const res = await api.post("/onboarding/gst/verify-pos", { gstin: gst, phoneNo: phoneNo })
                    const data = res?.data?.data
                    if (data?.alreadyRegistered) {
                        toast.success("GST already registered! Loading customer...")
                        const u = data.user
                        setValue('userId', u._id)
                        setValue('name', u.businessName || u.name)
                        setValue('phoneNo', u.phoneNo)
                        setValue('email', u.email)
                        setValue('address', u.address)
                        setValue('address2', u.address2)
                        setValue('city', u.city)
                        setValue('state', u.state)
                        setValue('pincode', u.pincode)
                        setValue('country', u.country)
                        setVerificationStatus("Existing Customer (Loaded)")
                        setIsGstVerified(true)
                    } else if (data) {
                        setValue('name', data.tradeName || data.legalName || "")
                        setIsGstVerified(true)
                        toast.success("GSTIN verified successfully!")

                        const addr = data.principalAddress || {}
                        setValue('address', addr.street || "")
                        setValue('address2', addr.street2 || "")
                        setValue('city', addr.city || "")
                        setValue('state', addr.state || "")
                        setValue('pincode', addr.pinCode || "")
                        setValue('country', addr.country || "India")
                    }
                } catch (err) {
                    const errMsg = err?.response?.data?.message || "GSTIN verification failed. Please check government records."
                    setError('gst', { type: 'manual', message: errMsg })
                    toast.error(errMsg)
                } finally {
                    setGstVerifying(false)
                }
            } else if (gst?.length !== 15) {
                setIsGstVerified(false)
            }
        }
        verifyGstInput()
    }, [gst, setValue, isGstVerified, setError])

    async function onSubmit(values) {
        setLoading(true)
        try {
            setLinkSent(false)
            setCreatedOrder(null)
            let finalUserId = values.userId

            if (!finalUserId) {
                const res = await createCustomer.mutateAsync({
                    name: values.name,
                    phoneNo: values.phoneNo,
                    email: values.email,
                    gstNumber: values.gst,
                    isPos: true,
                    role: 'user',
                })
                finalUserId = res?.data?.data?._id
            }

            // Map and calculate both flat discount and discountPercent values for items and totals
            const finalItems = values.items.map(item => {
                const itemQty = Number(item.quantity || 1)
                const itemPrice = Number(item.price || 0)

                let calculatedFlat = Number(item.discount || 0)
                let calculatedPercent = Number(item.discountPercent || 0)

                // If user entered percentage, compute flat. Else compute percentage.
                if (calculatedPercent > 0 && calculatedFlat === 0) {
                    calculatedFlat = itemPrice * (calculatedPercent / 100)
                } else if (calculatedFlat > 0 && calculatedPercent === 0) {
                    calculatedPercent = itemPrice > 0 ? (calculatedFlat / itemPrice) * 100 : 0
                }

                return {
                    productId: item.productId,
                    variantName: item.variantName,
                    quantity: itemQty,
                    price: itemPrice,
                    discount: calculatedFlat,
                    discountPercent: calculatedPercent,
                    isScratchy: item.isScratchy
                }
            })

            let finalGlobalFlat = Number(values.discount || 0)
            let finalGlobalPercent = Number(values.discountPercent || 0)
            const calculatedSubtotal = finalItems.reduce((acc, it) => acc + (Math.max(0, it.price - it.discount) * it.quantity), 0)

            if (finalGlobalPercent > 0 && finalGlobalFlat === 0) {
                finalGlobalFlat = calculatedSubtotal * (finalGlobalPercent / 100)
            } else if (finalGlobalFlat > 0 && finalGlobalPercent === 0) {
                finalGlobalPercent = calculatedSubtotal > 0 ? (finalGlobalFlat / calculatedSubtotal) * 100 : 0
            }

            const payload = {
                ...values,
                userId: finalUserId,
                items: finalItems,
                discount: finalGlobalFlat,
                discountPercent: finalGlobalPercent,
                deliveryCharge: Number(values.deliveryCharge || 0),
                totalVolumetricWeight: totalVolumetricWeight,
                subtotal: calculatedSubtotal,
                address: billingSameAsRegistered ? values.address : billAddress,
                address2: billingSameAsRegistered ? values.address2 : billAddress2,
                city: billingSameAsRegistered ? values.city : billCity,
                state: billingSameAsRegistered ? values.state : billState,
                pincode: billingSameAsRegistered ? values.pincode : billPincode,
                country: billingSameAsRegistered ? values.country : billCountry
            }

            const res2 = await createPosOrder.mutateAsync(payload)
            const created = res2?.data?.data?.quotation
            reset()
            setCreatedOrder(created)
            setBillAddress("")
            setBillAddress2("")
            setBillCity("")
            setBillState("")
            setBillPincode("")
        } catch (err) {
            console.error('Error in creating POS quotation:', err)
        } finally {
            setLoading(false)
        }
    }

    function onError(errors) {
        console.log("Validation errors:", errors)
    }

    if (!canViewPos) return <NotAuthorizedPage />

    // Group items index logic
    const sortedFieldsWithIndex = fields
        .map((field, originalIndex) => ({ field, originalIndex }))
        .sort((a, b) => String(a.field.productId).localeCompare(String(b.field.productId)))

    return (
        <InnerDashboardLayout>
            <div className='flex items-center justify-between w-full mb-3 border-b border-slate-100 pb-3'>
                <div>
                    <h1 className="text-3xl font-bold text-slate-800 tracking-tighter"> Create POS Quotation</h1>
                    <p className="text-sm text-slate-500">Generate a wholesale POS invoice or quotation dynamically</p>
                </div>
                {/* <div>
                    <Button variant="outline" size="sm" className="border-slate-200 text-slate-700 hover:bg-slate-50 h-8 text-xs">
                        <Link href={'/admin/posOrders'}>View History</Link>
                    </Button>
                </div> */}
            </div>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit, onError)} className="space-y-4">
                    {/* Top Row: Products List and POS Cart */}
                    <div className='flex flex-col lg:flex-row gap-4 w-full items-stretch'>
                        <div className="w-full lg:w-8/12">
                            <ProductsSection
                                searchTerm={searchTerm}
                                setSearchTerm={setSearchTerm}
                                categoryFilter={categoryFilter}
                                setCategoryFilter={setCategoryFilter}
                                typeFilter={typeFilter}
                                setTypeFilter={setTypeFilter}
                                subCategories={subCategories}
                                FILTERS={FILTERS}
                                loading={products.isFetching}
                                allProducts={allProducts}
                                setAddedProducts={setAddedProducts}
                                onAddItem={(item) => append(item)}
                                cartItems={items}
                                limit={limit}
                                setLimit={setLimit}
                                page={page}
                                setPage={setPage}
                                totalPages={totalPages}
                                paginationRange={paginationRange}
                            />
                        </div>

                        <div className="w-full lg:w-4/12">
                            <CartSection
                                fields={fields}
                                addedProducts={addedProducts}
                                sortedFieldsWithIndex={sortedFieldsWithIndex}
                                watch={watch}
                                control={control}
                                setValue={setValue}
                                remove={remove}
                            />
                        </div>
                    </div>

                    {/* Bottom Row: Customer billing, configs, and pricing summary */}
                    <BillingForm
                        control={control}
                        watch={watch}
                        setValue={setValue}
                        totalVolumetricWeight={totalVolumetricWeight}
                        suggestedDeliveryCharge={suggestedDeliveryCharge}
                        isDeliveryManuallyOverridden={isDeliveryManuallyOverridden}
                        onResetDeliveryCharge={() => {
                            setIsDeliveryManuallyOverridden(false)
                            setValue('deliveryCharge', suggestedDeliveryCharge)
                        }}
                        onManualDeliveryChange={() => setIsDeliveryManuallyOverridden(true)}
                        isGstVerified={isGstVerified}
                        gstVerifying={gstVerifying}
                        setVerificationStatus={setVerificationStatus}
                        setIsGstVerified={setIsGstVerified}
                        billingSameAsRegistered={billingSameAsRegistered}
                        setBillingSameAsRegistered={setBillingSameAsRegistered}
                        billAddress={billAddress}
                        setBillAddress={setBillAddress}
                        billAddress2={billAddress2}
                        setBillAddress2={setBillAddress2}
                        billCity={billCity}
                        setBillCity={setBillCity}
                        billState={billState}
                        setBillState={setBillState}
                        billPincode={billPincode}
                        setBillPincode={setBillPincode}
                        billCountry={billCountry}
                        setBillCountry={setBillCountry}
                        canAddPos={canAddPos}
                        loading={loading}
                        createPosOrder={createPosOrder}
                        createCustomer={createCustomer}
                    />
                </form>
            </Form>

            {createdOrder &&
                <SuccessMessage
                    reset={reset}
                    order={createdOrder}
                    resetOrder={setCreatedOrder}
                    linkSent={linkSent}
                    setLinkSent={setLinkSent}
                />
            }
        </InnerDashboardLayout>
    )
}

export default Page