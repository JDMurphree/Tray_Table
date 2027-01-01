'use strict';
/* written by build.sh */
const TT_VERSION='3.4';
(()=>{const s=App.settings;App.settings=function(){s.call(App);const h=[...document.querySelectorAll('.sheet')].pop();if(h&&!h.querySelector('.ver'))h.append($('p',{class:'ver'},'Tray Table version '+TT_VERSION+(window.Phone&&location.protocol==='https:'?' (live)':'')))}})();
