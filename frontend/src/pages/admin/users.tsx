import { useState } from "react";
import { useListUsers, getListBarbersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, AlertTriangle, ShieldAlert } from "lucide-react";

const roleColors: Record<string, string> = {
  admin: "bg-purple-100 text-purple-700",
  barber: "bg-amber-100 text-amber-700",
  customer: "bg-blue-100 text-blue-700",
};

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const { data: users, isLoading, refetch } = useListUsers();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Create Barber Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [submittingCreate, setSubmittingCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    specialties: "",
    maxQueueSize: "10",
    avgServiceTime: "20",
  });

  // Edit User Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [submittingEdit, setSubmittingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    role: "customer",
    specialties: "",
    maxQueueSize: "10",
    avgServiceTime: "20",
    isAccepting: true,
    isPaused: false,
  });

  // Delete User Confirmation State
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<any>(null);
  const [submittingDelete, setSubmittingDelete] = useState(false);

  const handleCreateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCreateForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name || !createForm.email || !createForm.password) {
      toast({
        title: "Missing fields",
        description: "Name, email and password are required.",
        variant: "destructive",
      });
      return;
    }
    setSubmittingCreate(true);
    try {
      const token = localStorage.getItem("salon_token");
      const res = await fetch("/api/admin/barbers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: createForm.name,
          email: createForm.email,
          password: createForm.password,
          phone: createForm.phone || undefined,
          specialties: createForm.specialties || undefined,
          maxQueueSize: parseInt(createForm.maxQueueSize, 10) || 10,
          avgServiceTime: parseInt(createForm.avgServiceTime, 10) || 20,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Error",
          description: data.message ?? data.error ?? "Failed to create barber.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Barber created",
        description: `${data.user.name} can now sign in as a barber.`,
      });
      setCreateModalOpen(false);
      setCreateForm({
        name: "",
        email: "",
        password: "",
        phone: "",
        specialties: "",
        maxQueueSize: "10",
        avgServiceTime: "20",
      });
      refetch();
      queryClient.invalidateQueries({ queryKey: getListBarbersQueryKey() });
    } catch {
      toast({
        title: "Error",
        description: "Network error. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmittingCreate(false);
    }
  };

  const handleOpenEdit = (user: any) => {
    setEditingUser(user);
    setEditForm({
      name: user.name || "",
      phone: user.phone || "",
      role: user.role || "customer",
      specialties: user.barber?.specialties || "",
      maxQueueSize: String(user.barber?.maxQueueSize || "10"),
      avgServiceTime: String(user.barber?.avgServiceTime || "20"),
      isAccepting: user.barber?.isAccepting !== false,
      isPaused: user.barber?.isPaused === true,
    });
    setEditModalOpen(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (!editForm.name) {
      toast({
        title: "Name required",
        description: "Full name cannot be blank.",
        variant: "destructive",
      });
      return;
    }

    setSubmittingEdit(true);
    try {
      const token = localStorage.getItem("salon_token");
      const res = await fetch(`/api/users/${editingUser.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: editForm.name,
          phone: editForm.phone || null,
          role: editForm.role,
          specialties: editForm.specialties || null,
          maxQueueSize: parseInt(editForm.maxQueueSize, 10) || 10,
          avgServiceTime: parseInt(editForm.avgServiceTime, 10) || 20,
          isAccepting: editForm.isAccepting,
          isPaused: editForm.isPaused,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Update failed",
          description: data.message ?? data.error ?? "Failed to update user.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "User updated",
        description: `Successfully updated ${data.name}.`,
      });
      setEditModalOpen(false);
      setEditingUser(null);
      refetch();
      queryClient.invalidateQueries({ queryKey: getListBarbersQueryKey() });
    } catch {
      toast({
        title: "Error",
        description: "Network error. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirmUser) return;

    if (String(deleteConfirmUser.id) === String(currentUser?.id)) {
      toast({
        title: "Action not allowed",
        description: "You cannot delete your own active admin account.",
        variant: "destructive",
      });
      return;
    }

    setSubmittingDelete(true);
    try {
      const token = localStorage.getItem("salon_token");
      const res = await fetch(`/api/users/${deleteConfirmUser.id}`, {
        method: "DELETE",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Deletion failed",
          description: data.message ?? data.error ?? "Failed to delete user.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "User removed",
        description: `Successfully removed ${deleteConfirmUser.name}.`,
      });
      setDeleteConfirmUser(null);
      refetch();
      queryClient.invalidateQueries({ queryKey: getListBarbersQueryKey() });
    } catch {
      toast({
        title: "Error",
        description: "Network error. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmittingDelete(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-sm text-gray-500 mt-1">{(users ?? []).length} total registered accounts</p>
        </div>
        <Button
          onClick={() => setCreateModalOpen(true)}
          className="bg-gray-900 text-white hover:bg-gray-800 gap-1.5"
          size="sm"
        >
          <Plus className="w-4 h-4" /> Add Barber
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden bg-card">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Email</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Role</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Station / Details</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Penalty</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Joined</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(users ?? []).map((u: any) => {
                const isSelf = String(u.id) === String(currentUser?.id);
                return (
                  <tr key={u.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {u.name}
                      {isSelf && (
                        <span className="ml-1.5 text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-semibold">
                          You
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-500">{u.email}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          roleColors[u.role] ?? "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {u.barber ? (
                        <div className="space-y-0.5">
                          <span className="font-medium text-gray-800">
                            {u.barber.specialties || "General Stylist"}
                          </span>
                          <div className="text-[11px] text-gray-400">
                            Max {u.barber.maxQueueSize} in queue • ~{u.barber.avgServiceTime}m cut
                          </div>
                        </div>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {u.penaltyPoints > 0 ? (
                        <span className="text-red-600 font-semibold">{u.penaltyPoints}</span>
                      ) : (
                        <span className="text-gray-300">0</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-400">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2.5 text-xs text-gray-700 hover:bg-gray-100"
                          onClick={() => handleOpenEdit(u)}
                        >
                          <Pencil className="h-3 w-3 mr-1 text-gray-500" />
                          Edit
                        </Button>
                        {!isSelf && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                            onClick={() => setDeleteConfirmUser(u)}
                          >
                            <Trash2 className="h-3 w-3 mr-1" />
                            Delete
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add New Barber Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Barber</DialogTitle>
            <DialogDescription>
              Create a barber account. They will sign in using these credentials.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="mb-1 block">Full Name *</Label>
                <Input
                  name="name"
                  value={createForm.name}
                  onChange={handleCreateChange}
                  placeholder="Jane Smith"
                />
              </div>
              <div>
                <Label className="mb-1 block">Phone</Label>
                <Input
                  name="phone"
                  value={createForm.phone}
                  onChange={handleCreateChange}
                  placeholder="555-0123"
                />
              </div>
            </div>
            <div>
              <Label className="mb-1 block">Email *</Label>
              <Input
                name="email"
                type="email"
                value={createForm.email}
                onChange={handleCreateChange}
                placeholder="jane@salon.com"
              />
            </div>
            <div>
              <Label className="mb-1 block">Password *</Label>
              <Input
                name="password"
                type="password"
                value={createForm.password}
                onChange={handleCreateChange}
                placeholder="Minimum 6 characters"
              />
            </div>
            <div>
              <Label className="mb-1 block">Specialties</Label>
              <Input
                name="specialties"
                value={createForm.specialties}
                onChange={handleCreateChange}
                placeholder="Fades, Beard trims..."
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="mb-1 block">Max Queue Size</Label>
                <Input
                  name="maxQueueSize"
                  type="number"
                  value={createForm.maxQueueSize}
                  onChange={handleCreateChange}
                  min="1"
                  max="50"
                />
              </div>
              <div>
                <Label className="mb-1 block">Avg Service Time (min)</Label>
                <Input
                  name="avgServiceTime"
                  type="number"
                  value={createForm.avgServiceTime}
                  onChange={handleCreateChange}
                  min="5"
                  max="120"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button
                type="submit"
                disabled={submittingCreate}
                className="flex-1 bg-gray-900 text-white hover:bg-gray-800"
              >
                {submittingCreate ? "Creating..." : "Create Barber"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setCreateModalOpen(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit User / Barber Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit User Profile</DialogTitle>
            <DialogDescription>
              Modify role, contact details, or barber workstation capacity.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="mb-1 block">Full Name *</Label>
                <Input
                  value={editForm.name}
                  onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Full name"
                />
              </div>
              <div>
                <Label className="mb-1 block">Phone</Label>
                <Input
                  value={editForm.phone}
                  onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="Phone number"
                />
              </div>
            </div>

            <div>
              <Label className="mb-1 block">Account Role</Label>
              <Select
                value={editForm.role}
                onValueChange={(val) => setEditForm((p) => ({ ...p, role: val }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="customer">Customer</SelectItem>
                  <SelectItem value="barber">Barber</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Barber Specific Configuration */}
            {(editForm.role === "barber" || editingUser?.barber) && (
              <div className="rounded-lg border bg-muted/30 p-3.5 space-y-3">
                <p className="text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Barber Workstation Settings
                </p>
                <div>
                  <Label className="mb-1 block text-xs">Specialties</Label>
                  <Input
                    value={editForm.specialties}
                    onChange={(e) => setEditForm((p) => ({ ...p, specialties: e.target.value }))}
                    placeholder="E.g. Skin Fades, Scissor cuts, Hot towel"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="mb-1 block text-xs">Max Queue Size</Label>
                    <Input
                      type="number"
                      value={editForm.maxQueueSize}
                      onChange={(e) => setEditForm((p) => ({ ...p, maxQueueSize: e.target.value }))}
                      min="1"
                      max="50"
                    />
                  </div>
                  <div>
                    <Label className="mb-1 block text-xs">Avg Service Time (m)</Label>
                    <Input
                      type="number"
                      value={editForm.avgServiceTime}
                      onChange={(e) => setEditForm((p) => ({ ...p, avgServiceTime: e.target.value }))}
                      min="5"
                      max="120"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div>
                    <Label className="text-xs font-medium">Accepting Walk-ins</Label>
                    <p className="text-[11px] text-gray-500">Allow customers to enter this barber's line</p>
                  </div>
                  <Switch
                    checked={editForm.isAccepting}
                    onCheckedChange={(val) => setEditForm((p) => ({ ...p, isAccepting: val }))}
                  />
                </div>
              </div>
            )}

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditModalOpen(false)}
                disabled={submittingEdit}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submittingEdit} className="bg-primary text-white">
                {submittingEdit ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteConfirmUser} onOpenChange={(open) => !open && setDeleteConfirmUser(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5 text-destructive" /> Delete User Account
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete{" "}
              <strong className="text-foreground">{deleteConfirmUser?.name}</strong>?
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs text-muted-foreground">
            {deleteConfirmUser?.role === "barber" && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-start gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                <div>
                  <p className="font-semibold text-red-800">Barber Station Removal</p>
                  <p className="mt-0.5">
                    Deleting this barber will also remove their station from the shop floor and live queue.
                  </p>
                </div>
              </div>
            )}
            <p>
              This action cannot be undone. All personal account records and permissions will be revoked.
            </p>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setDeleteConfirmUser(null)}
              disabled={submittingDelete}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={submittingDelete}
            >
              {submittingDelete ? "Deleting..." : "Confirm Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
