// Original Rounders vector illustrations. No league logos, licensed artwork,
// athlete likenesses, or baked-in UI text. SVGs remain crisp at any screen density.
const svg=(body:string)=>"data:image/svg+xml;charset=utf-8,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" width="960" height="540">'+body+'</svg>');
const defs=`<defs>
 <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#08121f"/><stop offset=".55" stop-color="#142d44"/><stop offset="1" stop-color="#071019"/></linearGradient>
 <radialGradient id="glow"><stop stop-color="#416d8b" stop-opacity=".5"/><stop offset="1" stop-color="#102337" stop-opacity="0"/></radialGradient>
 <linearGradient id="gold" x1="0" y1="0" x2="1" y2=".7"><stop stop-color="#9b5c25"/><stop offset=".24" stop-color="#f6c66c"/><stop offset=".46" stop-color="#fff1be"/><stop offset=".58" stop-color="#e5aa4f"/><stop offset=".83" stop-color="#94602c"/><stop offset="1" stop-color="#f1bf66"/></linearGradient>
 <radialGradient id="ball" cx=".32" cy=".23" r=".85"><stop stop-color="#f6bd72"/><stop offset=".42" stop-color="#bd702c"/><stop offset=".8" stop-color="#6b371d"/><stop offset="1" stop-color="#281b19"/></radialGradient>
 <pattern id="grain" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".65" fill="#ffdbac" opacity=".24"/><circle cx="6" cy="6" r=".65" fill="#321c11" opacity=".4"/></pattern>
 <pattern id="grid" width="45" height="45" patternUnits="userSpaceOnUse"><path d="M45 0H0V45" fill="none" stroke="#83a2b9" stroke-opacity=".12"/></pattern>
 <clipPath id="ballClip"><circle cx="692" cy="270" r="198"/></clipPath>
 <linearGradient id="shadow" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#071019" stop-opacity="0"/><stop offset="1" stop-color="#071019" stop-opacity=".72"/></linearGradient>
 </defs>`;
const base=`<path d="M0 0H960V540H0Z" fill="url(#bg)"/><ellipse cx="696" cy="235" rx="475" ry="325" fill="url(#glow)"/><path d="M435 0H960V540H435Z" fill="url(#grid)" opacity=".42"/><path d="M434 540 950 24M518 540 960 98" stroke="#7b9db4" stroke-width="2" opacity=".14"/><circle cx="692" cy="270" r="236" fill="none" stroke="#8da9ba" stroke-opacity=".14" stroke-width="2"/><circle cx="692" cy="270" r="222" fill="none" stroke="#e7b86c" stroke-opacity=".32" stroke-width="1.5" stroke-dasharray="5 11"/>`;
export const classicLobbyArt=svg(defs+base+`
 <path d="M405 504H948M460 520H960" stroke="#d8b675" opacity=".24" stroke-width="2"/>
 <ellipse cx="700" cy="485" rx="207" ry="20" fill="#030810" opacity=".55"/>
 <circle cx="692" cy="270" r="200" fill="#070d17" stroke="#e0b47c" stroke-width="2"/>
 <circle cx="692" cy="270" r="198" fill="url(#ball)"/>
 <g clip-path="url(#ballClip)">
 <path d="M490 70H894V470H490Z" fill="url(#grain)" opacity=".8"/>
 <g fill="none" stroke="#2b1b16" stroke-width="13" stroke-linecap="round">
 <path d="M512 135C683 181 776 314 878 430"/>
 <path d="M492 365C636 325 751 171 840 93"/>
 <path d="M673 60C533 157 563 354 777 475"/>
 <path d="M866 146C759 146 705 214 697 270C681 363 783 405 900 387"/>
 </g>
 <g fill="none" stroke="#edac6b" stroke-width="2" opacity=".6"><path d="M512 129C683 175 779 308 882 424"/><path d="M492 359C636 319 751 165 840 87"/><path d="M669 61C529 157 559 354 773 475"/></g>
 </g>
 <circle cx="692" cy="270" r="198" fill="none" stroke="#ffc785" stroke-width="3" opacity=".55"/>
 <path d="M554 122A198 198 0 0 1 797 100" stroke="#ffe2b8" stroke-width="4" stroke-linecap="round" fill="none" opacity=".55"/>
 <path d="M0 390H960V540H0Z" fill="url(#shadow)" opacity=".35"/>
 `);
