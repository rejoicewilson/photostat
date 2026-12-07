import React, {useState} from 'react';
import {Alert, Button, Chip, CircularProgress, Drawer, IconButton, MenuItem, TextField} from '@mui/material';
import Menu from '@mui/icons-material/Menu';
import Close from '@mui/icons-material/Close';
import BarChartRounded from '@mui/icons-material/BarChartRounded';
import PeopleOutlineRounded from '@mui/icons-material/PeopleOutlineRounded';
import CategoryOutlined from '@mui/icons-material/CategoryOutlined';
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import HistoryRounded from '@mui/icons-material/HistoryRounded';
import LogoutRounded from '@mui/icons-material/LogoutRounded';
import TranslateRounded from '@mui/icons-material/TranslateRounded';
import FilterAltOutlined from '@mui/icons-material/FilterAltOutlined';
import FileDownloadOutlined from '@mui/icons-material/FileDownloadOutlined';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import SearchRounded from '@mui/icons-material/SearchRounded';
import AccountBalanceWalletOutlined from '@mui/icons-material/AccountBalanceWalletOutlined';
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined';
import CreditCardRounded from '@mui/icons-material/CreditCardRounded';
import PersonOutlineRounded from '@mui/icons-material/PersonOutlineRounded';
import EditOutlined from '@mui/icons-material/EditOutlined';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import AddRounded from '@mui/icons-material/AddRounded';
import KeyRounded from '@mui/icons-material/KeyRounded';
import brandLogo from '../logo/Red Digital Communication Emblem.png';
import {stamp, money, sum, group, dateRange} from './reporting';
import './admin.css';

const chartColors = ['#8439ff', '#087bff', '#12ae79', '#ff9b3d', '#ed4b81', '#23b8cf'];

