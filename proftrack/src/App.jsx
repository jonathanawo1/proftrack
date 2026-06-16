import { useState, useMemo, useEffect } from "react";

const PLATFORMS = ["StockX","GOAT","eBay","Grailed","TCGPlayer","Depop","Poshmark","Facebook Marketplace","Local","Other"];
const STATUSES  = ["In Hand","Listed","Sold","Pending"];
const STATUS_COLORS = {
  "In Hand":{ bg:"#1a1a2e", accent:"#4a9eff", text:"#4a9eff" },
  "Listed" :{ bg:"#1a2a1a", accent:"#4caf50", text:"#4caf50" },
  "Sold"   :{ bg:"#2a1a2e", accent:"#c084fc", text:"#c084fc" },
  "Pending":{ bg:"#2a2a1a", accent:"#f59e0b", text:"#f59e0b" },
};
const CATEGORIES = {
  "👟 Sneakers"     :{ emoji:"👟", label:"Sneakers",      sub1:"Colorway",        sub2:"SKU",          sizeType:"shoe"    },
  "🃏 Trading Cards":{ emoji:"🃏", label:"Trading Cards", sub1:"Set / Edition",   sub2:"Card #",       sizeType:"none"    },
  "👕 Clothing"     :{ emoji:"👕", label:"Clothing",      sub1:"Color / Style",   sub2:"SKU",          sizeType:"apparel" },
  "🎮 Electronics"  :{ emoji:"🎮", label:"Electronics",   sub1:"Model / Variant", sub2:"Serial / SKU", sizeType:"none"    },
  "🧸 Collectibles" :{ emoji:"🧸", label:"Collectibles",  sub1:"Variant / Color", sub2:"Item #",       sizeType:"none"    },
  "💿 Media"        :{ emoji:"💿", label:"Media",         sub1:"Edition / Format",sub2:"Catalog #",    sizeType:"none"    },
  "🛍️ General"     :{ emoji:"🛍️", label:"General",       sub1:"Variant",         sub2:"SKU",          sizeType:"none"    },
};
const SHOE_SIZES    = ["4","4.5","5","5.5","6","6.5","7","7.5","8","8.5","9","9.5","10","10.5","11","11.5","12","12.5","13","14","15"];
const APPAREL_SIZES = ["XS","S","M","L","XL","XXL","3XL"];

const num = v => parseFloat(v) || 0;
const fmt = n => (!n && n !== 0) ? "—" : `$${Number(n).toFixed(2)}`;
function calcProfit(item) {
  if (!item.sellPrice) return null;
  const gross = num(item.sellPrice);
  return gross - num(item.buyPrice) - gross * (num(item.platformFee) / 100) - num(item.shippingCost);
}
const today = () => new Date().toISOString().slice(0, 10);
const newItem = () => ({ id: Date.now().toString(), name:"", sub1:"", sub2:"", size:"", qty:"1", buyPrice:"", sellPrice:"", platformFee:"", shippingCost:"", platform:"", status:"In Hand", notes:"", dateAdded: today() });

function useLocalStorage(key, def) {
  const [val, setVal] = useState(() => { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : def; } catch { return def; } });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }, [key, val]);
  return [val, setVal];
}

