'use client';

import { useEffect, useState } from 'react';
import FilterToolbar from '../../../components/FilterToolbar';

export default function AdminUsers() {
  const [users,setUsers]=useState([]);
  const [editing,setEditing]=useState(null);
  const [error,setError]=useState('');
  const [toast,setToast]=useState('');

  async function loadUsers(){
    const response=await fetch('/api/admin/users');
    const result=await response.json();
    if(!response.ok)throw new Error(result.error||'Unable to load users.');
    setUsers(result.data);
  }

  useEffect(()=>{loadUsers().catch(loadError=>setError(loadError.message||'Unable to load users.'));},[]);

  async function updateUser(event){
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    try{
      const response=await fetch('/api/admin/users',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:editing.id,name:form.get('name'),email:form.get('email'),phone:form.get('phone'),role:form.get('role')})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to update user.');
      setUsers(current=>current.map(user=>user.id===editing.id?result.user:user));
      setEditing(null);setError('');setToast('User updated');setTimeout(()=>setToast(''),2200);
    }catch(updateError){setError(updateError.message||'Unable to update user.');}
  }

  async function toggleActive(user){
    try{
      const response=await fetch('/api/admin/users',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:user.id,isActive:!user.isActive})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to update user.');
      setUsers(current=>current.map(item=>item.id===user.id?result.user:item));
    }catch(updateError){setError(updateError.message||'Unable to update user.');}
  }

  const activeUsers=users.filter(user=>user.isActive);
  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>USER MANAGEMENT</p><h1>Marketplace users</h1></div></header>
      <section className="metric-grid"><article><p>Total users</p><h2>{users.length}</h2><span>Registered accounts</span></article><article><p>Active users</p><h2>{activeUsers.length}</h2><span>Enabled accounts</span></article><article><p>Suspended</p><h2>{users.length-activeUsers.length}</h2><span>Access disabled</span></article><article><p>Sellers</p><h2>{users.filter(user=>user.role==='seller').length}</h2><span>Seller accounts</span></article></section>
      {error&&<p className="empty-state" role="alert">{error}</p>}
      <section className="panel management-table">
        <FilterToolbar placeholder="Search users..." rowSelector=".admin-user-row" searchLabel="Search users" options={["buyer","seller","admin"]} optionLabel="All roles" />
        <div className="admin-user-head"><span>User</span><span>Role</span><span>Phone</span><span>Joined</span><span>Status</span><span>Actions</span></div>
        {users.map(user=><div className="admin-user-row" key={user.id}><span className="product-name"><i className="row-avatar">{user.name[0]}</i><b>{user.name}<small>{user.email}</small></b></span><span>{user.role}</span><span>{user.phone||'—'}</span><span>{new Date(user.createdAt).toLocaleDateString()}</span><span className={user.isActive?'status':'status suspended'}>{user.isActive?'Active':'Suspended'}</span><span className="row-actions"><button onClick={()=>setEditing(user)}>Edit</button><button className="delete-action" onClick={()=>toggleActive(user)}>{user.isActive?'Suspend':'Activate'}</button></span></div>)}
        {!error&&users.length===0&&<p className="empty-state">No users have registered yet.</p>}
      </section>

      {editing&&<div className="modal-backdrop"><form className="edit-modal" onSubmit={updateUser} role="dialog" aria-modal="true"><div className="edit-modal-header"><div><p>ACCOUNT PROFILE</p><h2>Edit {editing.name}</h2></div><button type="button" onClick={()=>setEditing(null)}>×</button></div><div className="edit-modal-fields"><label>Full name<input name="name" defaultValue={editing.name} required /></label><label>Email address<input name="email" type="email" defaultValue={editing.email} required /></label><label>Phone number<input name="phone" defaultValue={editing.phone||''} /></label><label>Role<select name="role" defaultValue={editing.role}><option value="buyer">Buyer</option><option value="seller">Seller</option></select></label></div><div className="edit-modal-actions"><button type="button" className="secondary-action" onClick={()=>setEditing(null)}>Cancel</button><button type="submit" className="primary-action">Save user</button></div></form></div>}
      {toast&&<div className="profile-toast">✓ {toast}</div>}
    </section>
  );
}
