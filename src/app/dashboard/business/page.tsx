"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Store, Upload } from "lucide-react";
import { useWorkspace } from "@/components/dashboard/WorkspaceContext";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/ToastProvider";
import { formatCurrency, safeErrorMessage } from "@/lib/utils";

export default function BusinessModePage() {
  const { workspaces, activeWorkspace, setActiveWorkspaceId, items, userId, refreshAll } = useWorkspace();
  const { toast } = useToast();
  const [storeName, setStoreName] = useState("");
  const [creating, setCreating] = useState(false);

  const storeWorkspaces = workspaces.filter((w) => w.workspace_type === "business");

  const createStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !storeName.trim()) {
      toast("Sign in with Supabase configured to create a store workspace.", "error");
      return;
    }
    setCreating(true);
    try {
      const supabase = createClient();
      const { data: ws, error } = await supabase
        .from("workspaces")
        .insert({
          owner_id: userId,
          name: storeName.trim(),
          workspace_type: "business",
          slug: storeName
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .slice(0, 40)
        })
        .select("id")
        .single();

      if (error) throw error;
      if (ws?.id) {
        await supabase.from("workspace_members").insert({
          workspace_id: ws.id,
          user_id: userId,
          role: "owner"
        });
        setActiveWorkspaceId(ws.id);
      }
      setStoreName("");
      toast("Store workspace created.", "success");
      await refreshAll();
    } catch (err) {
      toast(safeErrorMessage(err), "error");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-lavender">Fashion Store Mode</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-pearl">
            Business & Inventory Workspace
          </h1>
          <p className="mt-1.5 text-sm text-silver">
            Isolated workspaces for boutiques and apparel brands. Manage SKUs, prices, sizes, stock counts, and collections.
          </p>
        </div>
        <Link href="/dashboard/upload" className="btn-pearl inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium">
          <Upload className="h-3.5 w-3.5" />
          <span>Upload Inventory</span>
        </Link>
      </div>

      {/* Create Store Workspace */}
      <form onSubmit={createStore} className="glass-panel flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
        <Store className="h-5 w-5 shrink-0 text-lavender" />
        <input
          value={storeName}
          onChange={(e) => setStoreName(e.target.value)}
          placeholder="New store / brand workspace name (e.g. Atelier Noir)"
          className="glass-input flex-1 px-4 py-2.5 text-sm"
        />
        <button
          type="submit"
          disabled={creating}
          className="btn-pearl inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-medium"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{creating ? "Creating..." : "Create Store"}</span>
        </button>
      </form>

      {/* Store Workspaces */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {storeWorkspaces.length === 0 ? (
          <div className="glass-card col-span-full p-6 text-center text-xs text-silver/75">
            No business store workspaces created yet. Create one above to separate commercial inventory from your personal wardrobe.
          </div>
        ) : (
          storeWorkspaces.map((ws) => (
            <button
              key={ws.id}
              type="button"
              onClick={() => setActiveWorkspaceId(ws.id)}
              className={`glass-card p-5 text-left ${activeWorkspace?.id === ws.id ? "border-ice/50 bg-ice/10" : ""}`}
            >
              <p className="font-display text-base font-medium text-pearl">{ws.name}</p>
              <p className="mt-1 text-xs text-silver/70">Slug: {ws.slug ?? "—"} · Isolated RLS workspace</p>
            </button>
          ))
        )}
      </div>

      {/* Active Workspace Inventory Table */}
      <div className="glass-panel overflow-x-auto p-6">
        <h2 className="font-display text-lg font-medium text-pearl">
          Active Workspace Inventory ({activeWorkspace?.name ?? "None"})
        </h2>
        <table className="mt-4 w-full min-w-[560px] text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-silver/70">
              <th className="py-2.5 pr-4 font-medium">Product</th>
              <th className="py-2.5 pr-4 font-medium">Category</th>
              <th className="py-2.5 pr-4 font-medium">Price</th>
              <th className="py-2.5 pr-4 font-medium">Stock</th>
              <th className="py-2.5 font-medium">Sizes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/8 text-pearl/85">
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-silver/65">
                  No inventory items in this workspace yet.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 pr-4 font-medium">{item.name}</td>
                  <td className="py-3 pr-4 text-silver">{item.category}</td>
                  <td className="py-3 pr-4">{item.price != null ? formatCurrency(item.price) : "—"}</td>
                  <td className="py-3 pr-4">{item.stock_quantity ?? "—"}</td>
                  <td className="py-3 text-silver">{item.sizes?.length ? item.sizes.join(", ") : "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
