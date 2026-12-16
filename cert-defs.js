// Shared brand graphics: gold gradients, lotus emblem, laurel, seal, corner ornament.
(function(){
const NS='http://www.w3.org/2000/svg';
const LOTUS = `
  <g stroke="url(#gg)" stroke-width="2.2" stroke-linecap="round">
    <line x1="100" y1="26" x2="100" y2="12"/><line x1="72" y1="34" x2="64" y2="22"/><line x1="128" y1="34" x2="136" y2="22"/>
    <line x1="50" y1="52" x2="38" y2="44"/><line x1="150" y1="52" x2="162" y2="44"/>
  </g>
  <g fill="url(#gg)">
    <path d="M100 130 C72 132 46 117 34 90 C64 89 88 106 100 130Z"/>
    <path d="M100 130 C128 132 154 117 166 90 C136 89 112 106 100 130Z"/>
    <path d="M100 130 C78 120 63 94 68 58 C92 76 103 104 100 130Z"/>
    <path d="M100 130 C122 120 137 94 132 58 C108 76 97 104 100 130Z"/>
    <path d="M100 36 C121 66 121 108 100 130 C79 108 79 66 100 36Z"/>
    <path d="M44 142 Q100 128 156 142 Q100 150 44 142Z"/>
    <path d="M60 156 Q100 147 140 156 Q100 162 60 156Z" opacity=".7"/>
  </g>
  <g fill="#fff" opacity=".18">
    <path d="M100 44 C110 66 111 96 100 118 C95 96 95 66 100 44Z"/>
  </g>`;

function laurel(side){ // leaves along an arc, side = 1 (right) or -1 (left)
  let s='<g fill="url(#gg)">';
  for(let i=0;i<9;i++){
    const a=(-80+i*17)*Math.PI/180, r=80;
    const x=100+side*r*Math.cos(a), y=100+r*Math.sin(a);
    const rot=(side>0? (-80+i*17)+100 : 180-((-80+i*17)+100));
    s+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="10" ry="4.2" transform="rotate(${rot.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    const a2=a+0.12, x2=100+side*(r-11)*Math.cos(a2), y2=100+(r-11)*Math.sin(a2);
    s+=`<ellipse cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" rx="8" ry="3.4" transform="rotate(${(rot+side*55).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)})" opacity=".85"/>`;
  }
  return s+'</g>';
}

const defs = `
<svg xmlns="${NS}" width="0" height="0" style="position:absolute">
 <defs>
  <linearGradient id="gg" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f6e3a6"/><stop offset=".45" stop-color="#d4a548"/><stop offset=".75" stop-color="#b3842f"/><stop offset="1" stop-color="#7d5418"/>
  </linearGradient>
  <linearGradient id="ggh" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#7d5418"/><stop offset=".3" stop-color="#e9cf86"/><stop offset=".5" stop-color="#fff2c4"/><stop offset=".7" stop-color="#d4a548"/><stop offset="1" stop-color="#7d5418"/>
  </linearGradient>
  <radialGradient id="gmedal" cx=".38" cy=".32" r=".8">
    <stop offset="0" stop-color="#fff4cc"/><stop offset=".35" stop-color="#e3bb5e"/><stop offset=".75" stop-color="#b07f26"/><stop offset="1" stop-color="#6e4810"/>
  </radialGradient>
  
<linearGradient id="bg-lit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff8dc"/><stop offset=".2" stop-color="#f7de96"/><stop offset=".5" stop-color="#dcae4f"/><stop offset=".8" stop-color="#a8761f"/><stop offset="1" stop-color="#704610"/></linearGradient>
<linearGradient id="bg-shade" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efcf7f"/><stop offset=".35" stop-color="#c08d35"/><stop offset=".7" stop-color="#875a16"/><stop offset="1" stop-color="#4a2d08"/></linearGradient>
<linearGradient id="bg-crown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbea"/><stop offset=".28" stop-color="#f8e2a0"/><stop offset=".62" stop-color="#d9a94a"/><stop offset="1" stop-color="#8c5f18"/></linearGradient>
<linearGradient id="bg-band" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6e4810"/><stop offset=".2" stop-color="#e9cd86"/><stop offset=".42" stop-color="#b8862e"/><stop offset=".6" stop-color="#fff2c4"/><stop offset=".8" stop-color="#a87a2a"/><stop offset="1" stop-color="#5a3a0c"/></linearGradient>
<linearGradient id="bg-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4cf"/><stop offset=".25" stop-color="#d6a84c"/><stop offset=".5" stop-color="#7d5418"/><stop offset=".72" stop-color="#f3d890"/><stop offset="1" stop-color="#8a5c16"/></linearGradient>
<radialGradient id="bg-disc" cx=".5" cy=".38" r=".7"><stop offset="0" stop-color="#7e1f29"/><stop offset=".55" stop-color="#430d13"/><stop offset="1" stop-color="#1c0407"/></radialGradient>
<radialGradient id="bg-core" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fffdf2"/><stop offset=".55" stop-color="#f7dc8f"/><stop offset="1" stop-color="#c39035"/></radialGradient><symbol id="lotus" viewBox="0 0 200 200"><g fill="url(#bg-band)"><path d="M100.0 34.0 L102.6 24.9 L100.0 10.0 L97.4 24.9Z"/><path d="M128.9 48.7 L133.7 43.4 L136.8 32.5 L130.1 41.7Z"/><path d="M71.1 48.7 L69.9 41.7 L63.2 32.5 L66.3 43.4Z"/><path d="M152.0 67.4 L158.6 64.7 L166.2 56.3 L156.2 61.6Z"/><path d="M48.0 67.4 L43.8 61.6 L33.8 56.3 L41.4 64.7Z"/></g><path d="M100 130C72 132 46 117 34 90L100 130Z" fill="url(#bg-shade)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 130C88 106 64 89 34 90L100 130Z" fill="url(#bg-lit)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 130C78 120 63 94 68 58L100 130Z" fill="url(#bg-lit)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 130C103 104 92 76 68 58L100 130Z" fill="url(#bg-shade)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><g transform="matrix(-1 0 0 1 200 0)"><path d="M100 130C72 132 46 117 34 90L100 130Z" fill="url(#bg-shade)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 130C88 106 64 89 34 90L100 130Z" fill="url(#bg-lit)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 130C78 120 63 94 68 58L100 130Z" fill="url(#bg-lit)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 130C103 104 92 76 68 58L100 130Z" fill="url(#bg-shade)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/></g><path d="M100 130C79 108 79 66 100 34L100 130Z" fill="url(#bg-crown)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 130C121 108 121 66 100 34L100 130Z" fill="url(#bg-shade)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 46C93 66 93 96 99 118C96 95 96 67 100 46Z" fill="#fff" opacity=".35"/><path d="M93 54q.9 4.5 5 5q-4.1.6-5 5q-.9-4.4-5-5q4.1-.5 5-5z" fill="#fffdf0" opacity=".9"/><path d="M42 142Q100 127 158 142Q100 151 42 142Z" fill="url(#bg-band)"/><path d="M60 156Q100 146 140 156Q100 163 60 156Z" fill="url(#bg-band)" opacity=".75"/></symbol><symbol id="lotus-flat" viewBox="0 0 200 200"><g fill="currentColor"><path d="M100.0 34.0 L102.6 24.9 L100.0 10.0 L97.4 24.9Z"/><path d="M128.9 48.7 L133.7 43.4 L136.8 32.5 L130.1 41.7Z"/><path d="M71.1 48.7 L69.9 41.7 L63.2 32.5 L66.3 43.4Z"/><path d="M152.0 67.4 L158.6 64.7 L166.2 56.3 L156.2 61.6Z"/><path d="M48.0 67.4 L43.8 61.6 L33.8 56.3 L41.4 64.7Z"/></g><path d="M100 130C72 132 46 117 34 90L100 130Z" fill="currentColor" /><path d="M100 130C88 106 64 89 34 90L100 130Z" fill="currentColor" /><path d="M100 130C78 120 63 94 68 58L100 130Z" fill="currentColor" /><path d="M100 130C103 104 92 76 68 58L100 130Z" fill="currentColor" /><g transform="matrix(-1 0 0 1 200 0)"><path d="M100 130C72 132 46 117 34 90L100 130Z" fill="currentColor" /><path d="M100 130C88 106 64 89 34 90L100 130Z" fill="currentColor" /><path d="M100 130C78 120 63 94 68 58L100 130Z" fill="currentColor" /><path d="M100 130C103 104 92 76 68 58L100 130Z" fill="currentColor" /></g><path d="M100 130C79 108 79 66 100 34L100 130Z" fill="currentColor" /><path d="M100 130C121 108 121 66 100 34L100 130Z" fill="currentColor" /><path d="M42 142Q100 127 158 142Q100 151 42 142Z" fill="currentColor"/><path d="M60 156Q100 146 140 156Q100 163 60 156Z" fill="currentColor" opacity=".75"/></symbol><symbol id="medallion" viewBox="0 0 200 200"><circle cx="100" cy="100" r="97" fill="url(#bg-rim)"/><circle cx="100" cy="100" r="89" fill="url(#bg-disc)"/><circle cx="100" cy="100" r="84.5" fill="none" stroke="#e9cd86" stroke-opacity=".45" stroke-width=".8"/><g transform="translate(22 30) scale(.78)"><g fill="url(#bg-band)"><path d="M100.0 34.0 L102.6 24.9 L100.0 10.0 L97.4 24.9Z"/><path d="M128.9 48.7 L133.7 43.4 L136.8 32.5 L130.1 41.7Z"/><path d="M71.1 48.7 L69.9 41.7 L63.2 32.5 L66.3 43.4Z"/><path d="M152.0 67.4 L158.6 64.7 L166.2 56.3 L156.2 61.6Z"/><path d="M48.0 67.4 L43.8 61.6 L33.8 56.3 L41.4 64.7Z"/></g><path d="M100 130C72 132 46 117 34 90L100 130Z" fill="url(#bg-shade)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 130C88 106 64 89 34 90L100 130Z" fill="url(#bg-lit)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 130C78 120 63 94 68 58L100 130Z" fill="url(#bg-lit)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 130C103 104 92 76 68 58L100 130Z" fill="url(#bg-shade)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><g transform="matrix(-1 0 0 1 200 0)"><path d="M100 130C72 132 46 117 34 90L100 130Z" fill="url(#bg-shade)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 130C88 106 64 89 34 90L100 130Z" fill="url(#bg-lit)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 130C78 120 63 94 68 58L100 130Z" fill="url(#bg-lit)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 130C103 104 92 76 68 58L100 130Z" fill="url(#bg-shade)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/></g><path d="M100 130C79 108 79 66 100 34L100 130Z" fill="url(#bg-crown)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 130C121 108 121 66 100 34L100 130Z" fill="url(#bg-shade)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 46C93 66 93 96 99 118C96 95 96 67 100 46Z" fill="#fff" opacity=".35"/><path d="M93 54q.9 4.5 5 5q-4.1.6-5 5q-.9-4.4-5-5q4.1-.5 5-5z" fill="#fffdf0" opacity=".9"/><path d="M42 142Q100 127 158 142Q100 151 42 142Z" fill="url(#bg-band)"/><path d="M60 156Q100 146 140 156Q100 163 60 156Z" fill="url(#bg-band)" opacity=".75"/></g></symbol><symbol id="ai-spark" viewBox="0 0 200 200"><g transform="rotate(0 100 100)"><path d="M100 100C83 82 86 52 100 22C114 52 117 82 100 100Z" fill="url(#bg-lit)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 100C117 82 114 52 100 22Z" fill="url(#bg-shade)" opacity=".92"/></g><g transform="rotate(90 100 100)"><path d="M100 100C83 82 86 52 100 22C114 52 117 82 100 100Z" fill="url(#bg-lit)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 100C117 82 114 52 100 22Z" fill="url(#bg-shade)" opacity=".92"/></g><g transform="rotate(180 100 100)"><path d="M100 100C83 82 86 52 100 22C114 52 117 82 100 100Z" fill="url(#bg-lit)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 100C117 82 114 52 100 22Z" fill="url(#bg-shade)" opacity=".92"/></g><g transform="rotate(270 100 100)"><path d="M100 100C83 82 86 52 100 22C114 52 117 82 100 100Z" fill="url(#bg-lit)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/><path d="M100 100C117 82 114 52 100 22Z" fill="url(#bg-shade)" opacity=".92"/></g><g transform="rotate(45 100 100)" opacity=".85"><path d="M100 100C90 88 91 68 100 50C109 68 110 88 100 100Z" fill="url(#bg-crown)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/></g><g transform="rotate(135 100 100)" opacity=".85"><path d="M100 100C90 88 91 68 100 50C109 68 110 88 100 100Z" fill="url(#bg-crown)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/></g><g transform="rotate(225 100 100)" opacity=".85"><path d="M100 100C90 88 91 68 100 50C109 68 110 88 100 100Z" fill="url(#bg-crown)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/></g><g transform="rotate(315 100 100)" opacity=".85"><path d="M100 100C90 88 91 68 100 50C109 68 110 88 100 100Z" fill="url(#bg-crown)" stroke="#3d2405" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round"/></g><circle cx="100" cy="100" r="13" fill="url(#bg-core)"/><circle cx="96" cy="96" r="3.4" fill="#fff"/><path d="M156 40q1.5 7 8 8q-6.5 1-8 8q-1.5-7-8-8q6.5-1 8-8z" fill="#f8e2a0"/><circle cx="44" cy="158" r="3" fill="#e9cd86" opacity=".8"/></symbol>
  <symbol id="laurel" viewBox="0 0 200 200">${laurel(1)}${laurel(-1)}</symbol>
  <symbol id="corner" viewBox="0 0 120 120">
    <g fill="none" stroke="url(#gg)" stroke-width="2">
      <path d="M4 116 V30 Q4 4 30 4 H116"/>
      <path d="M14 116 V36 Q14 14 36 14 H116" stroke-width="1"/>
      <path d="M24 60 Q24 24 60 24" stroke-width="1"/>
    </g>
    <g fill="url(#gg)"><circle cx="30" cy="30" r="5"/>
      <path d="M30 30 C44 28 56 34 62 46 C50 46 38 40 30 30Z"/><path d="M30 30 C28 44 34 56 46 62 C46 50 40 38 30 30Z"/></g>
  </symbol>
  <path id="sealTop" d="M30 100 A70 70 0 0 1 170 100"/>
  <path id="sealBot" d="M22 100 A78 78 0 0 0 178 100"/>
  <symbol id="seal" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="96" fill="url(#gmedal)"/>
    <circle cx="100" cy="100" r="88" fill="none" stroke="#6e4810" stroke-opacity=".55" stroke-width="1.5"/>
    <circle cx="100" cy="100" r="60" fill="none" stroke="#6e4810" stroke-opacity=".55" stroke-width="1.5"/>
    <text font-family="Cinzel" font-weight="700" font-size="17" letter-spacing="4" fill="#5a3a0c"><textPath href="#sealTop" startOffset="50%" text-anchor="middle">BHAKTIVEDANTA</textPath></text>
    <text font-family="Cinzel" font-weight="700" font-size="13" letter-spacing="2.5" fill="#5a3a0c"><textPath href="#sealBot" startOffset="50%" text-anchor="middle">✦ AWARDS ✦</textPath></text>
    <g transform="translate(58 52) scale(.42)" opacity=".95"><use href="#lotusDark"/></g>
  </symbol>
  <symbol id="lotusDark" viewBox="0 0 200 200"><g style="fill:#5a3a0c;stroke:#5a3a0c">${LOTUS.replace(/url\(#gg\)/g,'#5a3a0c').replace('fill="#fff" opacity=".18"','fill="none"')}</g></symbol>
 </defs>
</svg>`;
document.body.insertAdjacentHTML('afterbegin', defs);
// photo slot: any .photo with data-src tries the image, else keeps the lotus fallback
document.querySelectorAll('.photo:not(.hon)').forEach(p=>{
  const img=new Image(); img.onload=()=>{p.innerHTML='';img.style.cssText='width:100%;height:100%;object-fit:cover;object-position:40% 35%;display:block';p.appendChild(img);};
  img.src='prabhupada.jpg';
});
})();
