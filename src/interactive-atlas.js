const ATLAS_BOOK=/* ATLAS_DATA */,AC=window.DQM_ATLAS;
let ATLAS=AC.findAtlas(ATLAS_BOOK,'沙漠世界')||ATLAS_BOOK;
function switchAtlas(world){const next=AC.findAtlas(ATLAS_BOOK,world);if(!next)return;ATLAS=next;mapWorld=world;atlasState.focusMap='';atlasState.monster=null;atlasState.zone='';atlasState.q='';atlasState.family='';atlasState.rank='';atlasState.view={x:0,y:0,w:ATLAS.width,h:ATLAS.height};}
function atlasCurrentPlaces(){return D.maps.filter(m=>m.world===ATLAS.world);}
const atlasState={focusMap:'',monster:null,zone:'',q:'',family:'',rank:'',view:{x:0,y:0,w:900,h:720}};
let atlasIgnoreClick=false;
function atlasLocations(id){return AC.locations(ATLAS,D.maps,id);}
function atlasIcon(type){const icons={
 tower:'<path d="M-19 24V-24H-24V-31H24V-24H19V24Z" fill="#e6dcc0"/><path d="M-6 24V9H6V24M-5-16H5M-5-4H5"/>',
 temple:'<path d="M-32-12L0-32 32-12ZM-29 24H29M-22-8V20M-7-8V20M7-8V20M22-8V20" fill="#e4dcba"/>',
 volcano:'<path d="M-34 24L-11-23 11-23 34 24Z" fill="#ae8471"/><path d="M-11-23L0-10 11-23M0-10L7 10" stroke="#c96c37" stroke-width="7"/>',
 ship:'<path d="M-32 9H32L19 26H-18Z" fill="#a89374"/><path d="M0 9V-32L26-3H0Z" fill="#f6f0d8"/>',
 beast:'<path d="M-28 12Q-35-25-3-25Q25-25 27 10L32 23 16 24 13 3M-18 9V25M5 9V25" fill="#b3a28b"/>',
 portal:'<ellipse cx="0" cy="-9" rx="14" ry="22" fill="#eef6dc" stroke="#2c6a57" stroke-width="6"/><path d="M-24 17H24"/>',
 village:'<path d="M-22 0L-7-15 7 0M-20 0V19H7V0M3-8L17-22 31-8M7-8V12H27V-8" fill="#fff5dc"/>',
 town:'<path d="M-25 19V-14H-15V-23H-5V-14H7V-23H17V-14H27V19ZM-5 19V4H7V19" fill="#fff5dc"/>',
 cave:'<path d="M-28 18Q-29-23 0-26Q29-23 28 18Z" fill="#b09266"/><path d="M-13 18V1Q0-18 13 1V18" fill="#4f5142"/>',
 lake:'<ellipse cy="-2" rx="30" ry="18" fill="#89c0b8"/><path d="M-19-3Q-10-9 0-3T19-3M-13 7Q0 1 13 7" stroke="#e5f2d5"/>',
 palm:'<path d="M-6 22L3-16M3-16Q-19-33-28-10M3-16Q28-34 34-9M3-16Q10-40 23-33M3-16Q-9-40-22-30" stroke="#507b4d" stroke-width="7"/><ellipse cy="25" rx="28" ry="6" fill="#a8c784" stroke="none"/>',
 pyramid:'<path d="M-36 24L0-32 36 24Z" fill="#f2cf7d"/><path d="M0-32L9 24H36Z" fill="#b88e46"/><path d="M-6 24V12H5V24"/>'
 };return icons[type]||icons.cave;}