export const dynastyLobbyArt=svg(defs+base+`
 <g stroke="#b4c4cf" stroke-width="2" opacity=".44" fill="#172b3b">
 <path d="M510 28H583V167L546 190 510 167Z"/><path d="M599 28H672V167L635 190 599 167Z"/><path d="M712 28H785V167L748 190 712 167Z"/><path d="M801 28H874V167L837 190 801 167Z"/>
 </g>
 <g fill="#d8ae66" opacity=".6"><path d="m546 74 9 18 20 3-15 14 4 20-18-10-18 10 4-20-15-14 20-3Z"/><path d="m837 74 9 18 20 3-15 14 4 20-18-10-18 10 4-20-15-14 20-3Z"/></g>
 <ellipse cx="692" cy="493" rx="178" ry="17" fill="#030810" opacity=".6"/>
 <path d="M584 162H527V196C527 267 568 290 623 290L627 260C586 251 556 231 556 195V187H585ZM800 162H857V196C857 267 816 290 761 290L757 260C798 251 828 231 828 195V187H799Z" fill="url(#gold)" stroke="#f1d29a" stroke-width="2"/>
 <path d="M580 130H804L787 242C779 297 749 328 713 344L713 400H671V344C635 328 605 297 597 242Z" fill="url(#gold)" stroke="#ffe0a0" stroke-width="2"/>
 <ellipse cx="692" cy="130" rx="112" ry="18" fill="#2c211e" stroke="#edc783" stroke-width="7"/>
 <path d="M605 156C612 246 632 298 670 319M735 159C733 249 718 295 704 315" stroke="#fff0c2" stroke-width="5" fill="none" opacity=".65" stroke-linecap="round"/>
 <circle cx="692" cy="236" r="44" fill="#725029" opacity=".6" stroke="#f3d08a" stroke-width="2"/>
 <path d="m692 205 10 20 23 3-16 16 4 23-21-11-21 11 4-23-16-16 23-3Z" fill="#ffe5a5"/>
 <path d="M653 392H731L750 421H634Z" fill="url(#gold)" stroke="#f1cc89" stroke-width="2"/>
 <path d="M622 421H762L786 457H598Z" fill="#1c2932" stroke="#b69156" stroke-width="3"/><rect x="583" y="457" width="218" height="23" rx="4" fill="url(#gold)"/>
 <path d="M652 438H732" stroke="#d0b078" stroke-width="2" opacity=".8"/>
 `);
export const dailyLobbyArt=svg(defs+base+`
 <g transform="translate(476 60) rotate(-8 210 210)">
 <rect x="0" y="0" width="420" height="420" rx="22" fill="#0e263a" stroke="#7fa5bf" stroke-width="2"/>
 <rect x="15" y="15" width="390" height="390" rx="13" fill="url(#grid)" stroke="#89b2cf" stroke-width="3"/>
 <path d="M15 210H405M15 85H105V335H15M405 85H315V335H405" fill="none" stroke="#89b2cf" stroke-width="3"/>
 <circle cx="210" cy="210" r="58" fill="none" stroke="#89b2cf" stroke-width="3"/><path d="M105 146A64 64 0 0 1 105 274M315 146A64 64 0 0 0 315 274" fill="none" stroke="#89b2cf" stroke-width="3" stroke-dasharray="7 7"/>
 <path d="M15 43C196 43 196 377 15 377M405 43C224 43 224 377 405 377" fill="none" stroke="#89b2cf" stroke-width="3"/>
 <path d="M74 260Q145 180 234 244T349 139" fill="none" stroke="#f4c16a" stroke-width="6" stroke-linecap="round" stroke-dasharray="12 12"/><path d="m329 148 23-17-3 29" fill="none" stroke="#f4c16a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
 <g fill="#143149" stroke="#f4c16a" stroke-width="5"><circle cx="74" cy="260" r="15"/><circle cx="234" cy="244" r="15"/><circle cx="349" cy="139" r="15"/></g>
 <g stroke="#b4d7ed" stroke-width="5" stroke-linecap="round"><path d="m120 112 22 22m0-22-22 22M257 325l22 22m0-22-22 22"/></g></g>
 `);
export const hoopLobbyArt=svg(defs+base+`
 <g transform="translate(520 84)">
 <rect width="350" height="350" rx="28" fill="#101e2b" stroke="#89a5b8" stroke-width="2"/>
 <rect x="20" y="20" width="310" height="310" rx="17" fill="#09131f" stroke="#536f85" stroke-width="2"/>
 <path d="M38 83H312M38 267H312" stroke="#344c60" stroke-width="2"/>
 <g fill="#f5ca7d"><circle cx="48" cy="50" r="5"/><circle cx="64" cy="50" r="5"/><circle cx="80" cy="50" r="5"/></g>
 <circle cx="175" cy="175" r="79" fill="#172e43" stroke="#e5b66a" stroke-width="3"/>
 <path d="M144 149C144 116 208 109 211 147C215 178 175 177 175 201" fill="none" stroke="#f5ca7d" stroke-width="15" stroke-linecap="round"/>
 <circle cx="175" cy="227" r="8" fill="#f5ca7d"/>
 <g fill="#e5b66a"><rect x="43" y="283" width="60" height="8" rx="4"/><rect x="111" y="283" width="60" height="8" rx="4"/><rect x="179" y="283" width="60" height="8" rx="4" opacity=".4"/><rect x="247" y="283" width="60" height="8" rx="4" opacity=".4"/></g>
 </g>`);
