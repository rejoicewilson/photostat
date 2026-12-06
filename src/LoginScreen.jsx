import React, {useState} from 'react';
import {Alert, Button, IconButton, InputAdornment, TextField} from '@mui/material';
import Translate from '@mui/icons-material/Translate';
import KeyboardArrowDown from '@mui/icons-material/KeyboardArrowDown';
import PersonOutline from '@mui/icons-material/PersonOutline';
import LockOutlined from '@mui/icons-material/LockOutlined';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlined from '@mui/icons-material/VisibilityOffOutlined';
import StorefrontOutlined from '@mui/icons-material/StorefrontOutlined';
import KeyOutlined from '@mui/icons-material/KeyOutlined';
import ArrowForward from '@mui/icons-material/ArrowForward';
import Bolt from '@mui/icons-material/Bolt';
import LayersOutlined from '@mui/icons-material/LayersOutlined';
import VerifiedUserOutlined from '@mui/icons-material/VerifiedUserOutlined';
import brandLogo from '../logo/Red Digital Communication Emblem.png';
import './login.css';

export default function LoginScreen({lang, t, login, setLogin, busy, online, onLanguage, onSubmit, onRecover}) {
  const [showPassword, setShowPassword] = useState(false);
  return (
    <div className="auth-page">
      <div className="auth-blue" aria-hidden="true" />
      <svg className="auth-wave-top" viewBox="0 0 1440 320" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="auth-wave-gradient"><stop stopColor="#1275f5"/><stop offset="1" stopColor="#359aff"/></linearGradient></defs>
        <path d="M0 115C190 10 350 280 670 210S1120 -35 1440 28V320H0Z" fill="url(#auth-wave-gradient)" />
        <path d="M0 180C280 60 350 320 760 220S1190 70 1440 90V320H0Z" fill="#63b3ff" opacity=".28" />
      </svg>
      <div className="auth-top">
        <div className="auth-brand">
          <img src={brandLogo} alt="e-Waves DigiCare logo" />
          <div><strong>e-Waves</strong><span>DigiCare</span></div>
        </div>
        <Button className="auth-language" startIcon={<Translate/>} endIcon={<KeyboardArrowDown/>} onClick={onLanguage}>
          {lang === 'en' ? 'മലയാളം' : 'English'}
        </Button>
      </div>
      <div className="auth-content">
        <section className="auth-desktop-welcome" aria-label={lang==='en'?'Welcome':'സ്വാഗതം'}>
          <h2><span>{lang==='en'?'Welcome to':'സ്വാഗതം'}</span><strong>e-Waves DigiCare</strong></h2>
          <p>{lang==='en'?'A simple and secure platform to manage your digital services efficiently.':'നിങ്ങളുടെ ഡിജിറ്റൽ സേവനങ്ങൾ എളുപ്പത്തിലും സുരക്ഷിതമായും കൈകാര്യം ചെയ്യാനുള്ള സംവിധാനം.'}</p>
          <ul>
            <li><span><Bolt/></span>{lang==='en'?'Fast & Secure Access':'വേഗത്തിലും സുരക്ഷിതമായും പ്രവേശനം'}</li>
            <li><span><LayersOutlined/></span>{lang==='en'?'Manage Services Easily':'സേവനങ്ങൾ എളുപ്പത്തിൽ കൈകാര്യം ചെയ്യൂ'}</li>
            <li><span><VerifiedUserOutlined/></span>{lang==='en'?'Reliable & Trusted':'വിശ്വസനീയമായ സേവനം'}</li>
          </ul>
          <picture className="auth-desktop-art">
            <source media="(min-width: 1000px)" srcSet="/desktop-desk.png"/>
            <img src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" alt=""/>
          </picture>
        </section>
        <form className="auth-card" onSubmit={onSubmit}>
          <div className="auth-shop-icon"><StorefrontOutlined/></div>
          <h1>{t.signin}</h1>
          <p className="auth-subtitle">e-Waves DigiCare</p>
          <div className="auth-fields">
            <TextField
              placeholder={`${t.username} *`} autoComplete="username" required fullWidth
              value={login.username} onChange={e=>setLogin({...login, username:e.target.value})}
              slotProps={{htmlInput:{'aria-label':t.username}, input:{startAdornment:<InputAdornment position="start"><PersonOutline/></InputAdornment>}}}
            />
            <TextField
              placeholder={`${t.password} *`} type={showPassword?'text':'password'} autoComplete="current-password" required fullWidth
              value={login.password} onChange={e=>setLogin({...login, password:e.target.value})}
              slotProps={{htmlInput:{'aria-label':t.password}, input:{
                startAdornment:<InputAdornment position="start"><LockOutlined/></InputAdornment>,
                endAdornment:<InputAdornment position="end"><IconButton
                  aria-label={lang==='ml'?(showPassword?'പാസ്‌വേഡ് മറയ്ക്കുക':'പാസ്‌വേഡ് കാണിക്കുക'):(showPassword?'Hide password':'Show password')}
                  aria-pressed={showPassword} onClick={()=>setShowPassword(!showPassword)} edge="end"
                >{showPassword?<VisibilityOutlined/>:<VisibilityOffOutlined/>}</IconButton></InputAdornment>
              }}}
            />
          </div>
          <Button className="auth-submit" type="submit" variant="contained" fullWidth disabled={busy||!online} endIcon={!busy&&<ArrowForward/>}>
            {busy?t.loading:t.signin}
          </Button>
          <Button className="auth-recover" startIcon={<KeyOutlined/>} onClick={onRecover} disabled={busy}>{t.recover}</Button>
          {!online&&<Alert severity="warning">{t.offline}</Alert>}
        </form>
      </div>
      <svg className="auth-wave-bottom" viewBox="0 0 1440 180" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 135C350 15 470 220 850 110S1230 0 1440 80V180H0Z" fill="#7cbcff" opacity=".45"/>
        <path d="M0 180C390 180 600 120 890 160S1260 35 1440 20V180Z" fill="#439afa" opacity=".6"/>
      </svg>
    </div>
  );
}
