// ==================== DOM ELEMENTS ====================
const inventory = document.getElementById("inventory");
const modal = document.getElementById("player-modal");
const modalContent = document.getElementById("modal-content");
const closeBtn = document.getElementById("close-modal");
const searchInput = document.getElementById("search-input");
const sortSelect = document.getElementById("sort-select");

// ==================== POWER & RARITY SETTINGS ====================
const POWER_MULTIPLIER = 10;
const TAG_BONUSES = { "CURRENT":0,"ROOKIE":20,"CLASSIC":50,"ALL-DEFENSE":75,"ALL-STAR":50,"ALL-NBA":100,"DPOY":120,"MVP":150 };
const RARITY_PERCENT = { "Common":0.05, "Rare":0.10, "Epic":0.15, "Legendary":0.25 };

// ==================== FORMAT FUNCTIONS ====================
function formatPowerShort(num){
  if(num>=1_000_000) return (num/1_000_000).toFixed(2)+"M";
  if(num>=1_000) return (num/1_000).toFixed(2)+"K";
  return num.toString();
}

// ==================== CALCULATE POWER ====================
function calculatePower(player){
  const attrAvg = Object.values(player.attributes).reduce((a,b)=>a+b,0) / Object.values(player.attributes).length;
  const tagBonus = player.tags.reduce((sum,t)=>sum + (TAG_BONUSES[t]||0),0);
  let power = (attrAvg*100 + tagBonus) * POWER_MULTIPLIER;

  // Shoe bonuses
  if(player.equipped.shoe){
    const shoeSum = Object.values(player.equipped.shoe.bonuses).reduce((a,b)=>a+b,0);
    power *= (1 + RARITY_PERCENT[player.equipped.shoe.rarity] + shoeSum/100);
  }

  // Mentor bonuses
  player.equipped.mentors.forEach(m=>{
    if(!m) return;
    const mentorSum = Object.values(m.bonuses).reduce((a,b)=>a+b,0);
    power *= (1 + RARITY_PERCENT[m.rarity] + mentorSum/100);
  });

  return Math.round(power);
}

// ==================== RENDER INVENTORY ====================
function renderInventory(){
  inventory.innerHTML = '';
  players.forEach(player => {
    const power = calculatePower(player);

    const card = document.createElement("div");
    card.className = "card";
    card.dataset.power = power;
    card.dataset.name = player.name.toLowerCase();
    card.dataset.tags = player.tags.join(" ").toLowerCase();

    card.innerHTML = `
      <img class="player-photo" src="${player.image}" alt="${player.name}">
      <div class="card-info">
        <div class="player-name">${player.name}</div>
        <div class="player-position">${player.position}</div>
        <div class="player-tags">#${player.tags.join(" #")}</div>
      </div>
      <div class="power-badge">${formatPowerShort(power)}</div>
      ${player.equipped.shoe ? `<img src="${player.equipped.shoe.image}" class="shoe-icon" title="${player.equipped.shoe.name}">` : ''}
      ${player.equipped.mentors.map(m=>m ? `<img src="${m.image}" class="mentor-icon" title="${m.name}">` : '').join('')}
    `;

    card.addEventListener("click", ()=>openModal(player));
    inventory.appendChild(card);
  });
}