function atlasTerrain(){if(ATLAS.theme!=='desert')return atlasWorldTerrain();return `<defs><pattern id="atlas-sand" width="52" height="43" patternUnits="userSpaceOnUse"><path d="M8 30q12-8 23-2" fill="none" stroke="#c8ac70" stroke-opacity=".25" stroke-width="2"/></pattern><pattern id="atlas-hatch" width="15" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V15" stroke="#b37829" stroke-opacity=".16" stroke-width="5"/></pattern></defs>
 <rect width="900" height="720" fill="#f3f0e5"/>
 <path class="atlas-land" d="${ATLAS.zones[0].shape}" fill="#e5cd91" stroke="#9c8860" stroke-width="6"/>
 <path d="M100 65Q155 42 245 68L299 135 287 205 249 267 172 300 88 281 70 243 87 155Z" fill="#bacb89"/>
 <path d="M245 65L375 53 430 88 401 165 371 223 304 204 277 150Z M280 234L335 252 321 304 295 355 276 414 241 399 250 350 219 317Z M455 68L480 107 510 121 526 75Z M779 76L812 140 793 209 814 264 793 275 765 194Z M805 366L818 433 795 489 770 475Z" fill="#b49a6e" stroke="#a38b62" stroke-width="4"/>
 <path d="${ATLAS.zones[0].shape}" fill="url(#atlas-sand)"/>
 <path d="M153 127Q143 186 147 242Q134 284 169 308T222 353Q180 387 196 433T192 541M192 530Q268 492 322 514T431 506Q462 465 511 445T570 385M570 385Q581 337 555 288L538 234M580 390Q661 351 773 322M555 440Q640 459 688 549" fill="none" stroke="#b69760" stroke-width="14" stroke-linecap="round" opacity=".55"/>
 <path d="M153 127Q143 186 147 242Q134 284 169 308T222 353Q180 387 196 433T192 541M192 530Q268 492 322 514T431 506Q462 465 511 445T570 385M570 385Q581 337 555 288L538 234M580 390Q661 351 773 322M555 440Q640 459 688 549" fill="none" stroke="#fff1c2" stroke-width="7" stroke-linecap="round"/>
 <ellipse cx="538" cy="213" rx="64" ry="40" fill="#b6c7a3" opacity=".65"/><ellipse cx="538" cy="213" rx="43" ry="25" fill="#86b8b2"/>
 <ellipse cx="570" cy="392" rx="52" ry="26" fill="#afc88a"/><ellipse cx="580" cy="396" rx="20" ry="11" fill="#7fb9b0"/>
 <g fill="#b49a6e" stroke="#a18a63" stroke-width="3"><path d="M366 434l-15-19 8-28 20 3 14 20-8 22ZM436 387l-15-14 6-33 20-6 18 21-9 29ZM506 563l-16-12 7-24 23 3 6 21Z"/></g>
 <g fill="#c9af79" stroke="#9f8b63" stroke-width="3"><path d="M325 486h24v21h-24zM372 477h17v28h-17zM398 515h24v18h-24z"/></g>
 <path d="M160 229L276 174" stroke="#6a7758" stroke-width="3" stroke-dasharray="6 5"/><text x="659" y="122" class="atlas-geography">北部沙漠</text><text x="650" y="458" class="atlas-geography">南部沙漠</text>
 <g transform="translate(845 80)" fill="#476350"><path d="M0-22L-9 3 0-2 9 3Z"/><text y="29" text-anchor="middle" font-size="20">北</text></g>`;}
