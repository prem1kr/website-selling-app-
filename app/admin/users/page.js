'use client';

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import FilterToolbar from '../../../components/FilterToolbar';
import {
  clearAdminToast,
  closeAdminUserEdit,
  fetchAdminUsers,
  openAdminUserEdit,
  setAdminFilterField,
  setAdminUserEditField,
  updateAdminUser,
} from '../../../lib/features/admin/adminSlice';

export default function AdminUsers() {
  const dispatch = useDispatch();
  const {
    users,
    usersError: error,
    usersFilter,
    usersStatus,
    updatingUserId,
    editingUserId,
    userEditForm,
    usersToast: toast,
  } = useSelector((state) => state.admin);
  const editing = users.find((user) => user.id === editingUserId);

  useEffect(() => {
    if (usersStatus === 'idle') dispatch(fetchAdminUsers());
  }, [dispatch, usersStatus]);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => dispatch(clearAdminToast()), 2200);
    return () => window.clearTimeout(timeout);
  }, [dispatch, toast]);

  function updateUser(event) {
    event.preventDefault();
    const changes = { ...userEditForm };
    if (changes.role === 'admin') delete changes.role;
    dispatch(updateAdminUser({ userId: editingUserId, changes }));
  }

  const activeUsers = users.filter((user) => user.isActive);
  const setEditField = (field) => (event) => {
    dispatch(setAdminUserEditField({ field, value: event.target.value }));
  };

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>USER MANAGEMENT</p><h1>Marketplace users</h1></div></header>
      <section className="metric-grid"><article><p>Total users</p><h2>{users.length}</h2><span>Registered accounts</span></article><article><p>Active users</p><h2>{activeUsers.length}</h2><span>Enabled accounts</span></article><article><p>Suspended</p><h2>{users.length - activeUsers.length}</h2><span>Access disabled</span></article><article><p>Sellers</p><h2>{users.filter((user) => user.role === 'seller').length}</h2><span>Seller accounts</span></article></section>
      {error && <p className="empty-state" role="alert">{error}</p>}
      <section className="panel management-table">
        <FilterToolbar
          placeholder="Search users..."
          rowSelector=".admin-user-row"
          searchLabel="Search users"
          options={['buyer', 'seller', 'admin']}
          optionLabel="All roles"
          query={usersFilter.query}
          filter={usersFilter.filter}
          onQueryChange={(value) => dispatch(setAdminFilterField({ group: 'usersFilter', field: 'query', value }))}
          onFilterChange={(value) => dispatch(setAdminFilterField({ group: 'usersFilter', field: 'filter', value }))}
          refreshKey={users}
        />
        <div className="admin-user-head"><span>User</span><span>Role</span><span>Phone</span><span>Joined</span><span>Status</span><span>Actions</span></div>
        {users.map((user) => <div className="admin-user-row" key={user.id}><span className="product-name"><i className="row-avatar">{user.profileImage&&<img src={user.profileImage} alt="" onError={(event) => { event.currentTarget.style.display = 'none'; }} />}{user.name?.[0]?.toUpperCase() || 'U'}</i><b>{user.name}<small>{user.email}</small></b></span><span>{user.role}</span><span>{user.phone || '—'}</span><span>{new Date(user.createdAt).toLocaleDateString()}</span><span className={user.role === 'seller' && !user.sellerApproved ? 'status review' : user.isActive ? 'status' : 'status suspended'}>{user.role === 'seller' && !user.sellerApproved ? 'Approval pending' : user.isActive ? 'Active' : 'Suspended'}</span><span className="row-actions"><button onClick={() => dispatch(openAdminUserEdit(user))}>Edit</button>{user.role === 'seller' && !user.sellerApproved&&<button disabled={updatingUserId === user.id} onClick={() => dispatch(updateAdminUser({ userId: user.id, changes: { sellerApproved: true } }))}>{updatingUserId === user.id ? 'Saving…' : 'Approve'}</button>}<button className="delete-action" disabled={updatingUserId === user.id} onClick={() => dispatch(updateAdminUser({ userId: user.id, changes: { isActive: !user.isActive } }))}>{updatingUserId === user.id ? 'Saving…' : user.isActive ? 'Suspend' : 'Activate'}</button></span></div>)}
        {usersStatus === 'loading' && <p className="empty-state">Loading users…</p>}
        {usersStatus === 'succeeded' && users.length === 0 && <p className="empty-state">No users have registered yet.</p>}
      </section>

      {editing && userEditForm && <div className="modal-backdrop"><form className="edit-modal" onSubmit={updateUser} role="dialog" aria-modal="true"><div className="edit-modal-header"><div><p>ACCOUNT PROFILE</p><h2>Edit {editing.name}</h2></div><button type="button" onClick={() => dispatch(closeAdminUserEdit())}>×</button></div><div className="edit-modal-fields"><label>Full name<input name="name" value={userEditForm.name} onChange={setEditField('name')} required /></label><label>Email address<input name="email" type="email" value={userEditForm.email} onChange={setEditField('email')} required /></label><label>Phone number<input name="phone" value={userEditForm.phone} onChange={setEditField('phone')} /></label><label>Role<select name="role" value={userEditForm.role} onChange={setEditField('role')}><option value="buyer">Buyer</option><option value="seller">Seller</option>{userEditForm.role === 'admin' && <option value="admin">Administrator</option>}</select></label></div><div className="edit-modal-actions"><button type="button" className="secondary-action" onClick={() => dispatch(closeAdminUserEdit())}>Cancel</button><button type="submit" className="primary-action" disabled={updatingUserId === editingUserId}>{updatingUserId === editingUserId ? 'Saving…' : 'Save user'}</button></div></form></div>}
      {toast && <div className="profile-toast">✓ {toast}</div>}
    </section>
  );
}
