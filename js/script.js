// Replace with your WhatsApp number: country code + number, digits only (no + or spaces)
const WA_NUMBER = "916384170890";
const wa = t => "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(t);

// Public address of the folder that holds local images once the site is deployed,
// e.g. "https://your-name.github.io/yarnbuddy/". Leave "" to resolve relative to this page.
const IMAGE_BASE_URL = "";
// Wording used in the WhatsApp message for each availability status shown on the cards.
const AVAILABILITY_TEXT = { "Available": "In Stock", "Made to Order": "Made to Order", "Out of Stock": "Out of Stock" };
// CSS class of the little coloured dot on the badge for each status.
const BADGE_CLASS = { "Available": "avail", "Made to Order": "mto", "Out of Stock": "oos" };

// k = filter label, name = category name stored in the database (must match the admin dashboard list)
const CATS = [
 {k:"Bags",name:"Crochet Bags",src:"images/categories/bags.webp",e:"👜",c:"--t1",d:"Handbags, mini bags and shoulder bags for everyday carrying."},
 {k:"Toys",name:"Crochet Toys",src:"images/categories/toys.webp",e:"🧸",c:"--t3",d:"Cuddly amigurumi animals, teddy bears and stuffed friends."},
 {k:"Bookmarks",name:"Crochet Bookmarks",src:"images/categories/bookmarks.webp",e:"🔖",c:"--t2",d:"Colourful little markers for readers and book lovers."},
 {k:"Bouquets",name:"Crochet Bouquets",src:"images/categories/bouquets.webp",e:"💐",c:"--t7",d:"Flowers that never wilt, singly or arranged as bouquets."},
 {k:"Kits",name:"Crochet Kits",src:"images/categories/kits.webp",e:"🧶",c:"--t4",d:"Starter and DIY kits with yarn, hook and easy patterns."},
 {k:"Baby Shoes",name:"Baby Shoes",src:"images/categories/baby-shoes.webp",e:"👟",c:"--t6",d:"Soft booties and newborn shoes for tiny feet."},
 {k:"Accessories",name:"Crochet Accessories",src:"images/categories/accessories.webp",e:"🎀",c:"--t5",d:"Scrunchies, keychains, coasters and other handmade extras."}
];
const label = k => (CATS.find(c=>c.k===k)||{name:k}).name;
const catByName = n => CATS.find(c=>c.name===n);

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const money = n => "₹" + Number(n).toLocaleString("en-IN");

let P = [];            // products currently shown (loaded from Supabase)
let active = "All";
let state = "loading"; // loading | ready | error

// Turn a database row into the shape the page uses.
function toProduct(r){
 const cat = catByName(r.category);
 return {
  id: r.id, name: r.name, price: Number(r.price) || 0, desc: r.description || "",
  status: r.availability || "Available",
  cat: cat ? cat.k : r.category,
  e: cat ? cat.e : "🧶", c: cat ? cat.c : "--t1",
  image: r.image_url || "", pos: r.image_position || "center"
 };
}

