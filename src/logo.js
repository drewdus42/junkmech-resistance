// Hand-built lettering so the masthead has the same proportions on phones and PCs.
const glyphs={
	J:'M14 1H73V79Q73 112 37 112Q3 112 0 76L25 71Q28 88 37 88Q46 88 46 76V25H14Z',
	U:'M0 1H27V75Q27 88 38 88Q49 88 49 75V1H76V76Q76 112 38 112Q0 112 0 76Z',
	N:'M1 110V1H24L52 57V1H76V110H53L25 55V110Z',
	K:'M1 110V1H27V41L53 1H80L49 50L81 110H51L31 70L27 76V110Z',
	M:'M0 110V1H25L46 41L66 1H91V110H65V47L46 81L26 47V110Z',
	E:'M1 1H70V25H28V43H62V65H28V86H71V110H1Z',
	C:'M75 35L50 40Q49 23 38 23Q25 23 25 56Q25 88 39 88Q50 88 51 70L76 74Q73 112 38 112Q-1 112 -1 56Q-1 -1 38 -1Q70 -1 75 35Z',
	H:'M0 1H26V42H49V1H75V110H49V66H26V110H0Z',
	R:'M1 110V1H41Q75 1 75 36Q75 59 57 66L79 110H49L32 71H27V110ZM27 24V50H38Q49 50 49 37Q49 24 38 24Z',
	S:'M71 29L48 35Q45 21 34 21Q25 21 25 29Q25 36 46 46Q74 57 74 79Q74 112 36 112Q4 112 0 82L24 75Q26 90 38 90Q48 90 48 81Q48 74 29 65Q1 54 1 32Q1 0 36 0Q65 0 71 29Z',
	I:'M1 1H29V110H1Z',T:'M0 1H73V25H50V110H23V25H0Z',
	A:'M0 110L28 1H57L84 110H56L52 89H31L27 110ZM35 67H48L42 33Z'
}
const widths={J:73,U:76,N:76,K:81,M:91,E:71,C:76,H:75,R:79,S:74,I:30,T:73,A:84}
const colors=[['#ffb16a','#e96b39','#963526'],['#c7ece3','#78b5b9','#3e677e'],['#fff591','#ffbb2b','#d2571c'],['#deebe7','#97aeb2','#546277'],['#fff398','#ffc444','#ed5d29']]
const bolts={J:[[23,11],[62,11],[59,79],[14,85]],U:[[12,12],[63,12],[37,99]],N:[[12,11],[12,99],[65,11],[65,99]],K:[[12,12],[12,99],[58,12],[58,98]],M:[[12,12],[12,99],[79,12],[79,99]],E:[[13,12],[59,12],[13,98],[59,98]],C:[[20,22],[58,18],[22,92],[56,94]],H:[[13,11],[62,11],[13,98],[62,98]]}
function word(text,second=false){
	const pad=second?8:7
	const W=[...text].reduce((v,ch)=>v+widths[ch]+pad,0)-pad
	let x=0,under='',face='',flash=''
	for(const [i,ch] of [...text].entries()){
		const theta=second?0:[-7,-3,-1,2,-2,1,2,5][i]
		const y=second?0:[11,5,2,1,0,3,4,9][i]
		const t=`translate(${x} ${y}) rotate(${theta} ${widths[ch]/2} 56)`
		const path=`<path fill-rule="evenodd" d="${glyphs[ch]}"`
		under+=`<g transform="${t}">${path} stroke="#211922" stroke-width="${second?17:12}"/><g transform="translate(0 6)">${path} stroke="#211922" stroke-width="${second?17:12}"/></g></g>`
		face+=`<g transform="${t}">${path} fill="url(#metal${second?4:[0,1,2,3,0,3,1,0][i]})" stroke="#543329" stroke-width="2.5"/>
		<clipPath id="clip${second}${i}">${path}/></clipPath><g clip-path="url(#clip${second}${i})">
		${path} fill="none" stroke="#fffbd9" stroke-opacity=".59" stroke-width="5" transform="translate(1 3)"/>
		<path fill="#fff6c4" opacity=".15" d="M-10 61L90 25V-12H-10Z"/>
		${second?'':`<path fill="url(#pits)" d="M0 0H100V116H0Z"/><path fill="#632f29" opacity=".46" transform="translate(${i*7%34} ${(i*39)%76+9})" d="M0 1l3-1 2 2 7-2-9 7 -3-1zM15 6l4 2-5 2z"/>`}
		</g>${second?'':bolts[ch].map(([u,v])=>`<use href="#bolt" x="${u}" y="${v}"/>`).join('')}</g>`
		if(ch==='H')flash=`<g transform="${t}"><rect x="-3" y="42" width="81" height="25" rx="2" stroke="#281927" stroke-width="4" fill="url(#hazard)"/></g>`
		x+=widths[ch]+pad
	}
	const scale=second?.654:1
	return `<g transform="translate(${365-W*scale*.5} ${second?153:21}) scale(${scale})">${under}${face}${flash}</g>`
}
export const logo=`<svg viewBox="0 0 730 253" role="img" aria-label="JunkMech Resistance" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
<defs>
${colors.map(([top,mid,end],i)=>`<linearGradient id="metal${i}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${top}"/><stop offset=".44" stop-color="${mid}"/><stop offset="1" stop-color="${end}"/></linearGradient>`).join('')}
<pattern id="pits" width="27" height="42" patternUnits="userSpaceOnUse"><path d="M4 1l2 1-3 2zM19 14l4 1-2 2h-1zM12 34l-4 2 1 1z" fill="#362532" opacity=".23"/><circle cx="24" cy="39" r="1" fill="#fff3bb" opacity=".57"/></pattern>
<pattern id="hazard" width="24" height="24" patternTransform="rotate(26)" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#342933"/><rect width="12" height="24" fill="#ffc32f"/></pattern>
<g id="bolt"><circle cy="1.3" r="5.3" fill="#572e27"/><circle r="4.35" fill="url(#metal3)" stroke="#312636" stroke-width="1.25"/><circle cx="-1.2" cy="-1.6" r="1.35" fill="#fffbca"/></g>
<g id="cog"><circle r="29" fill="#291d25" stroke="#291d25" stroke-width="18" stroke-dasharray="10 8.22"/><circle r="25" fill="#85989d" stroke="#85989d" stroke-width="14" stroke-dasharray="8 7.71"/><circle r="16" fill="#2a202a" stroke="#dfd4aa" stroke-width="3"/><circle r="8.5" fill="url(#metal3)"/></g>
</defs>
<path d="M73 106L117 198H615L659 106Z" fill="#30222a" stroke="#1d1420" stroke-width="8"/>
<path d="M99 151L124 203H615L633 152Z" fill="url(#hazard)"/>
<use href="#cog" x="93" y="184"/><use href="#cog" x="637" y="184"/>
${word('JUNKMECH')}${word('RESISTANCE',true)}</svg>`
