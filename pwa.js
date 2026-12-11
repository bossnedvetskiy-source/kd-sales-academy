/* PWA shell only; never reads or writes training records. */
(()=>{'use strict';
 const tools=document.getElementById('pwaTools'),status=document.getElementById('pwaStatus'),install=document.getElementById('pwaInstall'),help=document.getElementById('pwaHelp');
 if(!tools)return;
 let reg,offer=null,offlineReady=false,failed=false;
 const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const text=()=>{if(reg?.waiting&&navigator.serviceWorker.controller)return 'Обновление готово. Завершите текущее задание, закройте все окна академии и откройте снова.';
 if(failed)return 'Офлайн-кэш не подтверждён. Для первого запуска и проверки обновлений нужен интернет.';
 if(offlineReady)return navigator.onLine?'Офлайн-обучение готово. Для ChatGPT нужен интернет.':'Без интернета: учебные задания доступны. ChatGPT недоступен.';
 return 'Подготовка офлайн-режима. Не закрывайте страницу до подтверждения.';};
 const draw=()=>{tools.hidden=false;status.textContent=text();install.hidden=!offer||standalone();help.hidden=standalone();};
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();offer=e;draw();});
 window.addEventListener('appinstalled',()=>{offer=null;draw();});
 install.addEventListener('click',async()=>{if(!offer)return;const e=offer;offer=null;try{await e.prompt();await e.userChoice;}catch{}draw();});
 function check(){offlineReady=false;const controller=navigator.serviceWorker.controller;if(controller){controller.postMessage({type:'KD_CHECK_OFFLINE'});}draw();}
 if(!('serviceWorker' in navigator)||!window.isSecureContext){tools.hidden=false;status.textContent='Установка и офлайн-кэш требуют поддерживаемого браузера и HTTPS.';return;}
 draw();navigator.serviceWorker.addEventListener('message',e=>{if(e.source!==navigator.serviceWorker.controller||e.data?.type!=='KD_OFFLINE_STATUS')return;offlineReady=e.data.ready===true;failed=!offlineReady;draw();});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{failed=false;check();});
 for(const name of ['online','offline'])window.addEventListener(name,()=>{draw();if(navigator.onLine&&reg)reg.update().catch(()=>{});});
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(r=>{reg=r;function watch(w){w?.addEventListener('statechange',()=>{draw();if(w.state==='redundant'&&!navigator.serviceWorker.controller){failed=true;draw();}});}watch(r.installing);r.addEventListener('updatefound',()=>watch(r.installing));check();return navigator.serviceWorker.ready;}).then(()=>check()).catch(()=>{failed=true;draw();});
 let lastCheck=0;document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&navigator.onLine&&reg&&Date.now()-lastCheck>60000){lastCheck=Date.now();reg.update().catch(()=>{});check();}});
})();
