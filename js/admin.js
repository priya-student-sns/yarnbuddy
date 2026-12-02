/* YarnBuddy admin dashboard
   Security note: this page only HIDES the dashboard from non-admins for convenience.
   The REAL protection is Row Level Security in Supabase (sql/supabase-setup.sql):
   even if someone bypassed this page, the database refuses any write from a non-admin. */

const CATEGORIES = ["Crochet Bags","Crochet Toys","Crochet Bookmarks","Crochet Bouquets","Crochet Kits","Baby Shoes","Crochet Accessories"];
const CAT_EMOJI  = {"Crochet Bags":"👜","Crochet Toys":"🧸","Crochet Bookmarks":"🔖","Crochet Bouquets":"💐","Crochet Kits":"🧶","Baby Shoes":"👟","Crochet Accessories":"🎀"};
const PILL = {"Available":"avail","Made to Order":"mto","Out of Stock":"oos"};
const MAX_UPLOAD_MB = 15;     // largest photo we accept from the computer (it is shrunk before upload)
const MAX_SIDE_PX   = 1200;   // photos are resized so the longest side is at most this

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const money = n => "₹" + Number(n).toLocaleString("en-IN");

let products = [];
let editing = null;      // product being edited, or null when adding
let pendingFile = null;  // processed image blob chosen in the form
let previewUrl = null;
let busy = false;

/* ---------- small helpers ---------- */
function toast(msg, type="ok"){
  const t = document.createElement("div");
  t.className = "toast " + type; t.textContent = msg;
  $("#toasts").appendChild(t);
  setTimeout(()=>t.remove(), type==="ok" ? 3500 : 6000);
}
function showView(v){
  for(const id of ["boot","setup","loginView","dashView"]) $("#"+id).hidden = id!==v;
}
function setBtnBusy(btn, on, text){
  if(on){ btn.dataset.t = btn.textContent; btn.disabled = true; btn.innerHTML = `<span class="spinner sm" aria-hidden="true"></span> ${esc(text)}`; }
  else { btn.disabled = false; btn.textContent = btn.dataset.t || btn.textContent; }
}
function friendlyError(err){
  const m = (err && err.message) || String(err);
  if(/row-level security|permission denied|not authorized/i.test(m)) return "You don’t have permission to do that. Please log in again with the admin account.";
  if(/Failed to fetch|NetworkError|network/i.test(m)) return "Network problem. Please check your internet connection and try again.";
  return m;
}

/* ---------- auth ---------- */
async function isAdmin(user){
  const { data, error } = await sb.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
  return !error && !!data;
}
async function route(session){
  if(!session){ showView("loginView"); return; }
  if(!(await isAdmin(session.user))){
    await sb.auth.signOut();
    showView("loginView");
    showLoginError("This account is not authorised to manage products. Please ask the website owner to give you access.");
    return;
  }
  $("#whoEmail").textContent = session.user.email || "";
  showView("dashView");
  loadProducts();
}
function showLoginError(msg){ const b=$("#loginError"); b.textContent=msg; b.hidden=!msg; }

$("#loginForm").addEventListener("submit", async e=>{
  e.preventDefault();
  showLoginError("");
  const email = $("#loginEmail").value.trim(), password = $("#loginPassword").value;
  if(!email || !password){ showLoginError("Please enter your email and password."); return; }
  const btn = $("#loginBtn"); setBtnBusy(btn,true,"Logging in…");
  try{
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if(error){
      showLoginError(/invalid login/i.test(error.message) ? "Incorrect email or password." : friendlyError(error));
    }else{
      $("#loginPassword").value = "";
      await route(data.session);
    }
  }catch(err){ showLoginError(friendlyError(err)); }
  setBtnBusy(btn,false);
});

$("#logoutBtn").addEventListener("click", async ()=>{
  await sb.auth.signOut();
  products = []; showLoginError(""); showView("loginView");
  toast("You have been logged out.");
});

