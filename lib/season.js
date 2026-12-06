// MZAZI TECH — seasonal decorations.
//
// The Christmas layer is plain markup that ships on every page all year and
// stays hidden until <html> carries data-season="christmas". The attribute is
// set by an inline script in <head>, before first paint, so:
//
//   * there is no hydration mismatch — React renders the same tree in March and
//     in December; only CSS decides whether a visitor sees it;
//   * the window is evaluated in the browser, not baked into a static build, so
//     a page pre-rendered in October does not still think it is October.
//
// Window: 15 November → 6 January.
//
// Override without a deploy:  localStorage.setItem('mzazi-season', 'on' | 'off')
// Force for everyone:          NEXT_PUBLIC_CHRISTMAS=on | off

export const SEASON_KEY = 'mzazi-season';

/** True inside the festive window, judged on the visitor's own clock. */
export function isChristmasSeason(date = new Date()) {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return month === 12 || (month === 11 && day >= 15) || (month === 1 && day <= 6);
}

const FORCE = String(process.env.NEXT_PUBLIC_CHRISTMAS || '').toLowerCase();
const FORCE_ON = ['on', '1', 'true', 'yes'].includes(FORCE);
const FORCE_OFF = ['off', '0', 'false', 'no'].includes(FORCE);

/** Runs before paint, in <head>. Dependency-free and tiny on purpose. */
export const SEASON_BOOT_SCRIPT = `(function(){try{
var force=${JSON.stringify(FORCE_ON ? 'on' : FORCE_OFF ? 'off' : '')};
var stored=localStorage.getItem('${SEASON_KEY}');
var on;
if(force){on=force==='on';}
else if(stored==='on'||stored==='off'){on=stored==='on';}
else{var n=new Date(),m=n.getMonth()+1,d=n.getDate();on=(m===12)||(m===11&&d>=15)||(m===1&&d<=6);}
if(on){document.documentElement.setAttribute('data-season','christmas');}
}catch(e){}})();`;
