import React, {useEffect, useState} from 'react';
import {Button} from '@mui/material';
import InstallMobile from '@mui/icons-material/InstallMobile';

export default function InstallApp({lang}) {
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(()=>window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true);
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  useEffect(()=>{
    const ready = event => {event.preventDefault(); setPrompt(event);};
    const done = () => {setInstalled(true); setPrompt(null);};
    window.addEventListener('beforeinstallprompt', ready);
    window.addEventListener('appinstalled', done);
    return ()=>{window.removeEventListener('beforeinstallprompt', ready); window.removeEventListener('appinstalled', done);};
  }, []);
  if (installed) return null;
  if (prompt) return <Button startIcon={<InstallMobile/>} onClick={async()=>{
    setPrompt(null);
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === 'accepted') setInstalled(true);
  }}>{lang==='ml'?'ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക':'Install app'}</Button>;
  if (ios) return <p style={{fontSize:13,textAlign:'center',color:'#596b86',margin:'12px 0 0'}}>{lang==='ml'?'ഇൻസ്റ്റാൾ ചെയ്യാൻ Safari → Share → Add to Home Screen തിരഞ്ഞെടുക്കുക.':'To install: open in Safari → Share → Add to Home Screen.'}</p>;
  return null;
}
