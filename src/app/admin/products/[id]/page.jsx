"use client";

import React from "react";
import ProductForm from "../components/ProductForm";
import InnerDashboardLayout from "@/components/dashboard/InnerDashboardLayout";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useRouter, useParams } from "next/navigation";
import { usePermissions } from "@/hooks/usePermissions";
import { Resources } from "@/lib/permissions";
import NotAuthorizedPage from "@/components/notAuthorized";

export default function Page() {
  const router = useRouter();
  const params = useParams();
  const id = params.id;
  const { checkEdit } = usePermissions();

  if (!checkEdit(Resources.PRODUCTS)) return <NotAuthorizedPage />;

  return (
    <InnerDashboardLayout>
      <div className="w-full mb-6 flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          onClick={() => router.push("/admin/products")}
          className="h-9 w-9 bg-back2 border-bdr2 text-slate-700 shadow-none rounded-xl"
          title="Back to products list"
        >
          <ArrowLeft size={16} />
        </Button>
        <div>
          <h1 className="text-primary font-bold text-3xl tracking-tighter">Edit Product</h1>
          <p className="text-sm text-slate-500 font-medium">Update the product catalog specifications, pricing slabs, and model variants</p>
        </div>
      </div>

      <div className="mt-4">
        <ProductForm productId={id} />
      </div>
    </InnerDashboardLayout>
  );
}