function focusedHits(){
 return atlasState.monster ? atlasLocations(atlasState.monster).filter(h=>h.map===atlasState.focusMap) : [];
}
function atlasRouteLinks(monster){
 const other=monster.acquisition.encounters.filter(e=>e.map!==atlasState.focusMap&&!e.disputed);
 const precise=other.filter(e=>e.position);
 const routes=precise.length?precise:other.filter(e=>e.candidateSpot);
 const used=new Set();
 return routes.flatMap(e=>{
  if(used.has(e.map))return [];
  used.add(e.map);
  const map=D.maps.find(m=>m.id===e.map);
  return '<button class="atlas-location" data-route-map="'+esc(e.map)+'" data-route-monster="'+monster.id+'"><strong>'+esc(map.name)+'</strong><span>'+esc(e.position||'候选容器：'+e.candidateSpot)+'</span></button>';
 }).join('');
}
function caveSearchDiagram(map,hit){
 const guide=map?.caveGuide;
 if(!guide||!hit.legacyAreas?.length)return '';
 const areas=guide.areas.filter(area=>area.monsters.includes(hit.monster));
 const markers=areas.map((area,i)=>`<g transform="translate(${area.x*3} ${area.y*1.5})"><circle r="9"/><text y="4">${i+1}</text></g>`).join('');
 const legend=areas.map((area,i)=>`<span>${i+1} · ${esc(area.label)}</span>`).join('');
 return `<figure class="cave-search"><figcaption>洞内搜索方位 <small>3DS 版参考</small></figcaption><svg viewBox="0 0 300 150" role="img" aria-label="${esc(map.name+'，'+hit.legacyAreas.join('、'))}"><path class="cave-grid" d="M100 0V150M200 0V150M0 50H300M0 100H300"/><text class="cave-north" x="284" y="18">北↑</text>${markers}<text class="cave-entry" x="${guide.entryX*3}" y="${guide.entryY*1.5}">${esc(guide.entry)}</text></svg><div>${legend}</div><small>SP 版洞内分区待验证。 <a href="${esc(guide.source)}" target="_blank" rel="noopener noreferrer">对照原图 ↗</a></small></figure>`;
}
function atlasRouteDetails(m){
 const hit=focusedHits()[0];
 if(!hit)return '';
 const links=hit.position?'':atlasRouteLinks(m);
 const map=D.maps.find(p=>p.id===hit.map);
 const hintLink=hit.hintSource?'<a class="link-button" href="'+esc(hit.hintSource)+'" target="_blank" rel="noopener noreferrer">搜索线索来源 ↗</a>':'';
 return caveSearchDiagram(map,hit)+hintLink+(links?'<details open><summary>其他可查地点</summary>'+links+'</details>':'')+(map?.url?'<a class="link-button" href="'+esc(map.url)+'" target="_blank" rel="noopener noreferrer">查看地点原图 ↗</a>':'');
}
function atlasOverlay(){const hits=focusedHits().filter(h=>!h.disputed);const active=new Set(atlasState.zone?[atlasState.zone]:hits.flatMap(l=>l.zones));return ATLAS.zones.filter(z=>active.has(z.id)).map(z=>z.shape?`<path class="atlas-highlight ${z.id==='field'?'atlas-wide':''}" data-zone="${z.id}" role="button" tabindex="0" aria-label="查看${esc(z.label)}的怪物" d="${z.shape}"/>`:`<ellipse class="atlas-highlight" cx="${ATLAS.landmarks.find(l=>(l.target||l.id)===z.id)?.x??z.x}" cy="${ATLAS.landmarks.find(l=>(l.target||l.id)===z.id)?.y??z.y}" rx="42" ry="36"/>`).join('')+ATLAS.landmarks.map(z=>{const isActive=active.has(z.target||z.id),labelWidth=Math.max(100,z.label.length*24+18);return `<g class="atlas-landmark ${isActive?'on':''}" ${z.decorative?'aria-hidden="true"':`data-zone="${z.id}" role="button" tabindex="0" aria-label="查看${esc(z.label)}的怪物"`} transform="translate(${z.x} ${z.y}) scale(.68)"><title>${esc(z.label)}</title><circle r="39" fill="${isActive?'#fff3c2':'#f9f3dc'}" fill-opacity=".9" stroke="${isActive?'#c28427':'#c1b289'}" stroke-width="2"/><g stroke="#5c6048" stroke-width="3" stroke-linejoin="round">${atlasIcon(z.icon)}</g><rect x="${-labelWidth/2}" y="36" rx="9" width="${labelWidth}" height="34"/><text y="61" text-anchor="middle">${esc(z.label)}</text></g>`;}).join('')+ATLAS.zones.filter(z=>active.has(z.id)&&!ATLAS.landmarks.some(l=>l.id===z.id)&&z.id!=='field').map(z=>`<g class="atlas-area-label" data-zone="${z.id}" role="button" tabindex="0" aria-label="查看${esc(z.label)}的怪物" transform="translate(${z.bounds[0]+z.bounds[2]/2} ${z.bounds[1]+z.bounds[3]/2})"><rect x="-90" y="-18" width="180" height="36" rx="9"/><text text-anchor="middle" y="8">${esc(z.label)}</text></g>`).join('');}
function travelerPanel(){
 const info=ATLAS.travelers;
 if(!info)return '';
 const spots=info.spots.map(([zone,label],i)=>zone
  ? `<li><button type="button" class="link-button" data-zone="${zone}">${esc(label)}</button></li>`
  : `<li>${esc(label)}</li>`).join('');
 const teams=info.teams.map((team,i)=>`<li><strong>组合 ${i+1}</strong><div>${team.map(id=>`<button type="button" class="btn small" data-monster="${id}">${esc(name(byId.get(id)))}</button>`).join('')}</div></li>`).join('');
 return `<details class="traveler-panel"><summary>旅行者位置与队伍</summary><h3>巡查地点</h3><ol>${spots}</ol><a href="${info.map}" target="_blank" rel="noopener noreferrer">查看游戏地图红点 ↗</a> · <a href="https://jippe-game.com/dqm2sp/master-marathon/" target="_blank" rel="noopener noreferrer">巡查路线原图 ↗</a><details><summary>本世界可能遇到的 10 组队伍</summary><ol class="traveler-teams">${teams}</ol></details></details>`;
}
function travelerPins(){
 const spots=ATLAS.travelers?.spots||[];
 const zones=[...new Set(spots.map(([id])=>id).filter(Boolean))];
 return zones.map(id=>{
  const land=ATLAS.landmarks.find(l=>l.id===id);
  const labels=spots.filter(([zone])=>zone===id).map(([,label])=>label).join('、');
  return `<g class="traveler-pin" data-traveler-zone="${id}" tabindex="0" role="button" aria-label="旅行者：${esc(labels)}" transform="translate(${land.x+21} ${land.y-21})"><title>${esc(labels)}</title><circle r="15" fill="#883925" stroke="white" stroke-width="2"/><text text-anchor="middle" y="6" fill="white" font-size="17">旅</text></g>`;
 }).join('');
}
function openTravelerPin(e){
 const pin=e.target.closest('[data-traveler-zone]');
 if(!pin || (e.type==='keydown'&&!['Enter',' '].includes(e.key)))return;
 e.preventDefault();
 const panel=document.querySelector('.traveler-panel');
 panel.open=true;
 const button=panel.querySelector('[data-zone="'+pin.dataset.travelerZone+'"]');
 button?.focus();
}
document.addEventListener('click',openTravelerPin);
document.addEventListener('keydown',openTravelerPin);
function renderInteractiveAtlas(){if(mapWorld&&mapWorld!==ATLAS.world)switchAtlas(mapWorld);mapWorld=ATLAS.world;$('#main').innerHTML=`<div class="atlas-heading"><div><h1>地图找怪</h1><span>${esc(ATLAS.world)}</span></div><select id="interactive-world" aria-label="切换世界">${mapWorlds().map(w=>`<option ${w===ATLAS.world?'selected':''}>${esc(w)}</option>`).join('')}</select></div>${travelerPanel()}<div class="interactive-atlas"><section class="map-workspace" aria-label="${esc(ATLAS.world)}交互地图"><div class="atlas-place-bar"><select id="atlas-place" aria-label="选择地点"><option value="">世界全览</option>${atlasCurrentPlaces().map(p=>`<option value="${p.id}" ${ATLAS.zones.find(z=>z.id===atlasState.zone)?.map===p.id?'selected':''}>${esc(p.name)} · ${p.entries.length} 条记录</option>`).join('')}</select><span>${atlasCurrentPlaces().length} 个地点</span></div><div class="map-topline"><span id="atlas-status" aria-live="polite"></span><button class="link-button" data-atlas-clear>世界全览</button></div><div class="map-canvas"><svg id="interactive-map" viewBox="${Object.values(atlasState.view).join(' ')}" role="group" aria-label="${esc(ATLAS.world)}，可拖动和缩放" tabindex="0">${atlasTerrain()}<g id="atlas-overlay">${atlasOverlay()}</g><g id="atlas-travelers">${travelerPins()}</g><g id="atlas-pins">${atlasPins()}</g></svg><div class="map-zoom"><button data-atlas-zoom="in" aria-label="放大地图">＋</button><button data-atlas-zoom="out" aria-label="缩小地图">−</button><button data-atlas-fit aria-label="定位当前怪物">◎</button></div><span class="map-scale-note">${ATLAS.layout==='diagram'?'区域导航 · 非地理比例':'中文方位示意 · 非等比例'}</span></div><div id="atlas-selection" aria-live="polite"></div></section><aside class="map-roster"><div class="map-roster-heading"><h2 id="atlas-list-title">寻找怪物</h2><span id="atlas-count"></span></div><label class="search"><span aria-hidden="true">⌕</span><input id="atlas-monster-search" type="search" aria-label="地图怪物搜索" placeholder="搜全部世界的怪物 / 编号" value="${esc(atlasState.q)}"></label><div class="map-roster-filters"><select id="atlas-family" aria-label="地图系别筛选"><option value="">全部系别</option>${D.families.slice(1).map((v,i)=>`<option value="${i+1}" ${atlasState.family===String(i+1)?'selected':''}>${v}</option>`).join('')}</select><select id="atlas-rank" aria-label="地图阶级筛选"><option value="">全部阶级</option>${RANK_ORDER.map(v=>`<option ${atlasState.rank===v?'selected':''}>${v}</option>`).join('')}</select></div><div id="atlas-search-scope"></div><div id="atlas-roster"></div></aside></div><details class="atlas-source"><summary>地图依据</summary><p>${ATLAS.precision}。色块表示方向范围；洞窟标记表示地点入口，不代表洞内刷怪坐标。未细分范围的记录只高亮整个世界。</p>${ATLAS.sources.map(s=>`<a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.label} ↗</a>`).join(' · ')}</details>`;updateAtlas();bindAtlasGestures();}
function updateAtlas(){const placeSelect=$('#atlas-place');if(placeSelect)placeSelect.value=atlasState.focusMap||ATLAS.zones.find(z=>z.id===atlasState.zone)?.map||'';const hits=atlasState.monster?atlasLocations(atlasState.monster):[];const m=byId.get(atlasState.monster),z=ATLAS.zones.find(z=>z.id===atlasState.zone);$('#atlas-overlay').innerHTML=atlasOverlay();$('#atlas-pins').innerHTML=atlasPins();$('#atlas-status').textContent=m?name(m)+' · '+(focusedHits()[0]?.mapName||''):z?z.label:'点怪物，查看位置';$('#atlas-selection').innerHTML=m?`<div class="atlas-selected-monster">${image(m)}<div><strong>${esc(name(m))}</strong><small>${D.families[m.family]} · ${m.rank}</small></div><button class="btn small" data-monster="${m.id}">合成材料</button></div>${atlasRouteDetails(m)}${atlasOtherWorldButtons(m.id)}<div class="atlas-location-list">${hits.map((h,i)=>`<button class="atlas-location" aria-pressed="${h.map===atlasState.focusMap}" data-atlas-location="${i}"><strong>${h.disputed?'SP 出没存疑':h.spScope?h.spScope:h.precision==='world'?'仅确认世界':h.precision==='entrance'?'地点内':'出没范围'} · ${esc(h.mapName)}</strong><span>${esc([h.description,h.candidateSpot?'先查容器：'+h.candidateSpot:null,h.searchHint,...encounterSearchNotes(h).filter(n=>!h.legacyAreas||!n.startsWith('3DS'))].filter(Boolean).join(" · "))}</span><small>${esc(h.condition)}</small></button>`).join('')}</div>`:z?`<div class="atlas-region-caption"><strong>${esc(z.label)}</strong><span>${z.precision==='entrance'?'地点内记录，尚未细分楼层':z.id==='field'?'此列表仅收录尚未细分野外范围的记录':'已收录的区域记录'}</span><button class="link-button" data-atlas-clear>全部地点</button></div>`:'<div class="atlas-quick"><span>试着找</span>'+AC.zoneMonsters(ATLAS,D.maps,'').sort((a,b)=>byId.get(a).no-byId.get(b).no).slice(0,3).map(id=>`<button data-atlas-monster="${id}">${image(byId.get(id))}${esc(name(byId.get(id)))}</button>`).join('')+'</div>';renderAtlasRoster();}
function renderAtlasRoster(){const across=!!atlasState.q.trim(),allowed=new Set(across?D.maps.flatMap(p=>p.entries.map(e=>e.monster)):AC.zoneMonsters(ATLAS,D.maps,atlasState.zone)),list=C.filterCatalog(D.monsters,{q:atlasState.q,family:atlasState.family,rank:atlasState.rank},save).filter(m=>allowed.has(m.id)).sort((a,b)=>a.no-b.no);$('#atlas-count').textContent=list.length+' 种';$('#atlas-search-scope').textContent=across?'全部世界的搜索结果':'';$('#atlas-list-title').textContent=across?'搜索结果':atlasState.zone?(ATLAS.zones.find(z=>z.id===atlasState.zone)?.label||'此区域'):'寻找怪物';$('#atlas-roster').innerHTML=list.map(m=>{const hits=atlasLocations(m.id),detail=hits.find(h=>h.precision!=='world'),worlds=AC.monsterWorlds(ATLAS_BOOK,D.maps,m.id);return `<button class="atlas-roster-item ${atlasState.monster===m.id?'selected':''}" data-atlas-monster="${m.id}" aria-pressed="${atlasState.monster===m.id}" aria-label="在地图定位${esc(name(m))}">${image(m)}<span><strong>${esc(name(m))}</strong><small>${D.families[m.family]} · ${m.rank} · ${across?esc(worlds.join(' / ')):detail?esc(detail.mapName):esc(ATLAS.world+'野外')}</small></span><span class="atlas-locate">⌖</span></button>`}).join('')||'<div class="map-empty">'+(atlasState.q||atlasState.family||atlasState.rank?'暂无匹配记录':'此地点未收录野外怪物')+'<button class="link-button" data-atlas-reset-filters>清空筛选</button></div>';}
function setAtlasView(v){atlasState.view=AC.clampView(ATLAS,v);$('#interactive-map')?.setAttribute('viewBox',Object.values(atlasState.view).join(' '));}
function fitAtlas(ids){const v=AC.fitZones(ATLAS,ids),w=Math.max(620,v.w);setAtlasView({x:v.x+(v.w-w)/2,y:v.y+(v.h-w*.8)/2,w});}
function selectAtlasMonster(id){const worlds=AC.monsterWorlds(ATLAS_BOOK,D.maps,id);if(!worlds.length)return;if(!worlds.includes(ATLAS.world)){switchAtlas(worlds[0]);renderInteractiveAtlas();}atlasState.monster=Number(id);atlasState.zone='';const hits=atlasLocations(id);atlasState.focusMap=(hits.find(h=>h.position)||hits.find(h=>h.candidateSpot)||hits[0])?.map||'';fitAtlas(focusedHits().flatMap(h=>h.zones));updateAtlas();if(innerWidth<=720)$('.map-workspace').scrollIntoView({block:'start',behavior:'smooth'});}
function zoomAtlas(factor,anchor={x:.5,y:.5}){const v=atlasState.view,w=Math.max(225,Math.min(900,v.w*factor)),h=w*.8;setAtlasView({x:v.x+(v.w-w)*anchor.x,y:v.y+(v.h-h)*anchor.y,w});}
function atlasToMonster(mapId,monster){const target=AC.resolveTarget(ATLAS_BOOK,D.maps,mapId,monster);if(!target)return;switchAtlas(target.atlas.world);mapPlace=mapId;mapSearch='';atlasState.monster=target.monster;atlasState.focusMap=target.monster?mapId:'';atlasState.zone=target.monster?'':target.zone;atlasState.view=AC.fitZones(ATLAS,target.zones);closeModal();state.view='maps';shell();window.scrollTo(0,0);}
function bindAtlasGestures(){const svg=$('#interactive-map'),pointers=new Map();let last=null,pinched=false,moved=false;
 let touchPair=null;
 const pair=e=>({x:(e.touches[0].clientX+e.touches[1].clientX)/2,y:(e.touches[0].clientY+e.touches[1].clientY)/2,d:Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY)});
 svg.addEventListener('touchstart',e=>{touchPair=e.touches.length===2?pair(e):null;if(touchPair)e.preventDefault();},{passive:false});
 svg.addEventListener('touchmove',e=>{if(e.touches.length!==2)return;e.preventDefault();const p=pair(e);if(touchPair){zoomAtlas(touchPair.d/p.d);const rect=svg.getBoundingClientRect(),scale=Math.min(rect.width/atlasState.view.w,rect.height/atlasState.view.h);setAtlasView({...atlasState.view,x:atlasState.view.x-(p.x-touchPair.x)/scale,y:atlasState.view.y-(p.y-touchPair.y)/scale});}touchPair=p;atlasIgnoreClick=true;},{passive:false});
 svg.addEventListener('touchend',()=>{touchPair=null;});
 const point=e=>({x:e.clientX,y:e.clientY});const distance=()=>{const p=[...pointers.values()];return Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);};
 svg.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button!==0)return;pointers.set(e.pointerId,point(e));moved=false;atlasIgnoreClick=false;if(pointers.size===2){last={distance:distance()};pinched=true;}else{last=point(e);pinched=false;}});
 svg.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const prev=pointers.get(e.pointerId);pointers.set(e.pointerId,point(e));const rect=svg.getBoundingClientRect();if(pointers.size===2){const d=distance();if(last?.distance)zoomAtlas(last.distance/d);last={distance:d};moved=true;}else if(last&&!pinched){const dx=e.clientX-prev.x,dy=e.clientY-prev.y;if(Math.abs(dx)+Math.abs(dy)>2){moved=true;svg.setPointerCapture(e.pointerId);}const scale=Math.min(rect.width/atlasState.view.w,rect.height/atlasState.view.h);setAtlasView({...atlasState.view,x:atlasState.view.x-dx/scale,y:atlasState.view.y-dy/scale});last=point(e);}});
 const end=e=>{pointers.delete(e.pointerId);if(moved)atlasIgnoreClick=true;if(!pointers.size){last=null;pinched=false;}};svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
 svg.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoomAtlas(e.deltaY>0?1.15:1/1.15);},{passive:false});
 svg.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'].includes(e.key)){e.preventDefault();if(['+','=','-'].includes(e.key))return zoomAtlas(e.key==='-'?1.25:.8);const v=atlasState.view;setAtlasView({...v,x:v.x+({'ArrowLeft':-1,'ArrowRight':1}[e.key]||0)*v.w*.1,y:v.y+({'ArrowUp':-1,'ArrowDown':1}[e.key]||0)*v.h*.1});}else if(['Enter',' '].includes(e.key)&&e.target.closest('[data-zone]')){e.preventDefault();e.target.closest('[data-zone]').dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
}
document.addEventListener('click',e=>{const target=e.target.closest('[data-zone],button');if(!target)return;if(target.hasAttribute('data-zone')){if(atlasIgnoreClick){atlasIgnoreClick=false;return;}const rawId=target.dataset.zone,id=ATLAS.landmarks.find(l=>l.id===rawId)?.target||rawId;if(!ATLAS.zones.some(z=>z.id===id))return;atlasState.q='';atlasState.family='';atlasState.rank='';$('#atlas-monster-search').value='';$('#atlas-family').value='';$('#atlas-rank').value='';atlasState.focusMap='';atlasState.monster=null;atlasState.zone=id;fitAtlas([id]);updateAtlas();return;}atlasIgnoreClick=false;if(target.hasAttribute('data-route-map')){atlasToMonster(target.dataset.routeMap,+target.dataset.routeMonster);return;}if(target.hasAttribute('data-atlas-monster'))selectAtlasMonster(target.dataset.atlasMonster);if(target.hasAttribute('data-atlas-clear')){atlasState.focusMap='';atlasState.monster=null;atlasState.zone='';fitAtlas([]);updateAtlas();}if(target.hasAttribute('data-atlas-zoom'))zoomAtlas(target.dataset.atlasZoom==='in'?.75:1.3333);if(target.hasAttribute('data-atlas-fit'))fitAtlas(atlasState.monster?focusedHits().flatMap(h=>h.zones):[atlasState.zone]);if(target.hasAttribute('data-atlas-location')){const h=atlasLocations(atlasState.monster)[+target.dataset.atlasLocation];if(h){atlasState.focusMap=h.map;fitAtlas(h.zones);updateAtlas();}}if(target.hasAttribute('data-atlas-reset-filters')){atlasState.q='';atlasState.family='';atlasState.rank='';renderInteractiveAtlas();}});
document.addEventListener('input',e=>{if(e.target.id==='atlas-monster-search'){atlasState.q=e.target.value;renderAtlasRoster();}});
document.addEventListener('change',e=>{if(e.target.id==='atlas-family'||e.target.id==='atlas-rank'){atlasState[e.target.id==='atlas-family'?'family':'rank']=e.target.value;renderAtlasRoster();}if(e.target.id==='interactive-world'){switchAtlas(e.target.value);mapPlace=D.maps.find(m=>m.world===mapWorld).id;renderMaps();}});