// ==================== OPEN MODAL ====================
function openModal(player){
  const power = calculatePower(player);

  const badgeHTML = player.tags.map(t=>`<div class="badge" data-tag="${t}">#${t}</div>`).join("");

  modalContent.innerHTML = `
    <div class="modal-header">
      <img src="${player.image}" alt="${player.name}">
      <h2>${player.name}</h2>
      <p style="color:#FDB927; font-size:0.85em;">${player.position} | ${player.team}</p>
      <img src="${player.teamLogo}" style="width:40px;margin-top:4px;">
      <div class="badge-container">${badgeHTML}</div>
    </div>
    <div class="power-display">${power.toLocaleString()}</div>
    <h3 style="margin-top:12px;">Attributes</h3>
    <div id="attr-container"></div>
    <h3>Equip Shoe</h3>
    <div id="shoe-container" class="equip-grid"></div>
    <h3>Equip Mentors</h3>
    <div id="mentor-container" class="equip-grid"></div>
  `;

  // Render attribute bars
  const attrContainer = document.getElementById("attr-container");
  Object.entries(player.attributes).forEach(([attr,val])=>{
    const div = document.createElement("div");
    div.className = "attribute";
    div.innerHTML = `${attr.charAt(0).toUpperCase() + attr.slice(1)} <div class="bars" data-value="${val}"></div>`;
    attrContainer.appendChild(div);

    const bars = div.querySelector(".bars");
    for(let i=0;i<10;i++){
      const seg = document.createElement("div");
      seg.classList.add("bar");
      if(i<val) seg.classList.add("active");
      bars.appendChild(seg);
    }
  });

  // ==================== Shoes ====================
  const shoeContainer = document.getElementById("shoe-container");
  shoes.forEach(s=>{
    const div = document.createElement("div");
    div.className = "equip-card" + (player.equipped.shoe?.id===s.id ? " equipped" : "");
    div.innerHTML = `
      <img src="${s.image}" class="equip-image">
      <div class="equip-name">${s.name} (${s.rarity})</div>
      <div class="equip-attrs">
        ${Object.entries(s.bonuses).map(([a,v])=>`<div class="attribute">${a}: +${v}</div>`).join('')}
      </div>
      <div class="equip-multiplier">+${(RARITY_PERCENT[s.rarity]*100).toFixed(0)}%</div>
    `;
    div.onclick = ()=>{
      if(player.equipped.shoe?.id===s.id) player.equipped.shoe=null;
      else player.equipped.shoe=s;
      renderInventory();
      openModal(player);
    };
    shoeContainer.appendChild(div);
  });

  // ==================== Mentors ====================
  const mentorContainer = document.getElementById("mentor-container");
  mentors.forEach(m=>{
    if(player.equipped.mentors[1] && m.team!==player.team && !player.equipped.mentors.some(e=>e?.id===m.id)) return;
    const div = document.createElement("div");
    div.className = "equip-card" + (player.equipped.mentors.some(e=>e?.id===m.id) ? " equipped" : "");
    div.innerHTML = `
      <img src="${m.image}" class="equip-image">
      <div class="equip-name">${m.name} (${m.rarity})</div>
      <div class="equip-attrs">
        ${Object.entries(m.bonuses).map(([a,v])=>`<div class="attribute">${a}: +${v}</div>`).join('')}
      </div>
      <div class="equip-multiplier">+${(RARITY_PERCENT[m.rarity]*100).toFixed(0)}%</div>
    `;
    div.onclick = ()=>{
      // Equip logic: first empty slot, then second slot if same team
      if(player.equipped.mentors[0]?.id===m.id) player.equipped.mentors[0]=null;
      else if(player.equipped.mentors[1]?.id===m.id) player.equipped.mentors[1]=null;
      else if(!player.equipped.mentors[0]) player.equipped.mentors[0]=m;
      else player.equipped.mentors[1]=m;
      renderInventory();
      openModal(player);
    };
    mentorContainer.appendChild(div);
  });

  modal.classList.add("active");
}

// ==================== CLOSE MODAL ====================
closeBtn.addEventListener("click", ()=>modal.classList.remove("active"));
modal.addEventListener("click", e=>{if(e.target===modal) modal.classList.remove("active");});

// ==================== SEARCH & SORT ====================
searchInput.addEventListener("input", ()=>{
  const term = searchInput.value.toLowerCase();
  document.querySelectorAll('.card').forEach(card=>{
    const name = card.dataset.name;
    const tags = card.dataset.tags;
    card.style.display = (name.includes(term) || tags.includes(term)) ? '' : 'none';
  });
});

sortSelect.addEventListener("change", ()=>{
  const cards = Array.from(document.querySelectorAll('.card'));
  cards.sort((a,b)=>{
    const aP = parseInt(a.dataset.power);
    const bP = parseInt(b.dataset.power);
    return sortSelect.value==='asc'? aP-bP : bP-aP;
  });
  cards.forEach(c=> inventory.appendChild(c));
});

// ==================== INITIAL RENDER ====================
renderInventory();
