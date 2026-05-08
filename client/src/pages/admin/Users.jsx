import React, { useContext, useEffect, useState, useCallback } from 'react';
import API from '../../api';
import { AuthContext } from '../../components/AuthProvider';

const ROLE_OPTIONS_ALL = [
    { value: 'USER', label: 'User' },
    { value: 'ADMIN', label: 'Admin' },
    { value: 'SUPER_ADMIN', label: 'Super admin' },
];

const ROLE_OPTIONS_ADMIN = [
    { value: 'USER', label: 'User' },
    { value: 'ADMIN', label: 'Admin' },
];

function roleBadgeClass(role) {
    if (role === 'SUPER_ADMIN') return 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300';
    if (role === 'ADMIN') return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300';
    return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
}

const Users = () => {
    const { user: currentUser } = useContext(AuthContext);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [savingId, setSavingId] = useState(null);
    const [error, setError] = useState('');
    const [pendingRoles, setPendingRoles] = useState({});
    const [createForm, setCreateForm] = useState({ email: '', password: '', role: 'ADMIN' });
    const [creating, setCreating] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    const fetchUsers = useCallback(async () => {
        setError('');
        setLoading(true);
        try {
            const res = await API.get('/api/users');
            setUsers(Array.isArray(res.data) ? res.data : []);
            setPendingRoles({});
        } catch (e) {
            console.error(e);
            setError(e.response?.data?.message || 'Failed to load users.');
            setUsers([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const createRoleOptions = () => {
        if (currentUser?.role === 'SUPER_ADMIN') return ROLE_OPTIONS_ALL;
        return ROLE_OPTIONS_ADMIN;
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        setError('');
        setCreating(true);
        try {
            await API.post('/api/users', {
                email: createForm.email,
                password: createForm.password,
                role: createForm.role,
            });
            setCreateForm({ email: '', password: '', role: 'ADMIN' });
            await fetchUsers();
        } catch (e2) {
            console.error(e2);
            setError(e2.response?.data?.message || 'Could not create user.');
        } finally {
            setCreating(false);
        }
    };

    const optionsForRow = (row) => {
        if (currentUser?.role === 'SUPER_ADMIN') return ROLE_OPTIONS_ALL;
        return ROLE_OPTIONS_ADMIN;
    };

    const canEditRole = (row) => {
        if (!currentUser) return false;
        if (Number(row.id) === Number(currentUser.id)) return false;
        if (row.role === 'SUPER_ADMIN' && currentUser.role !== 'SUPER_ADMIN') return false;
        return true;
    };

    const canDeleteUser = (row) => {
        if (!currentUser) return false;
        if (Number(row.id) === Number(currentUser.id)) return false;
        if (row.role === 'SUPER_ADMIN' && currentUser.role !== 'SUPER_ADMIN') return false;
        return true;
    };

    const displayRole = (row) => pendingRoles[row.id] ?? row.role;

    const setRowPending = (id, role) => {
        setPendingRoles((prev) => ({ ...prev, [id]: role }));
    };

    const applyRole = async (row, nextRole) => {
        if (nextRole === row.role) {
            setPendingRoles((prev) => {
                const next = { ...prev };
                delete next[row.id];
                return next;
            });
            return;
        }
        setSavingId(row.id);
        setError('');
        try {
            await API.patch(`/api/users/${row.id}`, { role: nextRole });
            setUsers((prev) =>
                prev.map((u) => (u.id === row.id ? { ...u, role: nextRole } : u))
            );
            setPendingRoles((prev) => {
                const next = { ...prev };
                delete next[row.id];
                return next;
            });
        } catch (e) {
            console.error(e);
            setError(e.response?.data?.message || 'Could not update role.');
            setRowPending(row.id, row.role);
        } finally {
            setSavingId(null);
        }
    };

    const deleteUser = async (row) => {
        if (!canDeleteUser(row)) return;
        const ok = window.confirm(`Delete user "${row.email}"? This cannot be undone.`);
        if (!ok) return;

        setDeletingId(row.id);
        setError('');
        try {
            await API.delete(`/api/users/${row.id}`);
            setUsers((prev) => prev.filter((u) => u.id !== row.id));
        } catch (e) {
            console.error(e);
            setError(e.response?.data?.message || 'Could not delete user.');
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                <div>
                    <h2 className="text-xl font-bold dark:text-white">User management</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        View accounts and assign roles. Users keep their current session until they sign in again.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => fetchUsers()}
                    disabled={loading}
                    className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50 w-fit"
                >
                    Refresh
                </button>
            </div>

            <div className="rounded-lg border dark:border-gray-800 bg-white dark:bg-[#111] p-4">
                <div>
                    <h3 className="text-sm font-semibold dark:text-white">Create admin/user</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Default admin is seeded in the database. Use this form to create additional admin accounts.
                    </p>
                </div>

                <form onSubmit={handleCreate} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                        type="email"
                        required
                        placeholder="email@example.com"
                        value={createForm.email}
                        onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-[#0B0B0A] text-gray-900 dark:text-white text-sm"
                    />
                    <input
                        type="password"
                        required
                        placeholder="password"
                        value={createForm.password}
                        onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-[#0B0B0A] text-gray-900 dark:text-white text-sm"
                    />
                    <div className="flex gap-3">
                        <select
                            value={createForm.role}
                            onChange={(e) => setCreateForm((p) => ({ ...p, role: e.target.value }))}
                            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-[#0B0B0A] text-gray-900 dark:text-white text-sm"
                        >
                            {createRoleOptions().map((o) => (
                                <option key={o.value} value={o.value}>
                                    {o.label}
                                </option>
                            ))}
                        </select>
                        <button
                            type="submit"
                            disabled={creating}
                            className="px-4 py-2 rounded-md bg-indigo-600 text-white text-sm font-semibold disabled:opacity-60"
                        >
                            {creating ? 'Creating…' : 'Create'}
                        </button>
                    </div>
                </form>
            </div>

            {error && (
                <div className="p-3 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-sm">
                    {error}
                </div>
            )}

            {loading ? (
                <p className="text-gray-500 dark:text-gray-400 text-sm py-8 text-center">Loading users…</p>
            ) : (
                <div className="overflow-x-auto rounded-lg border dark:border-gray-800">
                    <table className="w-full text-left text-sm dark:text-gray-200">
                        <thead>
                            <tr className="border-b dark:border-gray-800 bg-gray-50 dark:bg-[#111]">
                                <th className="p-3 font-semibold">Email</th>
                                <th className="p-3 font-semibold">Role</th>
                                <th className="p-3 font-semibold hidden sm:table-cell">Joined</th>
                                <th className="p-3 font-semibold w-[1%]">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((row) => {
                                const isSelf = Number(currentUser?.id) === Number(row.id);
                                const editable = canEditRole(row);
                                const opts = optionsForRow(row);
                                const value = displayRole(row);
                                const canDelete = canDeleteUser(row);

                                return (
                                    <tr key={row.id} className="border-b dark:border-gray-800 align-middle">
                                        <td className="p-3">
                                            <div className="font-medium break-all">{row.email}</div>
                                            {isSelf && (
                                                <span className="inline-block mt-1 text-[10px] uppercase font-bold tracking-wide text-emerald-600 dark:text-emerald-400">
                                                    You
                                                </span>
                                            )}
                                        </td>
                                        <td className="p-3">
                                            {editable ? (
                                                <select
                                                    className="border rounded-md px-2 py-1.5 text-sm dark:bg-[#0B1730] dark:border-gray-700 dark:text-white max-w-full min-w-[8rem]"
                                                    value={value}
                                                    disabled={savingId === row.id}
                                                    onChange={(e) => {
                                                        const next = e.target.value;
                                                        setRowPending(row.id, next);
                                                        applyRole(row, next);
                                                    }}
                                                >
                                                    {opts.map((o) => (
                                                        <option key={o.value} value={o.value}>
                                                            {o.label}
                                                        </option>
                                                    ))}
                                                </select>
                                            ) : (
                                                <span
                                                    className={`inline-flex px-2 py-1 text-[10px] uppercase font-bold tracking-wider rounded ${roleBadgeClass(row.role)}`}
                                                >
                                                    {row.role === 'SUPER_ADMIN'
                                                        ? 'Super admin'
                                                        : row.role === 'ADMIN'
                                                          ? 'Admin'
                                                          : 'User'}
                                                </span>
                                            )}
                                        </td>
                                        <td className="p-3 hidden sm:table-cell text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                            {row.createdAt
                                                ? new Date(row.createdAt).toLocaleDateString(undefined, {
                                                      year: 'numeric',
                                                      month: 'short',
                                                      day: 'numeric',
                                                  })
                                                : '—'}
                                        </td>
                                        <td className="p-3 text-gray-400 text-xs whitespace-nowrap">
                                            <div className="flex items-center gap-3 justify-end">
                                                {(savingId === row.id || deletingId === row.id) && (
                                                    <span>{savingId === row.id ? 'Saving…' : 'Deleting…'}</span>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => deleteUser(row)}
                                                    disabled={!canDelete || deletingId === row.id}
                                                    className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline disabled:opacity-40 disabled:no-underline"
                                                    title={
                                                        !canDelete
                                                            ? isSelf
                                                                ? 'You cannot delete your own account.'
                                                                : 'Not allowed.'
                                                            : 'Delete user'
                                                    }
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                            {users.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="p-8 text-center text-gray-500">
                                        No users found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            <p className="text-xs text-gray-500 dark:text-gray-500">
                Super admins can assign any role. Admins can switch users between User and Admin only. Super admin
                accounts can only be edited by a super admin.
            </p>
        </div>
    );
};

export default Users;
