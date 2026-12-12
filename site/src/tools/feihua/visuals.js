export function avatar(index=0){
 const colors=['#7a8863','#3d6b64','#747d8a','#59644f','#755440'];
 const hats=['<path d="M24 18Q15 8 26 6Q36 5 34 17"/>','<path d="M15 24L17 13 45 13 49 24Z"/>','<path d="M9 25L31 8 56 25Z"/>','<path d="M17 23V12H45V23M17 17H6M45 17H58" fill="none" stroke="#304238" stroke-width="7"/>','<path d="M17 25L20 10 31 5 44 10 48 25Z"/>'][index];
 return `<svg class="poet-avatar" viewBox="0 0 64 64" role="img" aria-label="诗会对手头像"><circle cx="32" cy="32" r="32" fill="#e7e6d9"/><path d="M13 34Q9 14 32 13Q55 14 51 42L14 45" fill="#304238"/><g fill="#304238">${hats}</g><path d="M17 29Q32 29 37 20Q40 27 47 29Q51 47 32 49Q13 46 17 29" fill="#f2dcbc"/><path d="M7 56Q17 45 25 45L34 50L41 45Q53 46 58 56Q32 76 7 56" fill="${colors[index]}"/><path d="M24 46L34 56M41 45L28 62" fill="none" stroke="#fcf8e9" stroke-width="3"/><path d="M21 34q2-3 5 0M38 34q2-3 5 0M29 40q3 3 6 0" fill="none" stroke="#304238" stroke-width="1.5" stroke-linecap="round"/></svg>`;
}
export const landscape=`<svg class="game-landscape" viewBox="0 0 960 240" preserveAspectRatio="none" aria-hidden="true"><path d="M230 240L380 160 419 178 480 126 520 144 603 91 642 123 720 75 760 95 850 42 960 87V240" fill="#9daea0" opacity=".35"/><path d="M410 240L528 162 590 176 680 128 725 143 841 95 875 113 960 61V240" fill="#7a9483" opacity=".5"/><path d="M540 240Q710 218 770 153L810 169 901 102 960 120V240" fill="#567768" opacity=".65"/><path d="M730 240Q811 210 870 158L960 146V240" fill="#34584b"/><path d="M540 59q7 0 10 5q5-8 13-8M582 76q5 0 8 4q4-6 11-6" stroke="#718677" fill="none"/></svg>`;
let audio;
export function tone(kind,enabled){
 if(!enabled)return;
 try{audio||=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),gain=audio.createGain();o.type='sine';o.frequency.value={right:660,wrong:210,tick:440,win:880}[kind]||440;gain.gain.setValueAtTime(.05,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.25);o.connect(gain).connect(audio.destination);o.start();o.stop(audio.currentTime+.26)}catch{}
}
export async function poster(game){
 const {default:qrcode}=await import('qrcode-generator');
 const qr=qrcode(0,'M');qr.addData('https://murphy456.github.io/chinese-poetry-tools/feihua/play/');qr.make();
 const canvas=document.createElement('canvas');canvas.width=900;canvas.height=1150;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#f6f3e9';ctx.fillRect(0,0,900,1150);ctx.strokeStyle='#bbc5b4';ctx.strokeRect(48,48,804,1054);ctx.fillStyle='#284c3b';ctx.textAlign='center';
 ctx.font='28px sans-serif';ctx.fillText('诗 间 · 飞 花 令',450,130);ctx.font='130px "Noto Serif CJK SC",serif';ctx.fillText(game.config.char,450,340);
 ctx.font='44px sans-serif';ctx.fillText(`${game.correct} 句  ·  ${game.score} 分`,450,455);
 ctx.font='25px sans-serif';ctx.fillText(({free:'自由练习',timed:'限时挑战',duel:'人机对战',daily:'每日挑战'})[game.config.mode]+' · '+({recite:'完整背诵',tiles:'选字拼句',fill:'填空练习'})[game.config.method],450,515);
 const row=game.events.find(e=>e.row&&e.kind==='independent')?.row;ctx.font='35px "Noto Serif CJK SC",serif';
 if(row){const chars=Array.from(row.text);for(let i=0;i<chars.length;i+=16)ctx.fillText(chars.slice(i,i+16).join(''),450,620+i/16*48);ctx.font='22px sans-serif';const p=row.refs[0];ctx.fillText((p.author+'《'+p.title+'》').slice(0,32),450,750)}else{ctx.font='28px sans-serif';ctx.fillText('下一句好诗，等你想起。',450,645)}
 const size=qr.getModuleCount(),scale=4,x=450-(size+8)*scale/2,y=820;ctx.fillStyle='white';ctx.fillRect(x,y,(size+8)*scale,(size+8)*scale);ctx.fillStyle='#284c3b';for(let r=0;r<size;r++)for(let c=0;c<size;c++)if(qr.isDark(r,c))ctx.fillRect(x+(c+4)*scale,y+(r+4)*scale,scale,scale);
 ctx.font='20px sans-serif';ctx.fillText('扫码来诗间，接一句好诗',450,1060);return canvas;
}