function atlasOtherWorldButtons(id){const worlds=AC.monsterWorlds(ATLAS_BOOK,D.maps,id);return worlds.length>1?'<div class="atlas-other-worlds"><span>也出现在</span>'+worlds.filter(w=>w!==ATLAS.world).map(w=>'<button data-atlas-world="'+esc(w)+'" data-focus-monster="'+id+'">'+esc(w)+'</button>').join('')+'</div>':'';}
function atlasWorldTerrain(){const themes={water:['#e0eef0','#659aa6'],ice:['#edf4f5','#8ba6ae'],sky:['#e8eff0','#8f9e8d'],forest:['#f2f2e5','#7c9068'],rift:['#eeebf3','#7d738d'],lava:['#f4e8db','#9c8068'],metal:['#edf0ec','#8d9d8f']},[bg,stroke]=themes[ATLAS.theme]||themes.forest;return '<defs><pattern id="atlas-hatch" width="15" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V15" stroke="#b37829" stroke-opacity=".16" stroke-width="5"/></pattern></defs><rect width="900" height="720" fill="'+bg+'"/>'+ATLAS.terrain.map(p=>'<path d="'+p.d+'" fill="'+p.fill+'" stroke="'+stroke+'" stroke-width="4" stroke-linejoin="round"/>').join('')+(ATLAS.links||[]).map(([a,b])=>{a=ATLAS.landmarks.find(l=>l.id===a);b=ATLAS.landmarks.find(l=>l.id===b);return '<path d="M'+a.x+' '+a.y+'L'+b.x+' '+b.y+'" stroke="#668459" stroke-width="5" stroke-dasharray="9 8"/>'}).join('')+(ATLAS.layout==='diagram'?'<text x="450" y="38" text-anchor="middle" class="atlas-geography">'+esc(ATLAS.title)+'</text>':'<g transform="translate(850 70)" fill="#476350"><path d="M0-22L-9 3 0-2 9 3Z"/><text y="29" text-anchor="middle" font-size="20">北</text></g>');}
document.addEventListener('change',e=>{if(e.target.id==='atlas-place'){atlasState.focusMap='';atlasState.monster=null;atlasState.zone=ATLAS.zones.find(z=>z.map===e.target.value)?.id||'';atlasState.q='';atlasState.family='';atlasState.rank='';atlasState.view=AC.fitZones(ATLAS,[atlasState.zone]);renderInteractiveAtlas();}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-atlas-world]');if(b){const id=+b.dataset.focusMonster;switchAtlas(b.dataset.atlasWorld);renderInteractiveAtlas();selectAtlasMonster(id);}});

function atlasPins(){
 const hits=focusedHits().filter(h=>!h.disputed),ids=new Set(hits.flatMap(h=>h.zones));
 return ATLAS.zones.filter(z=>ids.has(z.id)&&z.precision!=='world'&&z.id!=='field').map((z,i)=>{
  const l=ATLAS.landmarks.find(l=>(l.target||l.id)===z.id),x=l?.x??z.x??(z.bounds[0]+z.bounds[2]/2),y=l?.y??z.y??(z.bounds[1]+z.bounds[3]/2);
  return '<g class="atlas-pin" transform="translate('+x+' '+y+')" aria-label="出没地点 '+(i+1)+'：'+esc(z.label)+'"><circle r="37"/><circle class="atlas-pin-ring" r="48"/><path d="M0-28L-11-47H11Z"/><rect x="-45" y="-74" width="90" height="29" rx="14"/><text y="-54" text-anchor="middle">'+(z.precision==='entrance'?'入口':'区域')+'</text></g>';
 }).join('');
}
