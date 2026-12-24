"use client";

import React, { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Pencil,
  ShieldCheck,
  Wrench,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import type { RoleName } from "@prisma/client";
import { ROLE_LABELS } from "@/lib/rbac";
import {
  CAKUPAN_KENDARAAN_LABELS,
  STATUS_MEKANIK_META,
} from "@/lib/format";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/ToastProvider";

interface RoleItem {
  id: number;
  namaRole: RoleName;
  deskripsi: string | null;
}

interface UserItem {
  id: number;
  namaLengkap: string;
  email: string;
  noHp: string | null;
  aktif: boolean;
  role: RoleItem;
}

interface MekanikItem {
  id: number;
  kodeMekanik: string;
  namaMekanik: string;
  spesialisasi: string;
  noHp: string | null;
  status: string;
  user: { id: number; email: string } | null;
  _count: { transaksiServis: number };
}

export default function PenggunaPage() {
  const { showToast } = useToast();
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [mekaniks, setMekaniks] = useState<MekanikItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showEditPass, setShowEditPass] = useState(false);

  const [newUser, setNewUser] = useState({
    roleId: "",
    namaLengkap: "",
    email: "",
    password: "",
    noHp: "",
  });

  const [newMek, setNewMek] = useState({
    namaMekanik: "",
    spesialisasi: "KEDUANYA",
    noHp: "",
    userId: "",
  });

  // Edit User Modal
  const [editUser, setEditUser] = useState<UserItem | null>(null);
  const [editUserForm, setEditUserForm] = useState({
    roleId: "",
    namaLengkap: "",
    email: "",
    noHp: "",
    password: "",
  });

  // Edit Mekanik Modal
  const [editMek, setEditMek] = useState<MekanikItem | null>(null);
  const [editMekForm, setEditMekForm] = useState({
    namaMekanik: "",
    spesialisasi: "KEDUANYA",
    noHp: "",
    userId: "",
  });

  const [savingEdit, setSavingEdit] = useState(false);

  // Confirm delete
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "user" | "mekanik";
    id: number;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function loadAll() {
    setLoading(true);
    try {
      const [meRes, rRes, uRes, mRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/roles"),
        fetch("/api/users"),
        fetch("/api/mekanik"),
      ]);
      const [meJson, rJson, uJson, mJson] = await Promise.all([
        meRes.json(),
        rRes.json(),
        uRes.json(),
        mRes.json(),
      ]);
      setCurrentUserId(meJson.user?.userId ?? null);
      setRoles(rJson.data || []);
      setUsers(uJson.data || []);
      setMekaniks(mJson.data || []);
      if (rJson.data?.[0] && !newUser.roleId) {
        setNewUser((p) => ({ ...p, roleId: String(rJson.data[0].id) }));
      }
    } catch {
      setError("Gagal memuat data pengguna dan mekanik.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function addUser(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newUser,
        roleId: Number(newUser.roleId),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Gagal menambah akun staf");
      showToast(json.error || "Gagal menambah akun staf", "error");
      return;
    }
    showToast(`Akun staf "${newUser.namaLengkap}" berhasil dibuat.`);
    setNewUser((p) => ({
      ...p,
      namaLengkap: "",
      email: "",
      password: "",
      noHp: "",
    }));
    await loadAll();
  }

  async function addMekanik(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/mekanik", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        namaMekanik: newMek.namaMekanik,
        spesialisasi: newMek.spesialisasi,
        noHp: newMek.noHp || null,
        userId: newMek.userId ? Number(newMek.userId) : null,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Gagal menambah mekanik");
      showToast(json.error || "Gagal menambah mekanik", "error");
      return;
    }
    showToast(`Profil mekanik "${newMek.namaMekanik}" berhasil ditambahkan.`);
    setNewMek({
      namaMekanik: "",
      spesialisasi: "KEDUANYA",
      noHp: "",
      userId: "",
    });
    await loadAll();
  }

  async function toggleUserAktif(u: UserItem) {
    if (u.id === currentUserId) {
      showToast("Tidak dapat menonaktifkan akun yang sedang digunakan.", "error");
      return;
    }
    const res = await fetch(`/api/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aktif: !u.aktif }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || "Gagal mengubah status akun", "error");
      return;
    }
    showToast(
      `Akun ${u.namaLengkap} ${!u.aktif ? "diaktifkan" : "dinonaktifkan"}.`
    );
    await loadAll();
  }

  // Kumpulan userId mekanik yang sudah terhubung ke profil mekanik lain
  const linkedMekanikUserIds = new Set(
    mekaniks.map((m) => m.user?.id).filter((id): id is number => Boolean(id))
  );

  async function updateMekanikStatus(m: MekanikItem, status: string) {
    const res = await fetch(`/api/mekanik/${m.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(
        `Status ${m.namaMekanik} diubah ke ${STATUS_MEKANIK_META[status]?.label || status}.`
      );
      await loadAll();
    }
  }

  async function saveEditUser(e: React.FormEvent) {
    e.preventDefault();
    if (!editUser) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/users/${editUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roleId: Number(editUserForm.roleId),
          namaLengkap: editUserForm.namaLengkap,
          email: editUserForm.email,
          noHp: editUserForm.noHp || null,
          ...(editUserForm.password ? { password: editUserForm.password } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memperbarui akun");
      showToast(
        editUserForm.password
          ? "Profil staf dan password baru berhasil disimpan."
          : "Profil staf berhasil diperbarui."
      );
      setEditUser(null);
      await loadAll();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memperbarui akun",
        "error"
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function saveEditMek(e: React.FormEvent) {
    e.preventDefault();
    if (!editMek) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/mekanik/${editMek.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          namaMekanik: editMekForm.namaMekanik,
          spesialisasi: editMekForm.spesialisasi,
          noHp: editMekForm.noHp || null,
          userId: editMekForm.userId ? Number(editMekForm.userId) : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memperbarui mekanik");
      showToast("Profil mekanik berhasil diperbarui.");
      setEditMek(null);
      await loadAll();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memperbarui mekanik",
        "error"
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const url =
        deleteTarget.type === "user"
          ? `/api/users/${deleteTarget.id}`
          : `/api/mekanik/${deleteTarget.id}`;
      const res = await fetch(url, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menghapus data");
        showToast(json.error || "Gagal menghapus data", "error");
        return;
      }
      showToast(`"${deleteTarget.label}" berhasil dihapus.`);
      setDeleteTarget(null);
      await loadAll();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="fluid-h1 font-bold">
          Manajemen Pengguna &amp; Mekanik
        </h1>
        <p className="text-sm ui-muted">
          Kelola akun staf (Administrator, Kasir, Mekanik, Gudang), reset password, dan profil tim mekanik.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-[14px] st-DANGER text-sm flex flex-wrap items-center justify-between gap-3"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={loadAll}
            className="min-h-[36px] px-3 py-1 ui-btn-soft text-xs font-semibold"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat data pengguna dan mekanik"
          className="space-y-6"
        >
          <div className="h-24 ui-card animate-pulse" />
          <div className="h-56 ui-card animate-pulse" />
          <div className="h-56 ui-card animate-pulse" />
        </div>
      ) : (
        <>
          {/* Section 1: Users */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <ShieldCheck
                className="w-5 h-5 ui-accent-text"
                aria-hidden="true"
              />
              Akun Staf ({users.length})
            </h2>

            <form
              onSubmit={addUser}
              className="ui-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 items-end"
            >
              <div>
                <label
                  htmlFor="u-nama"
                  className="block text-xs font-semibold ui-muted mb-1"
                >
                  Nama Lengkap *
                </label>
                <input
                  id="u-nama"
                  required
                  value={newUser.namaLengkap}
                  onChange={(e) =>
                    setNewUser({ ...newUser, namaLengkap: e.target.value })
                  }
                  className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="u-email"
                  className="block text-xs font-semibold ui-muted mb-1"
                >
                  Email *
                </label>
                <input
                  id="u-email"
                  required
                  type="email"
                  value={newUser.email}
                  onChange={(e) =>
                    setNewUser({ ...newUser, email: e.target.value })
                  }
                  className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="u-pass"
                  className="block text-xs font-semibold ui-muted mb-1"
                >
                  Password *
                </label>
                <div className="relative">
                  <input
                    id="u-pass"
                    required
                    minLength={6}
                    type={showNewPass ? "text" : "password"}
                    value={newUser.password}
                    onChange={(e) =>
                      setNewUser({ ...newUser, password: e.target.value })
                    }
                    className="w-full h-[42px] pl-3 pr-10 py-2 ui-input text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass((v) => !v)}
                    aria-label={showNewPass ? "Sembunyikan password" : "Lihat password"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md ui-muted hover:opacity-80"
                  >
                    {showNewPass ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
              <div>
                <label
                  htmlFor="u-role"
                  className="block text-xs font-semibold ui-muted mb-1"
                >
                  Peran *
                </label>
                <select
                  id="u-role"
                  required
                  value={newUser.roleId}
                  onChange={(e) =>
                    setNewUser({ ...newUser, roleId: e.target.value })
                  }
                  className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {ROLE_LABELS[r.namaRole] || r.namaRole}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="u-hp"
                  className="block text-xs font-semibold ui-muted mb-1"
                >
                  No. HP
                </label>
                <input
                  id="u-hp"
                  value={newUser.noHp}
                  onChange={(e) =>
                    setNewUser({ ...newUser, noHp: e.target.value })
                  }
                  className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                />
              </div>
              <button
                type="submit"
                className="h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 ui-btn-primary text-sm whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" /> Tambah Staf
              </button>
            </form>

            <div className="ui-card overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="ui-thead text-xs">
                  <tr>
                    <th className="px-5 py-3 text-left">Nama &amp; Email</th>
                    <th className="px-5 py-3 text-left">Peran</th>
                    <th className="px-5 py-3 text-left">No. HP</th>
                    <th className="px-5 py-3 text-center">Status</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y ui-divider">
                  {users.map((u) => {
                    const isSelf = u.id === currentUserId;
                    return (
                    <tr key={u.id} className="ui-table-row">
                      <td className="px-5 py-3">
                        <p className="font-bold flex items-center gap-2">
                          <span>{u.namaLengkap}</span>
                          {isSelf && (
                            <span className="ui-chip-active !text-[10px] !py-0.5 !px-2">
                              Akun Anda
                            </span>
                          )}
                        </p>
                        <p className="text-xs ui-muted">{u.email}</p>
                      </td>
                      <td className="px-5 py-3">
                        <span className="ui-tag st-DIKERJAKAN">
                          {ROLE_LABELS[u.role.namaRole] || u.role.namaRole}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-tech text-xs ui-muted">
                        {u.noHp || "-"}
                      </td>
                      <td className="px-5 py-3 text-center">
                        <button
                          type="button"
                          disabled={isSelf}
                          title={
                            isSelf
                              ? "Akun yang sedang dipakai tidak bisa dinonaktifkan"
                              : "Klik untuk ubah status aktif"
                          }
                          onClick={() => toggleUserAktif(u)}
                          className={`ui-tag min-h-[34px] px-3 disabled:opacity-60 ${
                            u.aktif
                              ? "st-DIBAYAR hover:opacity-85"
                              : "st-BATAL ui-hover-soft"
                          }`}
                        >
                          {u.aktif ? "Aktif" : "Nonaktif"}
                        </button>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Edit akun staf ${u.namaLengkap}`}
                            title="Edit & Reset Password"
                            onClick={() => {
                              setEditUser(u);
                              setEditUserForm({
                                roleId: String(u.role.id),
                                namaLengkap: u.namaLengkap,
                                email: u.email,
                                noHp: u.noHp || "",
                                password: "",
                              });
                            }}
                            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-muted ui-hover-accent"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              aria-label={`Hapus akun staf ${u.email}`}
                              title="Hapus"
                              onClick={() =>
                                setDeleteTarget({
                                  type: "user",
                                  id: u.id,
                                  label: `${u.namaLengkap} (${u.email})`,
                                })
                              }
                              className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-danger-text"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 2: Mekanik */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Wrench
                className="w-5 h-5 ui-warn-text"
                aria-hidden="true"
              />
              Profil Mekanik ({mekaniks.length})
            </h2>

            <form
              onSubmit={addMekanik}
              className="ui-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 items-end"
            >
              <div>
                <label
                  htmlFor="mek-nama"
                  className="block text-xs font-semibold ui-muted mb-1"
                >
                  Nama Mekanik *
                </label>
                <input
                  id="mek-nama"
                  required
                  value={newMek.namaMekanik}
                  onChange={(e) =>
                    setNewMek({ ...newMek, namaMekanik: e.target.value })
                  }
                  className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="mek-spes"
                  className="block text-xs font-semibold ui-muted mb-1"
                >
                  Spesialisasi
                </label>
                <select
                  id="mek-spes"
                  value={newMek.spesialisasi}
                  onChange={(e) =>
                    setNewMek({ ...newMek, spesialisasi: e.target.value })
                  }
                  className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                >
                  <option value="KEDUANYA">Mobil &amp; Motor</option>
                  <option value="MOBIL">Mobil</option>
                  <option value="MOTOR">Motor</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="mek-hp"
                  className="block text-xs font-semibold ui-muted mb-1"
                >
                  No. HP
                </label>
                <input
                  id="mek-hp"
                  value={newMek.noHp}
                  onChange={(e) =>
                    setNewMek({ ...newMek, noHp: e.target.value })
                  }
                  className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="mek-user"
                  className="block text-xs font-semibold ui-muted mb-1"
                >
                  Hubungkan Akun Login (Opsional)
                </label>
                <select
                  id="mek-user"
                  value={newMek.userId}
                  onChange={(e) =>
                    setNewMek({ ...newMek, userId: e.target.value })
                  }
                  className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                >
                  <option value="">-- Tanpa Akun --</option>
                  {users
                    .filter(
                      (u) =>
                        u.role.namaRole === "MEKANIK" &&
                        !linkedMekanikUserIds.has(u.id)
                    )
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.namaLengkap} ({u.email})
                      </option>
                    ))}
                </select>
              </div>
              <button
                type="submit"
                className="h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 ui-btn-primary text-sm whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" /> Tambah Mekanik
              </button>
            </form>

            <div className="ui-card overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="ui-thead text-xs">
                  <tr>
                    <th className="px-5 py-3 text-left">Kode &amp; Nama</th>
                    <th className="px-5 py-3 text-left">Spesialisasi</th>
                    <th className="px-5 py-3 text-left">Akun Login</th>
                    <th className="px-5 py-3 text-center">Total Servis</th>
                    <th className="px-5 py-3 text-left">Status</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y ui-divider">
                  {mekaniks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-xs ui-muted">
                        Belum ada profil mekanik terdaftar. Gunakan formulir di atas untuk menambahkan mekanik pertama.
                      </td>
                    </tr>
                  ) : (
                    mekaniks.map((m) => (
                    <tr key={m.id} className="ui-table-row">
                      <td className="px-5 py-3">
                        <p className="font-bold">
                          {m.namaMekanik}
                        </p>
                        <p className="text-xs font-tech ui-muted">
                          {m.kodeMekanik} · {m.noHp || "-"}
                        </p>
                      </td>
                      <td className="px-5 py-3">
                        {CAKUPAN_KENDARAAN_LABELS[m.spesialisasi] ||
                          m.spesialisasi}
                      </td>
                      <td className="px-5 py-3 text-xs ui-muted">
                        {m.user?.email || (
                          <span className="italic ui-muted">
                            Belum terhubung
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-center font-bold font-tech">
                        {m._count.transaksiServis}
                      </td>
                      <td className="px-5 py-3">
                        <select
                          aria-label={`Status mekanik ${m.namaMekanik}`}
                          value={m.status}
                          onChange={(e) =>
                            updateMekanikStatus(m, e.target.value)
                          }
                          className="min-h-[36px] px-2.5 py-1 ui-input text-xs font-semibold"
                        >
                          <option value="TERSEDIA">Tersedia</option>
                          <option value="SIBUK">Sibuk</option>
                          <option value="NONAKTIF">Nonaktif</option>
                        </select>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Edit profil mekanik ${m.namaMekanik}`}
                            onClick={() => {
                              setEditMek(m);
                              setEditMekForm({
                                namaMekanik: m.namaMekanik,
                                spesialisasi: m.spesialisasi,
                                noHp: m.noHp || "",
                                userId: m.user ? String(m.user.id) : "",
                              });
                            }}
                            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-muted ui-hover-accent"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus profil mekanik ${m.namaMekanik}`}
                            onClick={() =>
                              setDeleteTarget({
                                type: "mekanik",
                                id: m.id,
                                label: m.namaMekanik,
                              })
                            }
                            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-danger-text"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal Edit Staf & Reset Password */}
      <Modal
        open={!!editUser}
        onClose={() => setEditUser(null)}
        title="Edit Akun Staf & Reset Password"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={saveEditUser} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="eu-nama"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Nama Lengkap *
            </label>
            <input
              id="eu-nama"
              required
              value={editUserForm.namaLengkap}
              onChange={(e) =>
                setEditUserForm({ ...editUserForm, namaLengkap: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="eu-email"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Email *
            </label>
            <input
              id="eu-email"
              type="email"
              required
              value={editUserForm.email}
              onChange={(e) =>
                setEditUserForm({ ...editUserForm, email: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="eu-role"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Peran *
              </label>
              <select
                id="eu-role"
                value={editUserForm.roleId}
                onChange={(e) =>
                  setEditUserForm({ ...editUserForm, roleId: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {ROLE_LABELS[r.namaRole] || r.namaRole}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="eu-hp"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                No. HP
              </label>
              <input
                id="eu-hp"
                value={editUserForm.noHp}
                onChange={(e) =>
                  setEditUserForm({ ...editUserForm, noHp: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="eu-pass"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Reset Password Baru (kosongkan jika tidak diubah)
            </label>
            <div className="relative">
              <input
                id="eu-pass"
                type={showEditPass ? "text" : "password"}
                minLength={6}
                placeholder="Minimal 6 karakter"
                value={editUserForm.password}
                onChange={(e) =>
                  setEditUserForm({ ...editUserForm, password: e.target.value })
                }
                className="w-full min-h-[44px] pl-3.5 pr-11 py-2 ui-input text-sm"
              />
              <button
                type="button"
                onClick={() => setShowEditPass((v) => !v)}
                aria-label={showEditPass ? "Sembunyikan password" : "Lihat password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg ui-muted hover:opacity-80"
              >
                {showEditPass ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditUser(null)}
              className="min-h-[44px] px-4 py-2 ui-btn-soft text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="min-h-[44px] px-5 py-2 ui-btn-primary text-sm"
            >
              {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Edit Mekanik */}
      <Modal
        open={!!editMek}
        onClose={() => setEditMek(null)}
        title="Edit Profil Mekanik"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={saveEditMek} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="emk-nama"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Nama Mekanik *
            </label>
            <input
              id="emk-nama"
              required
              value={editMekForm.namaMekanik}
              onChange={(e) =>
                setEditMekForm({ ...editMekForm, namaMekanik: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="emk-spes"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Spesialisasi
              </label>
              <select
                id="emk-spes"
                value={editMekForm.spesialisasi}
                onChange={(e) =>
                  setEditMekForm({
                    ...editMekForm,
                    spesialisasi: e.target.value,
                  })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              >
                <option value="KEDUANYA">Mobil &amp; Motor</option>
                <option value="MOBIL">Mobil</option>
                <option value="MOTOR">Motor</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="emk-hp"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                No. HP
              </label>
              <input
                id="emk-hp"
                value={editMekForm.noHp}
                onChange={(e) =>
                  setEditMekForm({ ...editMekForm, noHp: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="emk-user"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Akun Login Terhubung
            </label>
            <select
              id="emk-user"
              value={editMekForm.userId}
              onChange={(e) =>
                setEditMekForm({ ...editMekForm, userId: e.target.value })
              }
              className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
            >
              <option value="">-- Tanpa Akun --</option>
              {users
                .filter(
                  (u) =>
                    u.role.namaRole === "MEKANIK" &&
                    (!linkedMekanikUserIds.has(u.id) ||
                      u.id === editMek?.user?.id)
                )
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.namaLengkap} ({u.email})
                  </option>
                ))}
            </select>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditMek(null)}
              className="min-h-[44px] px-4 py-2 ui-btn-soft text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="min-h-[44px] px-5 py-2 ui-btn-primary text-sm"
            >
              {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title={
          deleteTarget?.type === "user"
            ? "Hapus Akun Staf?"
            : "Hapus Profil Mekanik?"
        }
        description={`"${deleteTarget?.label}" akan dihapus permanen. Untuk akun yang sudah memiliki histori transaksi, lebih baik nonaktifkan statusnya.`}
        confirmLabel="Ya, Hapus"
        loading={deleting}
      />
    </div>
  );
}