export default function App() {
  const [items, setItems]       = useLocalStorage("rl_items", []);
  const [category, setCategory] = useLocalStorage("rl_cat", "👟 Sneakers");
  const [showCatPicker, setShowCatPicker] = useState(false);
  const [filterStatus, setFilterStatus]   = useState("All");
  const [search, setSearch]               = useState("");
  const [modal, setModal]                 = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [draft, setDraft]                 = useState(null);

  const cat = CATEGORIES[category] || CATEGORIES["🛍️ General"];
  const sizeOpts = cat.sizeType === "shoe" ? SHOE_SIZES : cat.sizeType === "apparel" ? APPAREL_SIZES : null;

  const openAdd  = () => { setDraft(newItem()); setModal({ mode:"add" }); };
  const openEdit = item => { setDraft({...item}); setModal({ mode:"edit", id:item.id }); };
  const closeModal = () => { setModal(null); setDraft(null); };
  const set = (k,v) => setDraft(d => ({...d, [k]:v}));

  const saveItem = () => {
    if (!draft.name.trim()) return;
    if (modal.mode === "add") setItems(p => [{ ...draft, id: Date.now().toString() }, ...p]);
    else setItems(p => p.map(i => i.id === modal.id ? draft : i));
    closeModal();
  };

  const doDelete = () => { setItems(p => p.filter(i => i.id !== deleteConfirm)); setDeleteConfirm(null); };

  const filtered = useMemo(() => items.filter(i => {
    const ms = filterStatus === "All" || i.status === filterStatus;
    const mq = [i.name,i.sub1,i.sub2,i.platform].join(" ").toLowerCase().includes(search.toLowerCase());
    return ms && mq;
  }), [items, filterStatus, search]);

  const stats = useMemo(() => {
    const sold = items.filter(i => i.status === "Sold");
    return {
      totalProfit: sold.reduce((s,i) => s + (calcProfit(i)??0) * num(i.qty||1), 0),
      totalInvest: items.reduce((s,i) => s + num(i.buyPrice) * num(i.qty||1), 0),
      totalUnits:  items.reduce((s,i) => s + num(i.qty||1), 0),
      soldUnits:   sold.reduce((s,i) => s + num(i.qty||1), 0),
    };
  }, [items]);

  const profit = draft ? calcProfit(draft) : null;

  return (
    <div style={s.root}>
      {/* Header */}
      <header style={s.header}>
        <div style={{ position:"relative" }}>
          <button style={s.catBtn} onClick={() => setShowCatPicker(v => !v)}>
            <span style={{ fontSize:30 }}>{cat.emoji}</span>
            <div>
              <div style={s.brand}>RESELL LEDGER</div>
              <div style={s.tagline}>{cat.label} Tracker <span style={s.changeHint}>· tap to change</span></div>
            </div>
            <span style={{ color:"#444", fontSize:13, marginLeft:4 }}>▾</span>
          </button>
          {showCatPicker && (
            <div style={s.catDropdown}>
              {Object.entries(CATEGORIES).map(([key, val]) => (
                <button key={key} style={{ ...s.catOpt, ...(category===key ? s.catOptActive : {}) }}
                  onClick={() => { setCategory(key); setShowCatPicker(false); }}>
                  <span>{val.emoji}</span><span>{val.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <button style={s.addBtn} onClick={openAdd}>+ Add</button>
      </header>

      {/* Stats */}
      <div style={s.statsBar}>
        {[
          { lbl:"Total Profit", val:`$${stats.totalProfit.toFixed(2)}`, color: stats.totalProfit>=0?"#4caf50":"#f44" },
          { lbl:"Invested",     val:`$${stats.totalInvest.toFixed(2)}`, color:"#4a9eff" },
          { lbl:"Total Units",  val: stats.totalUnits,                  color:"#c084fc" },
          { lbl:"Units Sold",   val: stats.soldUnits,                   color:"#f59e0b" },
        ].map(st => (
          <div key={st.lbl} style={s.statCard}>
            <div style={{ ...s.statVal, color:st.color }}>{st.val}</div>
            <div style={s.statLbl}>{st.lbl}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={s.filterRow}>
        <input style={s.searchInput} placeholder="Search items…" value={search} onChange={e => setSearch(e.target.value)} />
        <div style={s.chips}>
          {["All",...STATUSES].map(st => {
            const sc = STATUS_COLORS[st];
            const active = filterStatus === st;
            return (
              <button key={st} onClick={() => setFilterStatus(st)}
                style={{ ...s.chip, ...(active ? s.chipActive : {}), ...(st!=="All" ? { borderColor:sc.accent, color:active?"#fff":sc.text } : {}) }}>
                {st}
              </button>
            );
          })}
        </div>
      </div>

      {/* Item Cards */}
      <div style={s.list}>
        {filtered.length === 0
          ? <div style={s.empty}>No items yet — add your first flip!</div>
          : filtered.map(item => {
              const p = calcProfit(item);
              const tp = p != null ? p * num(item.qty||1) : null;
              const sc = STATUS_COLORS[item.status] || STATUS_COLORS["In Hand"];
              const subLine = [item.sub1, item.sub2].filter(Boolean).join(" · ");
              return (
                <div key={item.id} style={s.card}>
                  <div style={s.cardTop}>
                    <div>
                      <div style={s.cardName}>{item.name}</div>
                      {subLine && <div style={s.cardSub}>{subLine}</div>}
                      {item.notes && <div style={s.cardNote}>{item.notes}</div>}
                    </div>
                    <div style={s.cardActions}>
                      <button style={s.btnEdit} onClick={() => openEdit(item)}>✏️</button>
                      <button style={s.btnDel}  onClick={() => setDeleteConfirm(item.id)}>🗑️</button>
                    </div>
                  </div>
                  <div style={s.cardMid}>
                    <span style={{ ...s.statusBadge, background:sc.bg, color:sc.text, borderColor:sc.accent }}>{item.status}</span>
                    {item.size && <span style={s.badge}>Size {item.size}</span>}
                    {num(item.qty) > 1 && <span style={s.badge}>Qty {item.qty}</span>}
                    {item.platform && <span style={s.badge}>{item.platform}</span>}
                  </div>
                  <div style={s.cardNums}>
                    <div style={s.numCell}><div style={s.numLbl}>Buy</div><div style={s.numVal}>{fmt(item.buyPrice)}</div></div>
                    <div style={s.numCell}><div style={s.numLbl}>Sell</div><div style={s.numVal}>{fmt(item.sellPrice)}</div></div>
                    <div style={s.numCell}><div style={s.numLbl}>Profit</div><div style={{ ...s.numVal, color: tp==null?"#555":tp>=0?"#4caf50":"#f44336" }}>{tp==null?"—":`${tp>=0?"+":""}${fmt(tp)}`}</div></div>
                  </div>
                </div>
              );
            })
        }
      </div>

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div style={s.overlay} onClick={() => setDeleteConfirm(null)}>
          <div style={{ ...s.modalBox, maxHeight:260 }} onClick={e => e.stopPropagation()}>
            <div style={s.modalHeader}>
              <span style={s.modalTitle}>Delete Item?</span>
              <button style={s.modalClose} onClick={() => setDeleteConfirm(null)}>✕</button>
            </div>
            <div style={{ padding:"16px 20px", color:"#aaa", fontSize:14, lineHeight:1.6 }}>
              This will permanently remove this item. This can't be undone.
            </div>
            <div style={s.modalFooter}>
              <button style={s.btnCancel} onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button style={{ ...s.btnSave, background:"linear-gradient(135deg,#ef4444,#b91c1c)" }} onClick={doDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modal && draft && (
        <div style={s.overlay} onClick={closeModal}>
          <div style={s.modalBox} onClick={e => e.stopPropagation()}>
            <div style={s.modalHeader}>
              <span style={s.modalTitle}>{modal.mode==="add" ? `Add ${cat.label} Item` : "Edit Item"}</span>
              <button style={s.modalClose} onClick={closeModal}>✕</button>
            </div>
            <div style={s.modalBody}>
              <div style={s.fieldGrid}>
                <div style={{ ...s.field, gridColumn:"1/-1" }}>
                  <label style={s.fieldLbl}>Name *</label>
                  <input style={s.inp} value={draft.name} onChange={e=>set("name",e.target.value)} placeholder="Item name" />
                </div>
                <Field label={cat.sub1}><input style={s.inp} value={draft.sub1} onChange={e=>set("sub1",e.target.value)} placeholder={cat.sub1} /></Field>
                <Field label={cat.sub2}><input style={s.inp} value={draft.sub2} onChange={e=>set("sub2",e.target.value)} placeholder={cat.sub2} /></Field>
                <Field label={sizeOpts ? "Size" : "Size / Variant"}>
                  {sizeOpts
                    ? <select style={s.inp} value={draft.size} onChange={e=>set("size",e.target.value)}><option value="">Select</option>{sizeOpts.map(sz=><option key={sz}>{sz}</option>)}</select>
                    : <input style={s.inp} value={draft.size} onChange={e=>set("size",e.target.value)} placeholder="Optional" />}
                </Field>
                <Field label="Quantity"><input style={s.inp} type="number" min="1" value={draft.qty} onChange={e=>set("qty",e.target.value)} /></Field>
                <Field label="Status"><select style={s.inp} value={draft.status} onChange={e=>set("status",e.target.value)}>{STATUSES.map(st=><option key={st}>{st}</option>)}</select></Field>
                <Field label="Buy Price ($)"><input style={s.inp} type="number" step="0.01" value={draft.buyPrice} onChange={e=>set("buyPrice",e.target.value)} placeholder="0.00" /></Field>
                <Field label="Sell Price ($)"><input style={s.inp} type="number" step="0.01" value={draft.sellPrice} onChange={e=>set("sellPrice",e.target.value)} placeholder="0.00" /></Field>
                <Field label="Platform Fee (%)"><input style={s.inp} type="number" step="0.1" value={draft.platformFee} onChange={e=>set("platformFee",e.target.value)} placeholder="e.g. 9.5" /></Field>
                <Field label="Shipping Cost ($)"><input style={s.inp} type="number" step="0.01" value={draft.shippingCost} onChange={e=>set("shippingCost",e.target.value)} placeholder="0.00" /></Field>
                <Field label="Platform"><select style={s.inp} value={draft.platform} onChange={e=>set("platform",e.target.value)}><option value="">Select</option>{PLATFORMS.map(p=><option key={p}>{p}</option>)}</select></Field>
                <Field label="Date Added"><input style={s.inp} type="date" value={draft.dateAdded} onChange={e=>set("dateAdded",e.target.value)} /></Field>
              </div>
              <div style={s.field}>
                <label style={s.fieldLbl}>Notes</label>
                <textarea style={{ ...s.inp, height:60, resize:"vertical" }} value={draft.notes} onChange={e=>set("notes",e.target.value)} placeholder="Any notes…" />
              </div>
              {draft.buyPrice && draft.sellPrice && profit != null && (
                <div style={s.profitPreview}>
                  <span style={s.profitLbl}>Est. Profit / unit</span>
                  <span style={{ fontSize:18, fontWeight:800, color: profit>=0?"#4caf50":"#f44" }}>{profit>=0?"+":""}{fmt(profit)}</span>
                </div>
              )}
            </div>
            <div style={s.modalFooter}>
              {modal.mode==="edit" && (
                <button style={s.btnDeleteItem} onClick={() => { closeModal(); setDeleteConfirm(modal.id); }}>Delete Item</button>
              )}
              <button style={s.btnCancel} onClick={closeModal}>Cancel</button>
              <button style={s.btnSave} onClick={saveItem}>{modal.mode==="add" ? "Add Item" : "Save Changes"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={s.field}>
      <label style={s.fieldLbl}>{label}</label>
      {children}
    </div>
  );
}

const s = {
  root:{ minHeight:"100vh", background:"#0a0a0f", color:"#e8e8f0", fontFamily:"-apple-system,'Inter','Helvetica Neue',sans-serif", paddingBottom:60 },
  header:{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"16px 20px", borderBottom:"1px solid #1e1e2e", background:"#0d0d18", position:"sticky", top:0, zIndex:50 },
  catBtn:{ display:"flex", alignItems:"center", gap:12, background:"none", border:"none", color:"inherit", padding:0, cursor:"pointer" },
  brand:{ fontSize:18, fontWeight:800, letterSpacing:".12em", color:"#fff" },
  tagline:{ fontSize:11, color:"#666", marginTop:2 },
  changeHint:{ color:"#444", fontSize:10 },
  addBtn:{ background:"linear-gradient(135deg,#6366f1,#8b5cf6)", color:"#fff", border:"none", borderRadius:8, padding:"9px 18px", fontSize:13, fontWeight:700, cursor:"pointer" },
  catDropdown:{ position:"absolute", top:"calc(100% + 4px)", left:0, zIndex:300, background:"#13131f", border:"1px solid #2a2a3e", borderRadius:12, padding:8, minWidth:200, boxShadow:"0 8px 32px rgba(0,0,0,.7)", display:"flex", flexDirection:"column", gap:2 },
  catOpt:{ display:"flex", alignItems:"center", gap:10, background:"none", border:"none", color:"#bbb", padding:"9px 14px", borderRadius:8, fontSize:14, fontWeight:600, cursor:"pointer", width:"100%", textAlign:"left" },
  catOptActive:{ background:"#1e1e3e", color:"#fff" },
  statsBar:{ display:"flex", gap:10, padding:"14px 16px", borderBottom:"1px solid #1e1e2e", overflowX:"auto" },
  statCard:{ flex:"0 0 auto", background:"#111120", border:"1px solid #1e1e2e", borderRadius:10, padding:"12px 16px", minWidth:110 },
  statVal:{ fontSize:20, fontWeight:800, lineHeight:1 },
  statLbl:{ fontSize:10, color:"#666", marginTop:5, letterSpacing:".06em", textTransform:"uppercase" },
  filterRow:{ display:"flex", flexDirection:"column", gap:10, padding:"12px 16px", borderBottom:"1px solid #1e1e2e" },
  searchInput:{ width:"100%", background:"#111120", border:"1px solid #2a2a3e", borderRadius:8, color:"#e8e8f0", padding:"9px 13px", fontSize:14, outline:"none" },
  chips:{ display:"flex", gap:7, flexWrap:"wrap" },
  chip:{ background:"transparent", border:"1px solid #2a2a3e", color:"#666", borderRadius:20, padding:"5px 13px", fontSize:12, fontWeight:600, cursor:"pointer" },
  chipActive:{ background:"#6366f1", borderColor:"#6366f1", color:"#fff" },
  list:{ padding:"12px 16px", display:"flex", flexDirection:"column", gap:10 },
  card:{ background:"#111120", border:"1px solid #1e1e2e", borderRadius:12, padding:"14px 16px" },
  cardTop:{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:8 },
  cardName:{ fontWeight:700, color:"#f0f0ff", fontSize:14, lineHeight:1.3 },
  cardSub:{ color:"#555", fontSize:11, marginTop:3 },
  cardNote:{ color:"#6366f1", fontSize:11, marginTop:3, fontStyle:"italic" },
  cardActions:{ display:"flex", gap:6, flexShrink:0 },
  btnEdit:{ background:"transparent", border:"1px solid #2a2a3e", borderRadius:6, padding:"5px 8px", fontSize:13, cursor:"pointer" },
  btnDel:{ background:"transparent", border:"1px solid #2a1a1a", borderRadius:6, padding:"5px 8px", fontSize:13, cursor:"pointer" },
  cardMid:{ display:"flex", flexWrap:"wrap", gap:8, marginTop:10 },
  badge:{ background:"#1a1a2e", border:"1px solid #2a2a3e", borderRadius:6, padding:"3px 9px", fontSize:11, fontWeight:600, color:"#8b8bcc" },
  statusBadge:{ borderRadius:20, border:"1px solid", padding:"3px 10px", fontSize:11, fontWeight:700 },
  cardNums:{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:6, marginTop:10, borderTop:"1px solid #1a1a28", paddingTop:10 },
  numCell:{ display:"flex", flexDirection:"column", gap:2 },
  numLbl:{ fontSize:10, color:"#555", textTransform:"uppercase", letterSpacing:".05em" },
  numVal:{ fontSize:13, fontWeight:700 },
  empty:{ textAlign:"center", padding:"60px 20px", color:"#444", fontSize:15 },
  overlay:{ position:"fixed", inset:0, background:"rgba(0,0,0,.85)", display:"flex", alignItems:"flex-end", justifyContent:"center", zIndex:200, padding:16 },
  modalBox:{ background:"#0f0f1e", border:"1px solid #2a2a3e", borderRadius:"16px 16px 0 0", width:"100%", maxWidth:540, maxHeight:"92vh", display:"flex", flexDirection:"column" },
  modalHeader:{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"18px 20px 14px", borderBottom:"1px solid #1e1e2e", flexShrink:0 },
  modalTitle:{ fontSize:16, fontWeight:800, color:"#fff" },
  modalClose:{ background:"transparent", border:"none", color:"#555", fontSize:20, cursor:"pointer", padding:4, lineHeight:1 },
  modalBody:{ padding:"16px 20px", overflowY:"auto", flex:1 },
  modalFooter:{ display:"flex", justifyContent:"flex-end", gap:8, padding:"14px 20px", borderTop:"1px solid #1e1e2e", flexShrink:0, alignItems:"center" },
  fieldGrid:{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"10px 12px", marginBottom:12 },
  field:{ display:"flex", flexDirection:"column", gap:4 },
  fieldLbl:{ fontSize:10, fontWeight:700, color:"#666", letterSpacing:".07em", textTransform:"uppercase" },
  inp:{ background:"#111120", border:"1px solid #2a2a3e", borderRadius:7, color:"#e8e8f0", padding:"9px 12px", fontSize:14, outline:"none", width:"100%" },
  profitPreview:{ display:"flex", justifyContent:"space-between", alignItems:"center", background:"#0a0a18", border:"1px solid #2a2a3e", borderRadius:10, padding:"12px 16px", marginTop:8 },
  profitLbl:{ fontSize:11, color:"#666", fontWeight:700, letterSpacing:".06em", textTransform:"uppercase" },
  btnCancel:{ background:"transparent", border:"1px solid #2a2a3e", color:"#888", borderRadius:8, padding:"9px 18px", fontSize:13, fontWeight:700, cursor:"pointer" },
  btnSave:{ background:"linear-gradient(135deg,#6366f1,#8b5cf6)", color:"#fff", border:"none", borderRadius:8, padding:"9px 22px", fontSize:13, fontWeight:700, cursor:"pointer" },
  btnDeleteItem:{ background:"transparent", border:"1px solid #4a1a1a", color:"#f44", borderRadius:8, padding:"9px 18px", fontSize:13, fontWeight:700, cursor:"pointer", marginRight:"auto" },
};