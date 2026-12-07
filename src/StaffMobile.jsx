import React,{useState} from 'react';
import {Alert,Button,Chip,CircularProgress,IconButton,TextField} from '@mui/material';
import {Add,Translate,Logout,ReceiptLong,EditOutlined,DeleteOutline,Search,FilterAltOutlined,CalendarMonthOutlined,AssignmentOutlined,KeyboardArrowDown} from '@mui/icons-material';
import brandLogo from '../logo/Red Digital Communication Emblem.png';
import {day,stamp,money,dateRange} from './reporting';
import './mobile.css';

export default function StaffMobile({user,lang,t,online,rows,filters,applied,loading,onLanguage,onSignout,onFilters,onApply,onPreset,onEdit,onDelete}){
 const [period,setPeriod]=useState('today');
 return <div className="staff-mobile">
  <svg className="staff-header-waves" viewBox="0 0 850 360" preserveAspectRatio="none" aria-hidden="true"><path d="M0 120C240 210 420 25 850 110V360H0Z" fill="#0767e8"/><path d="M0 205C260 265 520 75 850 145V360H0Z" fill="#3e9cff" opacity=".6"/><path d="M0 255C320 135 430 370 850 230V360H0Z" fill="#b4dbff" opacity=".7"/></svg>
  <header className="staff-mobile-header"><div className="staff-mobile-brand"><img src={brandLogo} alt="e-Waves DigiCare logo"/><div><b>e-Waves</b><span>DigiCare</span></div></div><div className="staff-mobile-tools"><Button className="staff-language" aria-label={lang==='en'?'മലയാളം':'English'} startIcon={<Translate/>} endIcon={<KeyboardArrowDown/>} onClick={onLanguage}>{lang==='en'?'മലയാളം':'English'}</Button><IconButton aria-label={t.signout} onClick={onSignout}><Logout/></IconButton></div></header>
  <main className="staff-mobile-content">
   {!online&&<Alert severity="warning">{t.offline}</Alert>}
   <section className="staff-mobile-heading"><div className="staff-mobile-identity"><span>{user.name[0].toUpperCase()}</span><div><b>{user.name}</b><small><CalendarMonthOutlined/>{stamp(new Date()).split(',')[0]} · IST</small></div></div><div className="staff-title-row"><span className="staff-title-icon"><AssignmentOutlined/></span><div><h1>{t.entries}</h1><p>{t.staffhint}</p></div></div></section>
   <section className="mobile-filter-card"><h2><FilterAltOutlined/>{t.filters}</h2><div className="mobile-periods">{['today','week','month'].map(key=><Button key={key} aria-pressed={period===key} className={period===key?'is-active':''} disabled={loading} onClick={()=>{setPeriod(key);onPreset(key);}}>{t[key]}</Button>)}</div>
    <div className="mobile-date-fields">{[['start',t.start],['end',t.end]].map(([key,label])=><TextField key={key} fullWidth type="date" label={label} value={filters[key]} slotProps={{inputLabel:{shrink:true}}} onChange={event=>{setPeriod('');onFilters({...filters,[key]:event.target.value});}}/>)}</div>
    <Button variant="contained" fullWidth startIcon={<Search/>} disabled={loading} onClick={onApply}>{t.apply}</Button>
   </section>
   <section className="mobile-records"><div className="mobile-records-heading"><h2>{t.count}<span>{loading?'—':rows.length}</span></h2><p>{dateRange(applied)}</p></div>
    {loading?<div className="mobile-empty"><CircularProgress size={28}/></div>:!applied?<p className="mobile-empty">{t.apply}</p>:!rows.length?<div className="mobile-empty staff-empty-state"><div className="staff-empty-art" aria-hidden="true"><AssignmentOutlined/><span/><i/></div><h3>{lang==='ml'?'എൻട്രികളൊന്നും കണ്ടെത്തിയില്ല':'No entries found'}</h3><p>{t.empty}</p></div>:rows.map(row=><article className="mobile-entry-card" key={row.id}>
     <div className="mobile-entry-heading"><h3>{row.description}</h3><strong>{money(row.amount)}</strong></div>
     <p className="mobile-entry-category">{t.category} · {row.category_id&&row.categoryName}</p>
     <time>{stamp(row.created_at)}</time>
     <div className="mobile-entry-bottom"><Chip size="small" label={t[row.payment]} color={row.payment==='Cash'?'success':'primary'} variant="outlined"/>{day(new Date(row.created_at))===day()&&<div><IconButton aria-label={`${t.edit}: ${row.description}`} onClick={()=>onEdit(row)}><EditOutlined/></IconButton><IconButton aria-label={`${t.delete}: ${row.description}`} color="secondary" onClick={()=>onDelete(row)}><DeleteOutline/></IconButton></div>}</div>
    </article>)}
   </section>
  </main>
  <div className="staff-mobile-action"><Button variant="contained" fullWidth startIcon={<Add/>} onClick={()=>onEdit()}>{t.add}</Button></div>
 </div>;
}
