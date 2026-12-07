import React,{useState} from 'react';
import {Alert,Button,Chip,CircularProgress,IconButton,TextField} from '@mui/material';
import {Add,Translate,Logout,ReceiptLong,EditOutlined,DeleteOutline,Search} from '@mui/icons-material';
import brandLogo from '../logo/Red Digital Communication Emblem.png';
import {day,stamp,money,dateRange} from './reporting';
import './mobile.css';

export default function StaffMobile({user,lang,t,online,rows,filters,applied,loading,onLanguage,onSignout,onFilters,onApply,onPreset,onEdit,onDelete}){
 const [period,setPeriod]=useState('today');
 return <div className="staff-mobile">
  <header className="staff-mobile-header"><div className="staff-mobile-brand"><img src={brandLogo} alt="e-Waves DigiCare logo"/><div><b>e-Waves</b><span>DigiCare</span></div></div><div className="staff-mobile-tools"><IconButton aria-label={lang==='en'?'മലയാളം':'English'} onClick={onLanguage}><Translate/></IconButton><IconButton aria-label={t.signout} onClick={onSignout}><Logout/></IconButton></div></header>
  <main className="staff-mobile-content">
   {!online&&<Alert severity="warning">{t.offline}</Alert>}
   <section className="staff-mobile-heading"><div className="staff-mobile-identity"><span>{user.name[0].toUpperCase()}</span><div><b>{user.name}</b><small>{stamp(new Date()).split(',')[0]} · IST</small></div></div><h1>{t.entries}</h1><p>{t.staffhint}</p></section>
   <section className="mobile-filter-card"><h2><Search/>{t.filters}</h2><div className="mobile-periods">{['today','week','month'].map(key=><Button key={key} aria-pressed={period===key} className={period===key?'is-active':''} disabled={loading} onClick={()=>{setPeriod(key);onPreset(key);}}>{t[key]}</Button>)}</div>
    <div className="mobile-date-fields">{[['start',t.start],['end',t.end]].map(([key,label])=><TextField key={key} fullWidth type="date" label={label} value={filters[key]} slotProps={{inputLabel:{shrink:true}}} onChange={event=>{setPeriod('');onFilters({...filters,[key]:event.target.value});}}/>)}</div>
    <Button variant="outlined" fullWidth startIcon={<Search/>} disabled={loading} onClick={onApply}>{t.apply}</Button>
   </section>
   <section className="mobile-records"><div className="mobile-records-heading"><h2>{t.count}<span>{loading?'—':rows.length}</span></h2><p>{dateRange(applied)}</p></div>
    {loading?<div className="mobile-empty"><CircularProgress size={28}/></div>:!applied?<p className="mobile-empty">{t.apply}</p>:!rows.length?<div className="mobile-empty"><ReceiptLong/><p>{t.empty}</p></div>:rows.map(row=><article className="mobile-entry-card" key={row.id}>
     <div className="mobile-entry-heading"><h3>{row.description}</h3><strong>{money(row.amount)}</strong></div>
     <p className="mobile-entry-category">{t.category} · {row.category_id&&row.categoryName}</p>
     <time>{stamp(row.created_at)}</time>
     <div className="mobile-entry-bottom"><Chip size="small" label={t[row.payment]} color={row.payment==='Cash'?'success':'primary'} variant="outlined"/>{day(new Date(row.created_at))===day()&&<div><IconButton aria-label={`${t.edit}: ${row.description}`} onClick={()=>onEdit(row)}><EditOutlined/></IconButton><IconButton aria-label={`${t.delete}: ${row.description}`} color="secondary" onClick={()=>onDelete(row)}><DeleteOutline/></IconButton></div>}</div>
    </article>)}
   </section>
   <p className="mobile-shop-footer">e-Waves DigiCare · Pattambi</p>
  </main>
  <div className="staff-mobile-action"><Button variant="contained" fullWidth startIcon={<Add/>} onClick={()=>onEdit()}>{t.add}</Button></div>
 </div>;
}