/* ---------- loading & rendering products ---------- */
async function loadProducts(){
  $("#list").innerHTML = `<div class="load-state"><span class="spinner" aria-hidden="true"></span></div>`;
  const { data, error } = await sb.from("products").select("*").order("created_at",{ascending:false});
  if(error){
    $("#list").innerHTML = `<div class="err-state"><p>Could not load products: ${esc(friendlyError(error))}</p><button class="btn btn-ghost" id="retryLoad">Try again</button></div>`;
    return;
  }
  products = data || [];
  render();
}
function render(){
  const count = s => products.filter(p=>p.availability===s).length;
  $("#statTotal").textContent = products.length;
  $("#statAvail").textContent = count("Available");
  $("#statMto").textContent   = count("Made to Order");
  $("#statOos").textContent   = count("Out of Stock");

  const q = $("#search").value.trim().toLowerCase(), cat = $("#catFilter").value;
  const list = products.filter(p => (!cat || p.category===cat) &&
    (!q || (p.name+" "+(p.description||"")+" "+p.category).toLowerCase().includes(q)));

  if(!products.length){
    $("#list").innerHTML = `<div class="empty-state"><p>You have no products yet. Click <b>Add New Product</b> to create your first one.</p></div>`;
    return;
  }
  if(!list.length){
    $("#list").innerHTML = `<div class="empty-state"><p>No products match your search.</p></div>`;
    return;
  }
  $("#list").innerHTML = list.map(p=>`
    <article class="pcard">
      <div class="pthumb">${p.image_url?`<img src="${esc(p.image_url)}" alt="" loading="lazy">`:esc(CAT_EMOJI[p.category]||"🧶")}</div>
      <div class="pinfo">
        <span class="pmeta">${esc(p.category)}</span>
        <h3>${esc(p.name)}</h3>
        <span class="pprice">${money(p.price)}</span>
        <span class="pill ${PILL[p.availability]||"mto"}">${esc(p.availability)}</span>
        <div class="pact">
          <button class="btn btn-ghost btn-sm" data-edit="${esc(p.id)}" type="button">Edit</button>
          <button class="btn btn-ghost btn-sm" data-del="${esc(p.id)}" type="button">Delete</button>
        </div>
      </div>
    </article>`).join("");
}

/* ---------- image handling ---------- */
function setPreview(url){
  if(previewUrl && previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
  previewUrl = url;
  $("#imgPrev").innerHTML = url ? `<img src="${esc(url)}" alt="Product image preview">` : `<span>No image selected</span>`;
}

// Shrink big phone photos before upload (faster site, less storage). Falls back to the original file.
async function processImage(file){
  try{
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE_PX / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width*scale), h = Math.round(bmp.height*scale);
    const canvas = document.createElement("canvas"); canvas.width=w; canvas.height=h;
    canvas.getContext("2d").drawImage(bmp,0,0,w,h);
    let blob = await new Promise(r=>canvas.toBlob(r,"image/webp",0.85));
    if(!blob || blob.type!=="image/webp") blob = await new Promise(r=>canvas.toBlob(r,"image/jpeg",0.88));
    if(blob && blob.size < file.size*1.2) return blob;
  }catch(err){ console.warn("Image resize skipped:", err); }
  return file;
}
const EXT = {"image/webp":"webp","image/jpeg":"jpg","image/png":"png","image/gif":"gif"};

$("#pickImg").addEventListener("click", ()=>$("#fImage").click());
$("#fImage").addEventListener("change", async e=>{
  const file = e.target.files[0];
  if(!file) return;
  setFormError("");
  if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type)){
    e.target.value=""; setFormError("Please choose a JPG, PNG or WebP image."); return;
  }
  if(file.size > MAX_UPLOAD_MB*1024*1024){
    e.target.value=""; setFormError(`That image is too large. Please choose one under ${MAX_UPLOAD_MB} MB.`); return;
  }
  $("#imgHint").textContent = "Preparing image…";
  pendingFile = await processImage(file);
  if(pendingFile.size > 5*1024*1024){
    pendingFile = null; e.target.value=""; $("#imgHint").textContent = "";
    setFormError("That image is still over 5 MB after resizing. Please choose a smaller one."); return;
  }
  setPreview(URL.createObjectURL(pendingFile));
  $("#imgHint").textContent = `${file.name} – ready to upload (${(pendingFile.size/1024).toFixed(0)} KB)`;
});

/* ---------- add / edit form ---------- */
function setFormError(msg){ const b=$("#formError"); b.textContent=msg; b.hidden=!msg; }
function openForm(p){
  editing = p || null; pendingFile = null; setFormError("");
  document.querySelectorAll("#productForm .invalid").forEach(el=>el.classList.remove("invalid"));
  $("#formTitle").textContent = p ? "Edit Product" : "Add New Product";
  $("#fName").value  = p ? p.name : "";
  $("#fCategory").value = p ? p.category : "";
  $("#fPrice").value = p ? Number(p.price) : "";
  $("#fDesc").value  = p ? (p.description||"") : "";
  $("#fAvail").value = p ? p.availability : "Available";
  $("#fImage").value = "";
  $("#imgHint").textContent = p && p.image_url ? "Choose a new image only if you want to replace the current one." : "JPG, PNG or WebP. Large photos are resized automatically.";
  setPreview(p && p.image_url ? p.image_url : null);
  $("#formDlg").showModal();
  $("#fName").focus();
}

