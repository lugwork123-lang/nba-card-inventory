// --------------------------- Power & Rarity ---------------------------
const POWER_MULTIPLIER = 10;
const TAG_BONUSES = { "CURRENT":0,"ROOKIE":20,"CLASSIC":50,"ALL-DEFENSE":75,"ALL-STAR":50,"ALL-NBA":100,"DPOY":120,"MVP":150 };
const RARITY_PERCENT = { "Common":0.05, "Rare":0.10, "Epic":0.15, "Legendary":0.25 };

function formatPowerShort(num){
  if(num>=1_000_000) return (num/1_000_000).toFixed(2)+"M";
  if(num>=1_000) return (num/1_000).toFixed(2)+"K";
  return num.toString();
}

// --------------------------- Calculate Power ---------------------------
function calculatePower(player){
  // Base power
  const attrValues = Object.values(player.attributes);
  const avg = attrValues.reduce((a,b)=>a+b,0)/attrValues.length;
  const tagBonus = player.tags.reduce((sum,t)=>sum + (TAG_BONUSES[t]||0),0);
  let base = (avg*100 + tagBonus) * POWER_MULTIPLIER;

  // Shoe bonus
  if(player.equipped.shoe){
    let shoeSum = Object.values(player.equipped.shoe.bonuses).reduce((a,b)=>a+b,0)*100;
    base *= (1 + RARITY_PERCENT[player.equipped.shoe.rarity] + shoeSum/10000);
  }

  // Mentor bonuses
  player.equipped.mentors.forEach(m=>{
    let mentorSum = Object.values(m.bonuses).reduce((a,b)=>a+b,0)*100;
    base *= (1 + RARITY_PERCENT[m.rarity] + mentorSum/10000);
  });

  return Math.round(base);
}

// --------------------------- Generate Inventory ---------------------------
const inventory = document.getElementById("inventory");
players.forEach(p=>{
  const power = calculatePower(p);

  const card = document.createElement("div");
  card.className = "card";
  card.dataset.power = power;
  card.dataset.name = p.name;
  card.dataset.tags = p.tags.join(" ");

  card.innerHTML = `
    <img class="player-photo" src="${p.image}" alt="${p.name}">
    <div class="card-info">
      <div class="player-name">${p.name}</div>
      <div class="player-position">${p.position}</div>
      <div class="player-tags">#${p.tags.join(" #")}</div>
    </div>
    <div class="power-badge">${formatPowerShort(power)}</div>
    ${p.equipped.shoe ? `<img src="${p.equipped.shoe.image}" class="shoe-icon">` : ''}
    ${p.equipped.mentors.map(m=>`<img src="${m.image}" class="mentor-icon">`).join('')}
  `;

  card.addEventListener("click", ()=>openModal(p));
  inventory.appendChild(card);
});

// --------------------------- Modal ---------------------------
const modal = document.getElementById("player-modal");
const modalContent = document.getElementById("modal-content");
const closeBtn = document.getElementById("close-modal");

function openModal(player){
  const power = calculatePower(player);

  // Generate badges
  const badgeHTML = player.tags.map(t=>`<div class="badge" data-tag="${t}">#${t}</div>`).join("");

  // Modal content
  modalContent.innerHTML = `
    <div class="modal-header">
      <img src="${player.image}" alt="${player.name}">
      <h2>${player.name}</h2>
      <p style="color:#FDB927; font-size:0.85em;">${player.position} | ${player.team}</p>
      <img src="${player.teamLogo}" style="width:40px;margin-top:4px;">
      <div class="badge-container">${badgeHTML}</div>
    </div>
    <div class="power-display">${power.toLocaleString()}</div>
    <!-- TODO: Add dynamic shoe/mentor equip UI here -->
  `;

  // Attribute bars
  Object.entries(player.attributes).forEach(([attr,val])=>{
    const attrDiv = document.createElement("div");
    attrDiv.className = "attribute";
    attrDiv.innerHTML = `${attr.charAt(0).toUpperCase() + attr.slice(1)} <div class="bars" data-value="${val}"></div>`;
    modalContent.appendChild(attrDiv);

    const bars = attrDiv.querySelector(".bars");
    for(let i=0;i<10;i++){
      const seg = document.createElement("div");
      seg.classList.add("bar");
      if(i<val) seg.classList.add("active");
      bars.appendChild(seg);
    }
  });

  modal.classList.add("active");
}

// --------------------------- Close modal ---------------------------
closeBtn.addEventListener("click", ()=>modal.classList.remove("active"));
modal.addEventListener("click", e=>{if(e.target===modal) modal.classList.remove("active");});

// --------------------------- Search & Sort ---------------------------
const searchInput = document.getElementById('search-input');
searchInput.addEventListener('input', ()=>{
  const term = searchInput.value.toLowerCase();
  document.querySelectorAll('.card').forEach(card=>{
    const name = card.dataset.name.toLowerCase();
    const tags = card.dataset.tags.toLowerCase();
    card.style.display = (name.includes(term) || tags.includes(term)) ? '' : 'none';
  });
});

const sortSelect = document.getElementById('sort-select');
sortSelect.addEventListener('change', ()=>{
  const cards = Array.from(document.querySelectorAll('.card'));
  cards.sort((a,b)=>{
    const aP = parseInt(a.dataset.power);
    const bP = parseInt(b.dataset.power);
    return sortSelect.value==='asc'? aP-bP : bP-aP;
  });
  cards.forEach(c=> inventory.appendChild(c));
});