// Full public URL of a product's photo, or "" when it has none.
function imageUrl(p){
 if(!p.image) return "";
 try{
  if(/^https?:\/\//i.test(p.image)) return p.image;
  return new URL(p.image, IMAGE_BASE_URL || location.href).href;
 }catch(err){ return ""; }
}

function orderLink(p){
 const img = imageUrl(p);
 const lines = [
  "Hello YarnBuddy! I’m interested in this product from your website.",
  "",
  "Product: " + p.name,
  "Category: " + label(p.cat),
  "Price: " + money(p.price),
  "Description: " + p.desc,
  "Availability: " + (AVAILABILITY_TEXT[p.status] || p.status),
  "Product ID: YB-" + String(p.id).replace(/-/g,"").slice(0,6).toUpperCase()
 ];
 if(img) lines.push("Product Image:", img);
 lines.push("", "Please confirm availability and delivery details. Thank you!");
 return wa(lines.join("\n"));
}

function renderCats(){
 $("#cats").innerHTML = CATS.map(c=>`<article class="cat stitch"><div class="art" style="--c:var(${c.c})" aria-hidden="true">${c.src?`<img class="cimg" src="${c.src}" alt="">`:c.e}</div>
  <div class="body"><h3>${c.name}</h3><p>${c.d}</p><button class="btn btn-line" data-cat="${c.k}">Explore ${c.name.replace("Crochet ","")}</button></div></article>`).join("");
}
function renderFilters(){
 $("#filters").innerHTML = ["All",...CATS.map(c=>c.k)].map(k=>`<button class="chip" data-f="${k}" aria-pressed="${k===active}">${k}</button>`).join("");
}
function renderGrid(){
 const grid = $("#grid");
 grid.setAttribute("aria-busy", state==="loading");
 if(state==="loading"){
  grid.innerHTML = `<div class="state" role="status"><span class="spinner" aria-hidden="true"></span><p>Loading our handmade pieces…</p></div>`;
  return;
 }
 if(state==="error"){
  grid.innerHTML = `<div class="state" role="alert"><p>Sorry, we couldn’t load the products right now. Please check your connection and try again.</p><button class="btn btn-line" id="retry">Try again</button></div>`;
  return;
 }
 if(!P.length){
  grid.innerHTML = `<p class="empty">Our shop is being restocked. Please check back soon, or message us on WhatsApp for a custom piece.</p>`;
  return;
 }
 const list = active==="All" ? P : P.filter(p=>p.cat===active);
 grid.innerHTML = list.length ? list.map(p=>{
  const url = imageUrl(p);
  const cls = BADGE_CLASS[p.status] || "mto";
  const cta = p.status==="Out of Stock" ? "Ask on WhatsApp" : "Order on WhatsApp";
  return `<article class="card stitch${p.status==="Out of Stock"?" is-oos":""}">
   <div class="art" style="--c:var(${p.c})" role="img" aria-label="${esc(p.name)}">${url?`<img class="pimg" src="${esc(url)}" alt="" loading="lazy" style="object-position:${esc(p.pos)}">`:p.e}<span class="badge ${cls}">${esc(p.status)}</span></div>
   <div class="body"><span class="meta">${esc(label(p.cat))}</span><h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p>
   <div class="price">${money(p.price)}</div>
   <a class="btn btn-wa" href="${orderLink(p)}" target="_blank" rel="noopener">${cta}</a></div></article>`;
 }).join("")
 : `<p class="empty">No products here yet. Message us for a custom piece.</p>`;
}
function setFilter(k){ active=k; renderFilters(); renderGrid(); }

// ---- Load products from Supabase (or the built-in samples if Supabase isn't set up yet) ----
async function loadProducts(silent){
 if(!silent){ state="loading"; renderGrid(); }
 try{
  if(!sb){
   if(supabaseConfigured) throw new Error("Supabase library unavailable");
   P = (window.YB_SAMPLE_PRODUCTS||[]).map(toProduct);
  }else{
   const { data, error } = await sb.from("products").select("*").order("created_at",{ascending:false});
   if(error) throw error;
   P = (data||[]).map(toProduct);
  }
  state="ready";
 }catch(err){
  console.error("[YarnBuddy] Could not load products:", err);
  if(silent) return;      // keep showing what we already have
  state="error";
 }
 renderGrid();
}

// Refresh automatically when the client changes a product (Supabase Realtime), and when the tab is revisited.
let refreshTimer;
const refreshSoon = () => { clearTimeout(refreshTimer); refreshTimer = setTimeout(()=>loadProducts(true), 400); };
function watchForChanges(){
 if(sb){
  try{
   sb.channel("public-products")
    .on("postgres_changes",{event:"*",schema:"public",table:"products"},refreshSoon)
    .subscribe();
  }catch(err){ console.warn("[YarnBuddy] Live updates unavailable:", err); }
 }
 document.addEventListener("visibilitychange",()=>{ if(!document.hidden && sb) refreshSoon(); });
}

document.addEventListener("click",e=>{
 const f=e.target.closest("[data-f]"); if(f) setFilter(f.dataset.f);
 const c=e.target.closest("[data-cat]"); if(c){ setFilter(c.dataset.cat); $("#shop").scrollIntoView({behavior:"smooth"}); }
 if(e.target.closest("#retry")) loadProducts();
 if(e.target.closest("#nav a")){ $("#nav").classList.remove("open"); $("#menu").setAttribute("aria-expanded","false"); }
});
$("#menu").addEventListener("click",()=>{ const o=$("#nav").classList.toggle("open"); $("#menu").setAttribute("aria-expanded",o); });

const hello = "Hi Yarn Buddy! I’d like to know more about your crochet products.";
["#navWa","#contactWa","#floatWa"].forEach(s=>$(s).href=wa(hello));
$("#phoneTxt").textContent = "+" + WA_NUMBER.replace(/^(\d{2})(\d{5})(\d{5})$/,"$1 $2 $3");

// ---- "Our work" gallery (static photos in images/work/) ----
const WORK = Array.from({length:12},(_,i)=>({i, src:`images/work/work-${String(i).padStart(2,"0")}.webp`}));
const WORK_INFO = [
 ["Red rose bouquet","Crochet Bouquets"],["Little monkey","Crochet Toys"],["Cherry charm","Crochet Accessories"],["Lilac flower stems","Crochet Bouquets"],
 ["Pink penguin keychain","Crochet Toys"],["Avocado keychain","Crochet Accessories"],["Flower pot buddies","Crochet Toys"],["Puppy keychain","Crochet Toys"],
 ["Floral wall hanging","Crochet Accessories"],["Wrapped mini bouquet","Crochet Bouquets"],["Baby mermaid set","Made to order"],["Evil eye keychain","Crochet Accessories"]];
$("#work-grid").innerHTML = WORK.map(w=>`<figure class="stitch"><button data-w="${w.i}" aria-label="View ${WORK_INFO[w.i][0]}"><img loading="lazy" src="${w.src}" alt="${WORK_INFO[w.i][0]}, handmade crochet by Yarn Buddy"><figcaption>${WORK_INFO[w.i][0]}<small>${WORK_INFO[w.i][1]}</small></figcaption></button></figure>`).join("");
document.addEventListener("click",e=>{const b=e.target.closest("[data-w]");if(!b)return;const w=WORK[b.dataset.w];
 $("#lbimg").src=w.src;$("#lbimg").alt=WORK_INFO[w.i][0];$("#lbcap").textContent=WORK_INFO[w.i][0];$("#lb").showModal();});
$("#lbx").addEventListener("click",()=>$("#lb").close());
$("#lb").addEventListener("click",e=>{if(e.target.id==="lb")$("#lb").close();});

renderCats(); renderFilters(); loadProducts(); watchForChanges();