$("#productForm").addEventListener("submit", async e=>{
  e.preventDefault();
  if(busy) return;
  setFormError("");
  const name = $("#fName").value.trim(), category = $("#fCategory").value,
        priceRaw = $("#fPrice").value.trim(), description = $("#fDesc").value.trim(),
        availability = $("#fAvail").value;
  const price = Number(priceRaw);
  document.querySelectorAll("#productForm .invalid").forEach(el=>el.classList.remove("invalid"));
  const bad = [];
  if(!name) bad.push(["#fName","Please enter the product name."]);
  if(!category) bad.push(["#fCategory","Please select a category."]);
  if(priceRaw==="" || !isFinite(price) || price<0) bad.push(["#fPrice","Please enter a valid price (0 or more)."]);
  if(bad.length){
    bad.forEach(([s])=>$(s).classList.add("invalid"));
    setFormError(bad.map(b=>b[1]).join(" ")); $(bad[0][0]).focus(); return;
  }

  busy = true;
  const saveBtn = $("#saveBtn"); setBtnBusy(saveBtn,true,"Saving…");
  let uploadedPath = null;
  try{
    const payload = { name, category, price, description, availability };

    if(pendingFile){
      const ext = EXT[pendingFile.type] || "jpg";
      uploadedPath = `${crypto.randomUUID()}.${ext}`;
      const up = await sb.storage.from(SUPABASE_BUCKET).upload(uploadedPath, pendingFile, { contentType: pendingFile.type || "image/jpeg", cacheControl: "31536000", upsert: false });
      if(up.error){ uploadedPath = null; throw new Error("Image upload failed: " + friendlyError(up.error)); }
      payload.image_url = sb.storage.from(SUPABASE_BUCKET).getPublicUrl(uploadedPath).data.publicUrl;
      payload.image_path = uploadedPath;
      payload.image_position = "center";
    }

    let res;
    if(editing) res = await sb.from("products").update(payload).eq("id", editing.id).select();
    else        res = await sb.from("products").insert(payload).select();
    if(res.error) throw res.error;
    // Row Level Security silently ignores updates you're not allowed to make, so verify something changed.
    if(!res.data || !res.data.length) throw new Error("The product was not saved. Please log in again with the admin account.");

    // Replaced a photo → remove the old file from storage (best effort)
    if(editing && uploadedPath && editing.image_path){
      sb.storage.from(SUPABASE_BUCKET).remove([editing.image_path]).catch(()=>{});
    }
    const wasEditing = !!editing;
    $("#formDlg").close();
    await loadProducts();
    toast(wasEditing ? "Product updated. It is now live on your website." : "Product added. It is now live on your website.");
  }catch(err){
    console.error(err);
    if(uploadedPath) sb.storage.from(SUPABASE_BUCKET).remove([uploadedPath]).catch(()=>{});  // don't leave orphan images
    const msg = friendlyError(err);
    setFormError(msg); toast(msg, "err");
  }
  busy = false; setBtnBusy(saveBtn,false);
});

/* ---------- delete ---------- */
let toDelete = null;
function askDelete(p){
  toDelete = p;
  $("#delMsg").textContent = `“${p.name}” will be removed from your website. This cannot be undone.`;
  $("#delDlg").showModal();
}
$("#delConfirm").addEventListener("click", async ()=>{
  if(!toDelete || busy) return;
  busy = true;
  const btn = $("#delConfirm"); setBtnBusy(btn,true,"Deleting…");
  try{
    const { data, error } = await sb.from("products").delete().eq("id", toDelete.id).select();
    if(error) throw error;
    if(!data || !data.length) throw new Error("The product was not deleted. Please log in again with the admin account.");
    if(toDelete.image_path) sb.storage.from(SUPABASE_BUCKET).remove([toDelete.image_path]).catch(()=>{});
    $("#delDlg").close();
    await loadProducts();
    toast("Product deleted.");
  }catch(err){
    console.error(err); toast(friendlyError(err), "err");
  }
  busy = false; setBtnBusy(btn,false); toDelete = null;
});

/* ---------- wiring ---------- */
document.addEventListener("click", e=>{
  const ed = e.target.closest("[data-edit]"); if(ed){ openForm(products.find(p=>p.id===ed.dataset.edit)); return; }
  const dl = e.target.closest("[data-del]");  if(dl){ askDelete(products.find(p=>p.id===dl.dataset.del)); return; }
  if(e.target.closest("#retryLoad")) { loadProducts(); return; }
  const cl = e.target.closest("[data-close]"); if(cl && !busy) cl.closest("dialog").close();
});
$("#addBtn").addEventListener("click", ()=>openForm(null));
$("#search").addEventListener("input", render);
$("#catFilter").addEventListener("change", render);
for(const d of document.querySelectorAll("dialog")) d.addEventListener("cancel", e=>{ if(busy) e.preventDefault(); });
$("#formDlg").addEventListener("close", ()=>setPreview(null));

for(const c of CATEGORIES){
  $("#fCategory").add(new Option(c, c));
  $("#catFilter").add(new Option(c, c));
}

/* ---------- start ---------- */
(async function init(){
  if(!sb){ showView("setup"); return; }
  try{
    const { data:{ session } } = await sb.auth.getSession();
    await route(session);
  }catch(err){ console.error(err); showView("loginView"); showLoginError(friendlyError(err)); }
  // If the session ends elsewhere (e.g. logged out in another tab), return to the login screen.
  sb.auth.onAuthStateChange(ev=>{ if(ev==="SIGNED_OUT") showView("loginView"); });
})();
