import { useEffect, useState } from 'react';
import { supabase } from './supabase';

const blank = { name: '', name_ar: '', slug: '', price: '', description: '', cover_image: '', color_name: 'Black', color_name_ar: 'أسود', color_hex: '#171717', sizes: 'S, M, L, XL', stock: '0' };
const inputStyle = { width: '100%', padding: 12, margin: '6px 0 12px', background: '#171719', color: '#fff', border: '1px solid #38383b', borderRadius: 3, boxSizing: 'border-box' };
const buttonStyle = { padding: '11px 16px', background: '#d7c7a2', color: '#171717', border: 0, cursor: 'pointer', fontWeight: 700, borderRadius: 2 };
const panelStyle = { background: '#111113', border: '1px solid #303034', padding: 20, minWidth: 0 };

export default function Admin() {
  const [session, setSession] = useState(null);
  const [role, setRole] = useState('checking');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [form, setForm] = useState(blank);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [variants, setVariants] = useState({});
  const [expanded, setExpanded] = useState({});
  const [newVariant, setNewVariant] = useState({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) { setRole('unconfigured'); return; }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let alive = true;
    async function verify() {
      if (!session?.user) { setRole('signedout'); return; }
      const { data, error: profileError } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
      if (!alive) return;
      if (profileError) { setRole('denied'); setError(profileError.message); return; }
      setRole(data?.role === 'admin' ? 'admin' : 'denied');
    }
    verify(); return () => { alive = false; };
  }, [session]);

  async function refresh() {
    const [p, o] = await Promise.all([
      supabase.from('products').select('id,name,name_ar,price,is_active,created_at').order('created_at', { ascending: false }),
      supabase.from('orders').select('id,order_number,customer_name,customer_phone,total,payment_status,order_status,created_at').order('created_at', { ascending: false }).limit(100)
    ]);
    if (p.error || o.error) throw p.error || o.error;
    setProducts(p.data || []); setOrders(o.data || []);
  }

  useEffect(() => { if (role === 'admin') refresh().catch(e => setError(e.message)); }, [role]);

  async function signIn(e) {
    e.preventDefault(); setBusy(true); setError('');
    const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) setError(authError.message); else setSession(data.session);
    setBusy(false);
  }

  async function createProduct(e) {
    e.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const slug = form.slug.trim() || form.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      if (!slug) throw new Error('Add an English name or enter a product slug.');
      const sizes = [...new Set(form.sizes.split(',').map(x => x.trim()).filter(Boolean))];
      if (!sizes.length) throw new Error('Enter at least one size, for example S, M, L, XL.');
      const { data: product, error: productError } = await supabase.from('products').insert({
        name: form.name.trim(), name_ar: form.name_ar.trim() || null, slug,
        price: Number(form.price), description: form.description.trim(),
        cover_image: form.cover_image.trim() || null, is_active: true
      }).select('id').single();
      if (productError) throw productError;
      const rows = sizes.map(size => ({ product_id: product.id, color_name: form.color_name.trim(), color_name_ar: form.color_name_ar.trim(), color_hex: form.color_hex, size, stock: Number(form.stock), is_active: true }));
      const { error: variantError } = await supabase.from('product_variants').insert(rows);
      if (variantError) {
        await supabase.from('products').delete().eq('id', product.id);
        throw variantError;
      }
      setForm(blank); setMessage(`Product created with ${sizes.length} size options.`); await refresh();
    } catch (e2) { setError(e2.message); }
    finally { setBusy(false); }
  }

  async function loadVariants(productId) {
    setError('');
    const { data, error: loadError } = await supabase.from('product_variants').select('id,product_id,color_name,color_name_ar,color_hex,size,stock,is_active').eq('product_id', productId).order('color_name').order('size');
    if (loadError) { setError(loadError.message); return; }
    setVariants(current => ({ ...current, [productId]: data || [] }));
    setExpanded(current => ({ ...current, [productId]: true }));
  }

  async function saveStock(variantId, stock) {
    const amount = Number(stock);
    if (!Number.isInteger(amount) || amount < 0) { setError('Stock must be a whole number equal to or above zero.'); return; }
    const { error: updateError } = await supabase.from('product_variants').update({ stock: amount }).eq('id', variantId);
    if (updateError) setError(updateError.message); else setMessage('Stock updated.');
  }

  async function addVariant(productId) {
    const draft = newVariant[productId] || { color_name: 'Black', color_name_ar: 'أسود', color_hex: '#171717', size: 'M', stock: '0' };
    setError('');
    const { error: insertError } = await supabase.from('product_variants').insert({ product_id: productId, ...draft, stock: Number(draft.stock), is_active: true });
    if (insertError) setError(insertError.message);
    else { setMessage('New size/color option added.'); setNewVariant(current => ({ ...current, [productId]: { color_name: 'Black', color_name_ar: 'أسود', color_hex: '#171717', size: 'M', stock: '0' } })); await loadVariants(productId); }
  }

  async function toggleVariant(variant) {
    const { error: updateError } = await supabase.from('product_variants').update({ is_active: !variant.is_active }).eq('id', variant.id);
    if (updateError) setError(updateError.message); else await loadVariants(variant.product_id);
  }

  async function toggleProduct(product) {
    const { error: updateError } = await supabase.from('products').update({ is_active: !product.is_active, updated_at: new Date().toISOString() }).eq('id', product.id);
    if (updateError) setError(updateError.message); else { setMessage(product.is_active ? 'Product hidden from the storefront.' : 'Product is visible in the storefront.'); await refresh(); }
  }

  async function updateStatus(id, order_status) {
    setError('');
    const { error: updateError } = await supabase.from('orders').update({ order_status, updated_at: new Date().toISOString() }).eq('id', id);
    if (updateError) setError(updateError.message); else { setMessage('Order status updated.'); await refresh(); }
  }

  const shell = { minHeight: '100vh', background: '#0b0b0c', color: '#eee', padding: '28px max(16px, 5vw)', fontFamily: 'Arial,sans-serif', boxSizing: 'border-box' };
  if (role === 'unconfigured') return <main style={shell}><h1>XIRO / ADMIN</h1><p>Supabase is not configured.</p></main>;
  if (role === 'checking') return <main style={shell}><h1>XIRO / ADMIN</h1><p>Checking access…</p></main>;
  if (role === 'signedout') return <main style={shell}><form onSubmit={signIn} style={{ maxWidth: 420, margin: '10vh auto' }}><p style={{ letterSpacing: 4, color: '#d7c7a2' }}>XI<span style={{ color: '#fff' }}>R</span>O / ADMIN</p><h1>Administrator sign in</h1><label>Email<input style={inputStyle} type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label><label>Password<input style={inputStyle} type="password" required value={password} onChange={e => setPassword(e.target.value)} /></label><button style={buttonStyle} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>{error && <p style={{ color: '#ff9b9b' }}>{error}</p>}</form></main>;
  if (role === 'denied') return <main style={shell}><h1>Access denied</h1><p>This account does not have the administrator role.</p><button style={buttonStyle} onClick={() => supabase.auth.signOut()}>Sign out</button>{error && <p>{error}</p>}</main>;

  return <main style={shell}>
    <header style={{ display: 'flex', flexWrap: 'wrap', gap: 18, justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #333', paddingBottom: 20 }}><div><p style={{ color: '#d7c7a2', letterSpacing: 4 }}>XI<span style={{ color: '#fff' }}>R</span>O / CONTROL</p><h1 style={{ margin: 0 }}>Store dashboard</h1><small style={{ color: '#999' }}>Products, inventory and customer orders</small></div><button style={buttonStyle} onClick={() => supabase.auth.signOut()}>Sign out</button></header>
    {error && <p role="alert" style={{ color: '#ff9b9b', lineHeight: 1.5 }}>{error}</p>}{message && <p role="status" style={{ color: '#c6d9bb' }}>{message}</p>}
    <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,320px),1fr))', gap: 24, marginTop: 28 }}>
      <form onSubmit={createProduct} style={panelStyle}><h2>Add product</h2>
        <label>Name<input style={inputStyle} required value={form.name} onChange={e => setForm({...form,name:e.target.value})}/></label>
        <label>Arabic name<input style={inputStyle} value={form.name_ar} onChange={e => setForm({...form,name_ar:e.target.value})}/></label>
        <label>Slug (optional)<input style={inputStyle} value={form.slug} onChange={e => setForm({...form,slug:e.target.value})}/></label>
        <label>Price (EGP)<input style={inputStyle} required type="number" min="0" step="0.01" value={form.price} onChange={e => setForm({...form,price:e.target.value})}/></label>
        <label>Description<textarea style={{ ...inputStyle, minHeight: 90 }} value={form.description} onChange={e => setForm({...form,description:e.target.value})}/></label>
        <label>Cover image URL<input style={inputStyle} type="url" value={form.cover_image} onChange={e => setForm({...form,cover_image:e.target.value})}/></label>
        <h3>First color and inventory</h3><label>Color<input style={inputStyle} required value={form.color_name} onChange={e => setForm({...form,color_name:e.target.value})}/></label>
        <label>Arabic color<input style={inputStyle} value={form.color_name_ar} onChange={e => setForm({...form,color_name_ar:e.target.value})}/></label>
        <label>Color swatch<input style={{ ...inputStyle, height: 44, padding: 4 }} type="color" value={form.color_hex} onChange={e => setForm({...form,color_hex:e.target.value})}/></label>
        <label>Sizes (comma separated)<input style={inputStyle} required value={form.sizes} onChange={e => setForm({...form,sizes:e.target.value})} placeholder="S, M, L, XL"/></label>
        <label>Stock per size<input style={inputStyle} required type="number" min="0" step="1" value={form.stock} onChange={e => setForm({...form,stock:e.target.value})}/></label>
        <button style={buttonStyle} disabled={busy}>{busy ? 'Saving…' : 'Create product'}</button>
      </form>
      <section style={panelStyle}><h2>Products ({products.length})</h2>{products.length === 0 && <p style={{ color: '#999' }}>No products yet. Add the first product using the form.</p>}{products.map(p => <article key={p.id} style={{ padding: '14px 0', borderBottom: '1px solid #29292c' }}><div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'center' }}><strong>{p.name}</strong><strong>{Number(p.price).toLocaleString()} EGP</strong></div><p style={{ color: '#aaa', fontSize: 12 }}>{p.is_active ? 'Visible in store' : 'Hidden'} · {p.id.slice(0,8)}</p><div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}><button style={buttonStyle} type="button" onClick={() => expanded[p.id] ? setExpanded(s => ({ ...s, [p.id]: false })) : loadVariants(p.id)}>{expanded[p.id] ? 'Hide inventory' : 'Manage inventory'}</button><button type="button" style={{ ...buttonStyle, background: '#29292c', color: '#eee' }} onClick={() => toggleProduct(p)}>{p.is_active ? 'Hide product' : 'Publish product'}</button></div>
        {expanded[p.id] && <div style={{ marginTop: 14, padding: 12, background: '#19191b' }}><h4>Size and color stock</h4>{(variants[p.id] || []).map(v => <div key={v.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 78px auto', gap: 8, alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #333' }}><span style={{ fontSize: 12 }}>{v.color_name} / {v.size} {v.is_active ? '' : '(disabled)'}</span><input aria-label={`Stock ${v.color_name} ${v.size}`} style={{ ...inputStyle, margin: 0, padding: 8 }} type="number" min="0" value={v.stock} onChange={e => setVariants(s => ({ ...s, [p.id]: s[p.id].map(x => x.id === v.id ? { ...x, stock: e.target.value } : x) }))} onBlur={e => saveStock(v.id, e.target.value)}/><button type="button" style={{ ...buttonStyle, padding: '8px 10px', background: v.is_active ? '#333' : '#d7c7a2', color: v.is_active ? '#fff' : '#171717' }} onClick={() => toggleVariant(v)}>{v.is_active ? 'Disable' : 'Enable'}</button></div>)}
          <h4 style={{ marginTop: 18 }}>Add another color / size</h4>{(() => { const d = newVariant[p.id] || { color_name: 'White', color_name_ar: 'أبيض', color_hex: '#eeeeee', size: 'M', stock: '0' }; const set = patch => setNewVariant(s => ({ ...s, [p.id]: { ...d, ...patch } })); return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(110px,1fr))', gap: 8 }}><input aria-label="Color" style={inputStyle} value={d.color_name} onChange={e => set({ color_name: e.target.value })}/><input aria-label="Arabic color" style={inputStyle} value={d.color_name_ar} onChange={e => set({ color_name_ar: e.target.value })}/><input aria-label="Size" style={inputStyle} value={d.size} onChange={e => set({ size: e.target.value })}/><input aria-label="Stock" style={inputStyle} type="number" min="0" value={d.stock} onChange={e => set({ stock: e.target.value })}/><input aria-label="Color swatch" style={{ ...inputStyle, padding: 3 }} type="color" value={d.color_hex} onChange={e => set({ color_hex: e.target.value })}/><button type="button" style={buttonStyle} onClick={() => addVariant(p.id)}>Add option</button></div>; })()}</div>}
      </article>)}</section>
    </section>
    <section style={{ ...panelStyle, marginTop: 28, overflowX: 'auto' }}><h2>Recent orders ({orders.length})</h2>{orders.length === 0 ? <p style={{ color: '#999' }}>No orders have been placed yet.</p> : <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720, textAlign: 'left' }}><thead><tr>{['Order','Customer','Phone','Total','Payment','Status'].map(x => <th key={x} style={{ padding: 10, borderBottom: '1px solid #444' }}>{x}</th>)}</tr></thead><tbody>{orders.map(o => <tr key={o.id}><td style={{ padding: 10 }}>{o.order_number}</td><td style={{ padding: 10 }}>{o.customer_name}</td><td style={{ padding: 10 }}>{o.customer_phone}</td><td style={{ padding: 10 }}>{Number(o.total).toLocaleString()} EGP</td><td style={{ padding: 10 }}>{o.payment_status}</td><td style={{ padding: 10 }}><select aria-label={`Status for ${o.order_number}`} value={o.order_status} onChange={e => updateStatus(o.id,e.target.value)} style={{ ...inputStyle, width: 150, margin: 0 }}>{['pending','confirmed','processing','shipped','delivered','cancelled'].map(x => <option key={x}>{x}</option>)}</select></td></tr>)}</tbody></table>}</section>
  </main>;
}