export default function AdminWorkspace({
  user, lang, t, tab, rows, cats, staff, activity, offset, filters, applied,
  loading, busy, online, catName, staffName, onTab, onLanguage, onSignout,
  onFilters, onApply, onPreset, onPdf, onEdit, onDelete, onDialog,
  onToggleStaff, onToggleCategory, onActivity,
}) {
  const [drawer, setDrawer] = useState(false);
  const [period, setPeriod] = useState('today');
  const total = sum(rows);
  const categoryTotals = group(rows, 'category_id');
  const tabs = [
    ['reports', t.reports, BarChartRounded], ['staff', t.staff, PeopleOutlineRounded],
    ['categories', t.categories, CategoryOutlined], ['entries', t.count, ReceiptLongOutlined],
    ['activity', t.history, HistoryRounded],
  ];
  const pageTitle = tab === 'entries' ? t.count : t[tab];
  const PageIcon = tabs.find(([key]) => key === tab)?.[2] || BarChartRounded;
  const pct = amount => total > 0 ? Math.round(amount / total * 100) : 0;
  let cursor = 0;
  const segments = categoryTotals.map((item, i) => {
    const start = cursor;
    cursor += total > 0 ? item.total / total * 100 : 0;
    return `${chartColors[i % chartColors.length]} ${start}% ${cursor}%`;
  });

  function navigate(key) {
    onTab(key);
    setDrawer(false);
  }

  function updateFilter(key, value) {
    setPeriod('');
    onFilters({...filters, [key]: value});
  }

  function filterSelect(label, key, Icon, options) {
    return <TextField className="admin-select" select fullWidth size="small" label={label}
      value={filters[key]} onChange={event => updateFilter(key, event.target.value)}
      slotProps={{inputLabel:{shrink:true}, select:{displayEmpty:true}, input:{startAdornment:<Icon className="admin-field-icon"/>}}}>
      <MenuItem value="">{t.all}</MenuItem>
      {options.map(([id, name]) => <MenuItem key={id} value={id}>{name}</MenuItem>)}
    </TextField>;
  }

  const navigation = <nav className="admin-navigation" aria-label={lang === 'ml' ? 'അഡ്മിൻ മെനു' : 'Admin navigation'}>
    {tabs.map(([key, label, Icon]) => <button key={key} className={tab === key ? 'is-active' : ''}
      aria-current={tab === key ? 'page' : undefined} onClick={() => navigate(key)}><Icon/><span>{label}</span></button>)}
  </nav>;

  const actionNames = lang === 'ml'
    ? {insert:'ചേർത്തു', update:'തിരുത്തി', delete:'നീക്കം ചെയ്തു', entries:t.count, profiles:t.staff, categories:t.categories}
    : {insert:'Created', update:'Updated', delete:'Deleted', entries:'Entry', profiles:'Staff account', categories:'Category'};

  function snapshot(value) {
    const labels = {description:t.description, amount:t.amount, payment:t.payment, category_id:t.category,
      staff_id:t.person, name:t.name, name_ml:t.malayalam, username:t.username, active:t.active};
    return value ? <dl>{Object.entries(value).filter(([key]) => labels[key]).map(([key, val]) => <div key={key}>
      <dt>{labels[key]}</dt><dd>{key === 'category_id' ? catName(val) : key === 'staff_id' ? staffName(val)
        : key === 'amount' ? money(val) : key === 'active' ? (val ? t.active : t.inactive)
        : key === 'payment' ? t[val] : String(val ?? '—')}</dd>
    </div>)}</dl> : <p className="admin-muted">—</p>;
  }

  return <div className={`admin-app${lang === 'ml' ? ' admin-malayalam' : ''}`}>
    <header className="admin-topbar">
      <IconButton className="admin-menu-toggle" aria-label={lang === 'ml' ? 'മെനു തുറക്കുക' : 'Open menu'}
        onClick={() => setDrawer(true)}><Menu/></IconButton>
      <div className="admin-brand"><img src={brandLogo} alt="e-Waves DigiCare logo"/><div><strong>e-Waves</strong><span>DigiCare</span></div></div>
      <div className="admin-top-actions">
        <Button className="admin-language" onClick={onLanguage} startIcon={<TranslateRounded/>}
          aria-label={lang === 'en' ? 'മലയാളം' : 'English'}><span>{lang === 'en' ? 'മലയാളം' : 'English'}</span></Button>
        <div className="admin-user-avatar" title={user.name}>{user.name[0].toUpperCase()}</div>
        <IconButton className="admin-top-signout" aria-label={t.signout} onClick={onSignout}><LogoutRounded/></IconButton>
      </div>
    </header>

    <aside className="admin-sidebar">
      <p className="admin-nav-caption">{lang === 'ml' ? 'ഷോപ്പ് മാനേജ്മെന്റ്' : 'SHOP MANAGEMENT'}</p>
      {navigation}
      <div className="admin-sidebar-user"><div className="admin-user-avatar">{user.name[0].toUpperCase()}</div>
        <div><b>{user.name}</b><small>{lang === 'ml' ? 'അഡ്മിനിസ്ട്രേറ്റർ' : 'Administrator'}</small></div></div>
    </aside>

    <Drawer open={drawer} onClose={() => setDrawer(false)} slotProps={{paper:{className:'admin-drawer', 'aria-label':lang === 'ml' ? 'മെനു' : 'Menu'}}}>
        <div className="admin-drawer-heading"><b>e-Waves DigiCare</b><IconButton autoFocus aria-label={t.cancel} onClick={() => setDrawer(false)}><Close/></IconButton></div>
        {navigation}<Button startIcon={<LogoutRounded/>} onClick={onSignout}>{t.signout}</Button>
    </Drawer>

    <div className="admin-body">
      <section className="admin-hero">
        <div className="admin-hero-inner"><div className="admin-eyebrow">E-WAVES DIGICARE</div>
          <div className="admin-hero-row"><div className="admin-page-title"><span className="admin-page-icon"><PageIcon/></span>
            <div><h1>{pageTitle}</h1><p>{tab === 'reports' || tab === 'entries' ? t.adminhint : lang === 'ml' ? 'നിങ്ങളുടെ ഷോപ്പ് എളുപ്പത്തിൽ നിയന്ത്രിക്കൂ.' : 'Keep your shop organised, all in one place.'}</p></div></div>
            <div className="admin-date"><CalendarMonthOutlined/>{new Date().toLocaleDateString('en-IN', {timeZone:'Asia/Kolkata', day:'numeric', month:'short', year:'numeric'})}</div>
          </div>
        </div>
      </section>

      <main className="admin-content">
        {!online && <Alert severity="warning">{t.offline}</Alert>}
        {(tab === 'reports' || tab === 'entries') && <>
          <section className="admin-panel admin-filters">
            <div className="admin-section-heading"><h2><FilterAltOutlined/>{t.filters}</h2>
              <Button className="admin-pdf" variant="contained" startIcon={<FileDownloadOutlined/>}
                disabled={busy || loading || !applied} onClick={onPdf}>{t.pdf}</Button></div>
            <div className="admin-periods">{['today','week','month'].map(key => <Button key={key}
              className={period === key ? 'is-active' : ''} aria-pressed={period === key}
              disabled={loading} onClick={() => {setPeriod(key); onPreset(key);}}>{t[key]}</Button>)}</div>
            <div className="admin-filter-fields">
              <TextField className="admin-filter-date" fullWidth type="date" label={t.start} value={filters.start}
                slotProps={{inputLabel:{shrink:true}}} onChange={event => updateFilter('start', event.target.value)}/>
              <TextField className="admin-filter-date" fullWidth type="date" label={t.end} value={filters.end}
                slotProps={{inputLabel:{shrink:true}}} onChange={event => updateFilter('end', event.target.value)}/>
              {filterSelect(t.person, 'staff_id', PersonOutlineRounded, staff.filter(person => person.role === 'staff').map(person => [person.id, person.name]))}
              {filterSelect(t.category, 'category_id', CategoryOutlined, cats.map(category => [category.id, catName(category.id)]))}
              {filterSelect(t.payment, 'payment', CreditCardRounded, [['Cash',t.Cash], ['UPI',t.UPI]])}
              <Button className="admin-apply" variant="contained" startIcon={<SearchRounded/>} disabled={loading} onClick={() => onApply(filters)}>{loading ? t.loading : t.apply}</Button>
            </div>
          </section>

          {tab === 'reports' && applied && <div className={loading ? 'admin-results is-loading' : 'admin-results'} aria-busy={loading}>
            <div className="admin-stats">
              {[[t.total,total,'blue',AccountBalanceWalletOutlined], [t.Cash,sum(rows.filter(row => row.payment === 'Cash')),'green',PaymentsOutlined],
                [t.UPI,sum(rows.filter(row => row.payment === 'UPI')),'red',CreditCardRounded], [t.count,rows.length,'purple',ReceiptLongOutlined]]
                .map(([label,value,color,Icon], index) => <section className={`admin-stat ${color}`} key={color}>
                  <span className="admin-stat-icon"><Icon/></span><div><h2>{label}</h2><strong>{index === 3 ? value : money(value)}</strong><small>{dateRange(applied)}</small></div>
                </section>)}
            </div>
            <div className="admin-breakdowns">
              {[[t.staffsummary,'staff_id',staffName,PeopleOutlineRounded], [t.categorysummary,'category_id',catName,CategoryOutlined]].map(([label,key,namer,Icon]) =>
                <section className={`admin-panel admin-breakdown ${key}`} key={key}><div className="admin-section-heading"><h2><Icon/>{label}</h2></div>
                  {group(rows,key).length ? group(rows,key).map(item => <div className="admin-breakdown-item" key={item.id}>
                    <div><span>{namer(item.id)}</span><b>{money(item.total)}</b></div>
                    <div className="admin-progress-row"><div className="admin-progress-track"><span style={{width:`${Math.min(100, pct(item.total))}%`}}/></div><span>{pct(item.total)}%</span></div>
                  </div>) : <p className="admin-empty-copy">{t.empty}</p>}
                </section>)}
            </div>
            <section className="admin-panel admin-chart-panel" aria-label={t.categorysummary}>
              <div className="admin-donut" role="img" aria-label={`${t.total}: ${money(total)}`}
                style={{background:total ? `conic-gradient(${segments.join(',')})` : '#e7ecf5'}}>
                <div><strong>{money(total)}</strong><span>{t.total}</span></div>
              </div>
              <div className="admin-chart-legend">{categoryTotals.length ? categoryTotals.map((item,i) => <div key={item.id}>
                <span className="admin-legend-dot" style={{background:chartColors[i % chartColors.length]}}/><span>{catName(item.id)}</span><b>{money(item.total)} <small>({pct(item.total)}%)</small></b>
              </div>) : <p className="admin-empty-copy">{t.empty}</p>}</div>
            </section>
          </div>}

          <section className="admin-panel admin-entries"><div className="admin-section-heading"><h2><ReceiptLongOutlined/>{t.count}</h2><span className="admin-range">{dateRange(applied)}</span></div>
            {loading ? <div className="admin-empty"><CircularProgress size={30}/></div> : !applied ? <p className="admin-empty">{t.apply}</p>
              : rows.length ? <div className="admin-entry-list">{rows.map(row => <article className="admin-entry" key={row.id}>
                <div className="admin-entry-info"><h3>{row.description}</h3><p>{staffName(row.staff_id)} <span>·</span> {catName(row.category_id)}</p><time>{stamp(row.created_at)}</time></div>
                <Chip className={`admin-payment ${row.payment.toLowerCase()}`} size="small" label={t[row.payment]} variant="outlined"/>
                <strong className="admin-entry-amount">{money(row.amount)}</strong>
                <div className="admin-entry-actions"><IconButton aria-label={`${t.edit}: ${row.description}`} title={t.edit} onClick={() => onEdit(row)}><EditOutlined/></IconButton>
                  <IconButton aria-label={`${t.delete}: ${row.description}`} title={t.delete} color="secondary" onClick={() => onDelete(row)}><DeleteOutlineRounded/></IconButton></div>
              </article>)}</div> : <div className="admin-empty"><ReceiptLongOutlined/><p>{t.empty}</p></div>}
          </section>
        </>}

        {tab === 'staff' && <section className="admin-panel"><div className="admin-section-heading"><h2><PeopleOutlineRounded/>{t.staff}</h2>
          <Button variant="contained" startIcon={<AddRounded/>} onClick={() => onDialog('staff', {username:'', name:'', password:''})}>{t.newstaff}</Button></div>
          <div className="admin-staff-grid">{staff.filter(person => person.role === 'staff').map(person => <article className="admin-person-card" key={person.id}>
            <div className="admin-person-top"><span className="admin-person-avatar">{person.name[0].toUpperCase()}</span><Chip size="small" color={person.active ? 'success' : 'default'} label={person.active ? t.active : t.inactive}/></div>
            <h3>{person.name}</h3><p>@{person.username}</p><div className="admin-person-actions"><Button variant="outlined" size="small" disabled={busy} onClick={() => onToggleStaff(person)}>{person.active ? t.deactivate : t.activate}</Button>
              <Button size="small" startIcon={<KeyRounded/>} onClick={() => onDialog('reset', {id:person.id, password:''})}>{t.reset}</Button></div>
          </article>)}</div>
        </section>}

        {tab === 'categories' && <section className="admin-panel"><div className="admin-section-heading"><h2><CategoryOutlined/>{t.categories}</h2>
          <Button variant="contained" startIcon={<AddRounded/>} onClick={() => onDialog('category', {name:'', name_ml:'', active:true})}>{t.newcategory}</Button></div>
          <div className="admin-category-list">{cats.map(category => <article key={category.id}><span className="admin-category-icon"><CategoryOutlined/></span>
            <div><h3>{catName(category.id)}</h3><p>{lang === 'en' ? category.name_ml : category.name}</p></div><Chip size="small" label={category.active ? t.active : t.inactive}/>
            <div className="admin-category-actions"><Button startIcon={<EditOutlined/>} onClick={() => onDialog('category', category)}>{t.edit}</Button>
              <Button disabled={busy} onClick={() => onToggleCategory(category)}>{category.active ? t.deactivate : t.activate}</Button></div>
          </article>)}</div>
        </section>}

        {tab === 'activity' && <section className="admin-panel"><div className="admin-section-heading"><h2><HistoryRounded/>{t.activity}</h2></div>
          {loading ? <div className="admin-empty"><CircularProgress/></div> : activity.length ? activity.map(item => <details className="admin-audit" key={item.id}>
            <summary><span className="admin-audit-icon"><HistoryRounded/></span><div><b>{actionNames[item.action] || item.action} · {actionNames[item.entity] || item.entity}</b>
              <span>{staffName(item.actor_id)} · {stamp(item.created_at)}</span></div></summary>
            <div className="admin-audit-snapshots"><div><h3>{lang === 'ml' ? 'മുമ്പ്' : 'Before'}</h3>{snapshot(item.before_data)}</div><div><h3>{lang === 'ml' ? 'ശേഷം' : 'After'}</h3>{snapshot(item.after_data)}</div></div>
          </details>) : <p className="admin-empty-copy">{lang === 'ml' ? 'പ്രവർത്തന ചരിത്രമില്ല.' : 'No activity yet.'}</p>}
          <div className="admin-pagination"><Button disabled={loading || offset === 0} onClick={() => onActivity(Math.max(0,offset - 100))}>{t.previous}</Button><Button disabled={loading || activity.length < 100} onClick={() => onActivity(offset + 100)}>{t.next}</Button></div>
        </section>}
        <div className="admin-footer">e-Waves DigiCare · Pattambi <span>IST</span></div>
      </main>
    </div>
    <div className="admin-bottom-nav">{tabs.map(([key,label,Icon]) => <button key={key} aria-current={tab === key ? 'page' : undefined} className={tab === key ? 'is-active' : ''} onClick={() => navigate(key)}><Icon/><span>{label}</span></button>)}</div>
  </div>;
}
