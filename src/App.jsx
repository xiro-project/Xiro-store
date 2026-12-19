import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown, ArrowLeft, ArrowUpRight, Check, ChevronDown,
  Globe2, Menu, Minus, Plus, Search, ShoppingBag, SlidersHorizontal, X,
  Truck, ShieldCheck, RotateCcw, Headset, UserRound
} from 'lucide-react';
import { supabase } from './supabase';

const copy = {
  en: {
    drop: 'WEAR THE VISION', headline: 'MORE THAN CLOTHES.\nIT’S A LIFESTYLE.',
    intro: 'Premium streetwear designed for those who go beyond limits.',
    explore: 'Explore collection', featured: 'Selected pieces', view: 'View all pieces',
    note: 'Designed to be noticed. Made to be worn.', status: 'NEW SEASON / 001',
    empty: 'Your next favourite piece belongs here.', footer: 'Independent style. Distinct point of view.',
    search: 'Search the collection', all: 'All pieces', noResults: 'No pieces match your search.',
    choose: 'Select a size', color: 'Color', size: 'Size', add: 'Add to bag',
    added: 'Added to your bag', bag: 'Your bag', emptyBag: 'Your bag is waiting for something good.',
    subtotal: 'Subtotal', checkout: 'Place cash-on-delivery order', close: 'Continue exploring',
    signIn: 'Sign in', signUp: 'Create account', email: 'Email', password: 'Password', fullName: 'Full name', phone: 'Phone', city: 'City', address: 'Street address', orderPlaced: 'Your order was placed successfully.', authRequired: 'Sign in or create an account to continue.', loadingAction: 'Please wait...',
    loading: 'Loading the collection...', unavailable: 'Unavailable', stock: 'In stock',
    details: 'Product details', category: 'Category', quantity: 'Quantity'
  },
  ar: {
    drop: 'ارتدِ رؤيتك', headline: 'أكثر من مجرد ملابس.\nإنها أسلوب حياة.',
    intro: 'ملابس ستريت وير مميزة، مصممة للي دايمًا بيتخطوا حدودهم.',
    explore: 'اكتشف المجموعة', featured: 'اختيارات XIRO', view: 'عرض كل القطع',
    note: 'تصميم يلفت النظر. وراحة تناسب يومك.', status: 'الموسم الجديد / 001',
    empty: 'هنا هتلاقي قطعتك المفضلة الجاية.', footer: 'أسلوب مستقل. وهوية مختلفة.',
    search: 'ابحث في المجموعة', all: 'كل القطع', noResults: 'مفيش منتجات مطابقة للبحث.',
    choose: 'اختار المقاس', color: 'اللون', size: 'المقاس', add: 'أضف إلى الحقيبة',
    added: 'تمت الإضافة للحقيبة', bag: 'حقيبة التسوق', emptyBag: 'حقيبتك لسه فاضية.',
    subtotal: 'الإجمالي', checkout: 'تأكيد الطلب والدفع عند الاستلام', close: 'كمّل التصفح',
    signIn: 'تسجيل الدخول', signUp: 'إنشاء حساب', email: 'البريد الإلكتروني', password: 'كلمة المرور', fullName: 'الاسم بالكامل', phone: 'رقم الموبايل', city: 'المحافظة / المدينة', address: 'العنوان بالتفصيل', orderPlaced: 'تم تسجيل طلبك بنجاح.', authRequired: 'سجّل الدخول أو أنشئ حسابًا للمتابعة.', loadingAction: 'لحظة من فضلك...',
    loading: 'بنحمّل المجموعة...', unavailable: 'غير متاح', stock: 'متوفر',
    details: 'تفاصيل المنتج', category: 'التصنيف', quantity: 'الكمية'
  }
};

function getImage(product) {
  if (product.cover_image) return product.cover_image;
  const images = product.images;
  if (Array.isArray(images)) return typeof images[0] === 'string' ? images[0] : images[0]?.url || images[0]?.src || '';
  if (images && typeof images === 'object') return images.url || images.front || '';
  return '';
}

function money(value, lang) {
  return `${Number(value || 0).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')} EGP`;
}

function ProductCard({ product, lang, onOpen }) {
  const title = lang === 'ar' ? (product.name_ar || product.name) : product.name;
  const image = getImage(product);
  return <article className="product-card" onClick={() => onOpen(product)}>
    <button className="product-image" aria-label={`${lang === 'ar' ? 'عرض' : 'View'} ${title}`}>
      {image ? <img src={image} alt={title} loading="lazy" /> : <div className="image-placeholder"><span>XI<span>R</span>O</span><small>IMAGE PREVIEW</small></div>}
      <span className="product-index">XIRO / {String(product.id).slice(0, 4).toUpperCase()}</span>
      <span className="quick-add"><ArrowUpRight size={18}/></span>
    </button>
    {(product.galleryImages || []).filter(img => img.color_name).filter((img,index,all)=>all.findIndex(x=>(x.color_name||'').toLowerCase()===(img.color_name||'').toLowerCase())===index).length > 0 && <div className="product-color-previews">
      {(product.galleryImages || []).filter(img => img.color_name).filter((img,index,all)=>all.findIndex(x=>(x.color_name||'').toLowerCase()===(img.color_name||'').toLowerCase())===index).slice(0,5).map(img=><img key={img.id} src={img.image_url} alt={img.color_name} loading="lazy" title={img.color_name}/>)}
    </div>}
    <div className="product-meta"><h3>{title}</h3><span>{money(product.price, lang)}</span></div>
    <p className="product-sub">{lang === 'ar' ? 'تصميم XIRO' : 'XIRO essential'}</p>
  </article>;
}

export default function App() {
  const [lang, setLang] = useState('en');
  const [menuOpen, setMenuOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [variants, setVariants] = useState([]);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [variantsLoading, setVariantsLoading] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [bag, setBag] = useState([]);
  const [notice, setNotice] = useState('');
  const [session, setSession] = useState(null);
  const [authMode, setAuthMode] = useState('signin');
  const [authBusy, setAuthBusy] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', password: '', phone: '', city: '', address: '' });
  const [actionError, setActionError] = useState('');
  const t = copy[lang];
  const isArabic = lang === 'ar';

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    async function loadStore() {
      if (!supabase) { setLoading(false); setLoadError(true); return; }
      const [productResult, categoryResult, imageResult] = await Promise.all([
        supabase.from('products').select('id,category_id,name,name_ar,description,description_ar,slug,price,compare_at_price,cover_image,images,is_featured').eq('is_active', true).eq('is_demo', false).order('created_at', { ascending: false }),
        supabase.from('categories').select('id,name,name_ar,slug').eq('is_active', true).order('sort_order', { ascending: true }),
        supabase.from('product_images').select('id,product_id,color_name,image_url,alt_text,sort_order').order('sort_order')
      ]);
      if (!active) return;
      if (productResult.error) setLoadError(true);
      else setProducts((productResult.data || []).map(product => ({...product, galleryImages: (imageResult.data || []).filter(image => image.product_id === product.id)})));
      if (!categoryResult.error) setCategories(categoryResult.data || []);
      setLoading(false);
    }
    loadStore();
    return () => { active = false; };
  }, []);

  const filteredProducts = useMemo(() => products.filter(product => {
    const query = search.trim().toLocaleLowerCase();
    const matchesSearch = !query || [product.name, product.name_ar, product.description, product.description_ar].some(value => String(value || '').toLocaleLowerCase().includes(query));
    const matchesCategory = category === 'all' || product.category_id === category;
    return matchesSearch && matchesCategory;
  }), [products, search, category]);

  const bagCount = bag.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = bag.reduce((sum, item) => sum + Number(item.product.price || 0) * item.quantity, 0);

  async function openProduct(product) {
    setSelectedProduct(product);
    setSelectedVariant(null);
    setGalleryIndex(0);
    setVariants([]);
    setVariantsLoading(true);
    if (!supabase) { setVariantsLoading(false); return; }
    const { data, error } = await supabase.from('product_variants')
      .select('id,product_id,color_name,color_name_ar,color_hex,size,stock,image_front,image_back,is_active')
      .eq('product_id', product.id).eq('is_active', true).order('size', { ascending: true });
    setVariantsLoading(false);
    if (!error) setVariants(data || []);
  }

  function addToBag() {
    if (!selectedProduct || !selectedVariant || Number(selectedVariant.stock) < 1) return;
    setBag(current => {
      const existing = current.find(item => item.variant.id === selectedVariant.id);
      if (existing) return current.map(item => item.variant.id === selectedVariant.id
        ? { ...item, quantity: Math.min(item.quantity + 1, Number(selectedVariant.stock)) } : item);
      return [...current, { product: selectedProduct, variant: selectedVariant, quantity: 1 }];
    });
    setNotice(t.added);
    setSelectedProduct(null);
    setBagOpen(true);
    window.setTimeout(() => setNotice(''), 2200);
  }

  function changeQuantity(variantId, delta) {
    setBag(current => current.map(item => item.variant.id === variantId
      ? { ...item, quantity: Math.max(1, Math.min(item.quantity + delta, Number(item.variant.stock))) } : item));
  }

  async function submitAuth(event) {
    event.preventDefault(); setAuthBusy(true); setActionError('');
    try {
      if (!supabase) throw new Error('Supabase is not configured.');
      const result = authMode === 'signup'
        ? await supabase.auth.signUp({ email: form.email.trim(), password: form.password, options: { data: { full_name: form.fullName.trim() } } })
        : await supabase.auth.signInWithPassword({ email: form.email.trim(), password: form.password });
      if (result.error) throw result.error;
      if (result.data.session) setSession(result.data.session);
      else if (authMode === 'signup') setActionError(isArabic ? 'راجع بريدك الإلكتروني لتأكيد الحساب، ثم سجّل الدخول.' : 'Check your email to confirm your account, then sign in.');
    } catch (error) { setActionError(error.message || 'Authentication failed.'); }
    finally { setAuthBusy(false); }
  }

  async function submitCheckout(event) {
    event.preventDefault(); setCheckoutBusy(true); setActionError('');
    try {
      if (!session?.user) throw new Error(t.authRequired);
      const { data, error } = await supabase.rpc('create_xiro_order', {
        p_customer_name: form.fullName.trim(), p_customer_email: form.email.trim(),
        p_customer_phone: form.phone.trim(),
        p_shipping_address: { city: form.city.trim(), address: form.address.trim(), country: 'Egypt' },
        p_items: bag.map(item => ({ variant_id: item.variant.id, quantity: item.quantity }))
      });
      if (error) throw error;
      setBag([]); setBagOpen(false); setNotice(t.orderPlaced);
      window.setTimeout(() => setNotice(''), 3500);
    } catch (error) { setActionError(error.message || 'Could not place order.'); }
    finally { setCheckoutBusy(false); }
  }

  const heroTitle = t.headline.split('\n');

  return <main dir={isArabic ? 'rtl' : 'ltr'} lang={lang}>
    <div className="announcement"><span>XI<span className="metal">R</span>O STUDIO</span><span>{t.status}</span><span>CAIRO · EGYPT</span></div>
    <header className="nav">
      <button className="icon-button mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen ? <X/> : <Menu/>}</button>
      <a className="wordmark" href="#top">XI<span>R</span>O<span className="dot">.</span></a>
      <nav className={menuOpen ? 'nav-links open' : 'nav-links'}>
        <a className="active" href="#top" onClick={() => setMenuOpen(false)}>{isArabic ? 'الرئيسية' : 'Home'}</a>
        <a href="#collection" onClick={() => setMenuOpen(false)}>{isArabic ? 'تسوق' : 'Shop'} <ChevronDown size={13}/></a>
        <a href="#footer" onClick={() => setMenuOpen(false)}>{isArabic ? 'الدعم' : 'Support'}</a>
        <a href="#returns" onClick={() => setMenuOpen(false)}>{isArabic ? 'سياسة الاسترجاع' : 'Refund Policy'}</a>
        <a href="#about" onClick={() => setMenuOpen(false)}>{isArabic ? 'عن XIRO' : 'About'}</a>
      </nav>
      <div className="nav-actions">
        <button className="language" onClick={() => setLang(isArabic ? 'en' : 'ar')}><Globe2 size={15}/>{isArabic ? 'EN' : 'AR'}<ChevronDown size={13}/></button>
        <button className="icon-button" aria-label={t.search} onClick={() => { setSearchOpen(v => !v); document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' }); }}><Search size={20}/></button>
        <button className="icon-button bag" aria-label={t.bag} onClick={() => setBagOpen(true)}><ShoppingBag size={20}/><i>{bagCount}</i></button>
        <button className="icon-button account-button" aria-label="Account" onClick={() => setAccountOpen(true)}><UserRound size={19}/></button>
      </div>
    </header>

    <section className="hero" id="top">
      <div className="hero-grid"></div>
      <div className="hero-copy">
        <p className="eyebrow"><span className="eyebrow-line"></span>{t.drop}</p>
        <h1 className="hero-wordmark">XIRO</h1>
        <p className="hero-tagline">{isArabic ? <>أكثر من ملابس.<br/>إنها <em>أسلوب حياة.</em></> : <>MORE THAN CLOTHES.<br/>IT’S A <em>LIFESTYLE.</em></>}</p>
        <p className="hero-intro">{t.intro}</p>
        <div className="hero-actions">
          <a className="primary-link" href="#collection">{isArabic ? 'تسوق الآن' : 'Shop Now'}<ArrowUpRight size={18}/></a>
          <a className="secondary-link" href="#about">{isArabic ? 'اعرف المزيد' : 'Learn More'}<ArrowUpRight size={16}/></a>
        </div>
        <div className="hero-arrows"><span>←</span><span>→</span></div>
      </div>
      <div className="hero-art" aria-label="XIRO premium streetwear collection">
        <div className="hero-architecture"></div><div className="hero-light-beam"></div><div className="hero-rail"></div>
        {[0,1,2].map(index => {
          const product = products[index];
          const image = product ? getImage(product) : '';
          return <div className={"hero-hanger hero-hanger-" + (index + 1)} key={product ? product.id : index}>
            {image ? <img src={image} alt={product.name || 'XIRO shirt'} /> : <svg viewBox="0 0 300 360" aria-hidden="true"><defs><linearGradient id={"tee-gradient-" + index} x1="0" x2="1" y1="0" y2="1"><stop stopColor={index===1?'#e4e7eb':index===2?'#6e747b':'#343b44'}/><stop offset="1" stopColor={index===1?'#929ba7':index===2?'#20252c':'#080b10'}/></linearGradient></defs><path d="M91 35 119 20 181 20 209 35 280 80 246 151 218 135 222 340 78 340 82 135 54 151 20 80Z" fill={"url(#tee-gradient-" + index + ")"} stroke="#d7e5f5" strokeOpacity=".3"/><path d="M119 20Q150 59 181 20" fill="none" stroke="#bfcbd8" strokeWidth="6" opacity=".55"/><text x="150" y="180" textAnchor="middle" fill={index===1?'#202832':'#d9e5f2'} fontSize="18" fontWeight="700" fontStyle="italic">XIRO</text></svg>}
            <div className="hanger-hook"></div>
          </div>;
        })}
        <div className="hero-brand-mark">X</div>
        <div className="hero-count"><b>01</b><span></span><small>02<br/>03</small></div>
      </div>
    </section>
    <section className="service-strip" id="returns">
      <div className="service-item"><Truck/><span><strong>{isArabic?'شحن سريع':'Fast Shipping'}</strong><small>{isArabic?'في جميع أنحاء مصر':'Across Egypt'}</small></span></div>
      <div className="service-item"><ShieldCheck/><span><strong>{isArabic?'مدفوعات آمنة':'Secure Payments'}</strong><small>{isArabic?'بياناتك بأمان':'Your data is safe'}</small></span></div>
      <div className="service-item"><RotateCcw/><span><strong>{isArabic?'استرجاع سهل':'Easy Returns'}</strong><small>{isArabic?'خلال 14 يوم':'Within 14 days'}</small></span></div>
      <div className="service-item"><Headset/><span><strong>{isArabic?'دعم متواصل':'24/7 Support'}</strong><small>{isArabic?'دائمًا هنا للمساعدة':'Always here to help'}</small></span></div>
    </section>
    <section className="manifesto" id="about">
      <p className="eyebrow">01 / {isArabic ? 'الفكرة' : 'THE APPROACH'}</p>
      <p>{isArabic ? 'مش مجرد ملابس. دي طريقة مختلفة للتعبير عن نفسك.' : <>Not just what you wear.<br/><em>A different way to show up.</em></>}</p>
      <span className="manifesto-mark">X—R</span>
    </section>

    <section className="collection" id="collection">
      <div className="section-heading">
        <div><p className="eyebrow">OUR LATEST COLLECTION</p><h2>{isArabic ? 'اكتشف الجديد' : <>DISCOVER THE <em>NEW</em></>}</h2></div>
        <button className="text-link view-all" onClick={() => { setCategory('all'); setSearch(''); setSearchOpen(false); }}>{t.view}<ArrowUpRight size={16}/></button>
      </div>
      <div className="collection-tools">
        <div className="category-list"><button className={category === 'all' ? 'category-chip active' : 'category-chip'} onClick={() => setCategory('all')}>{t.all}</button>
          {categories.map(item => <button key={item.id} className={category === item.id ? 'category-chip active' : 'category-chip'} onClick={() => setCategory(item.id)}>{isArabic ? item.name_ar || item.name : item.name}</button>)}
        </div>
        <button className="filter-toggle" onClick={() => setSearchOpen(v => !v)}><SlidersHorizontal size={15}/>{isArabic ? 'بحث' : 'Search'}</button>
      </div>
      {searchOpen && <div className="search-panel"><Search size={17}/><input autoFocus value={search} onChange={e => setSearch(e.target.value)} placeholder={t.search}/><button onClick={() => { setSearch(''); setSearchOpen(false); }} aria-label="Close search"><X size={17}/></button></div>}
      {loading ? <div className="loading-line"><span></span>{t.loading}</div> : loadError ? <div className="empty-state"><div className="empty-symbol">X.</div><p>{isArabic ? 'تعذر تحميل المنتجات حاليًا.' : 'The collection could not be loaded.'}</p><small>{isArabic ? 'راجع إعدادات اتصال Supabase.' : 'Check the Supabase connection settings.'}</small></div> :
        filteredProducts.length ? <div className="product-grid">{filteredProducts.map(product => <ProductCard key={product.id} product={product} lang={lang} onOpen={openProduct}/>)}</div> :
        <div className="empty-state"><div className="empty-symbol">X.</div><p>{products.length ? t.noResults : t.empty}</p><small>{isArabic ? 'ستظهر المنتجات هنا بعد إضافتها من لوحة الإدارة.' : 'Products will appear here once added in the admin dashboard.'}</small></div>}
    </section>

    <section className="closing" id="footer"><div className="closing-glow"></div><p className="eyebrow">XI<span className="metal">R</span>O / STUDIO</p><h2>{isArabic ? 'التفاصيل تصنع الفرق.' : 'Details make\nthe difference.'}</h2><p>{t.note}</p><a href="mailto:support@xiro.example" className="text-link">{isArabic ? 'تواصل معانا' : 'Get in touch'}<ArrowUpRight size={16}/></a></section>
    <footer><a className="wordmark" href="#top">XI<span>R</span>O<span className="dot">.</span></a><span>{t.footer}</span><span>© XIRO 2026</span></footer>

    {selectedProduct && <div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) setSelectedProduct(null); }}>
      <section className="product-modal" role="dialog" aria-modal="true" aria-label={t.details}>
        <button className="modal-close" onClick={() => setSelectedProduct(null)} aria-label="Close"><X/></button>
        <div className="modal-image">
          {(() => {
            const color = selectedVariant?.color_name;
            const all = selectedProduct.galleryImages || [];
            const colorImages = color ? all.filter(img => (img.color_name || '').toLowerCase() === color.toLowerCase()) : [];
            const general = all.filter(img => !img.color_name);
            const visible = colorImages.length ? colorImages : [...general, ...all.filter(img => img.color_name)];
            const fallback = getImage(selectedProduct);
            const current = visible[galleryIndex]?.image_url || fallback;
            return <div className="xiro-gallery">
              {current ? <img src={current} alt={visible[galleryIndex]?.alt_text || selectedProduct.name}/> : <div className="image-placeholder"><span>XI<span>R</span>O</span></div>}
              {visible.length > 1 && <div className="xiro-gallery-controls">
                <button type="button" onClick={() => setGalleryIndex(i => (i - 1 + visible.length) % visible.length)}>←</button>
                <span>{galleryIndex + 1} / {visible.length}</span>
                <button type="button" onClick={() => setGalleryIndex(i => (i + 1) % visible.length)}>→</button>
              </div>}
              {visible.length > 1 && <div className="xiro-gallery-thumbs">{visible.map((img,i)=><button type="button" className={i===galleryIndex?'active':''} key={img.id} onClick={()=>setGalleryIndex(i)}><img src={img.image_url} alt={img.alt_text||''}/></button>)}</div>}
            </div>;
          })()}
        </div>
        <div className="modal-info">
          <p className="eyebrow">XIRO / PRODUCT</p>
          <h2>{isArabic ? selectedProduct.name_ar || selectedProduct.name : selectedProduct.name}</h2>
          <strong className="modal-price">{money(selectedProduct.price, lang)}</strong>
          <p className="modal-description">{isArabic ? selectedProduct.description_ar || selectedProduct.description : selectedProduct.description}</p>
          <div className="option-heading"><span>{t.color}</span>{selectedVariant && <small>{isArabic ? selectedVariant.color_name_ar || selectedVariant.color_name : selectedVariant.color_name}</small>}</div>
          <div className="variant-colors">{[...new Map(variants.map(v => [v.color_name, v])).values()].map(v => <button key={v.color_name} className={selectedVariant?.color_name === v.color_name ? 'color-option selected' : 'color-option'} style={{ '--swatch': v.color_hex || '#777' }} onClick={() => { setSelectedVariant(variants.find(x => x.color_name === v.color_name) || null); setGalleryIndex(0); }} aria-label={v.color_name}><span/></button>)}</div>
          <div className="option-heading"><span>{t.size}</span><small>{selectedVariant ? (Number(selectedVariant.stock) > 0 ? t.stock : t.unavailable) : t.choose}</small></div>
          <div className="size-options">{[...new Set(variants.filter(v => !selectedVariant || v.color_name === selectedVariant.color_name).map(v => v.size))].map(size => { const v = variants.find(x => x.size === size && (!selectedVariant || x.color_name === selectedVariant.color_name)); return <button key={size} disabled={!v || Number(v.stock) < 1} className={selectedVariant?.id === v?.id ? 'size-option selected' : 'size-option'} onClick={() => setSelectedVariant(v)}>{size}</button>; })}</div>
          {variantsLoading ? <p className="variant-hint">{isArabic ? 'بنحمّل المقاسات...' : 'Loading available sizes...'}</p> : !variants.length ? <p className="variant-hint">{isArabic ? 'لا توجد مقاسات متاحة حاليًا.' : 'No variants available yet.'}</p> : null}
          <button className="add-button" disabled={!selectedVariant || Number(selectedVariant.stock) < 1} onClick={addToBag}>{t.add}<ArrowUpRight size={17}/></button>
        </div>
      </section>
    </div>}

    {accountOpen && <div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) setAccountOpen(false); }}>
      <section className="account-modal" role="dialog" aria-modal="true" aria-label={isArabic ? 'الحساب' : 'Account'}>
        <button className="modal-close" onClick={() => setAccountOpen(false)} aria-label="Close"><X/></button>
        <p className="eyebrow">XIRO / ACCOUNT</p>
        {session?.user ? <>
          <h2>{isArabic ? 'أهلاً بعودتك' : 'Welcome back'}</h2>
          <p className="account-email">{session.user.email}</p>
          <button className="add-button" onClick={async () => { await supabase.auth.signOut(); setAccountOpen(false); }}>{isArabic ? 'تسجيل الخروج' : 'Sign out'}</button>
        </> : <>
          <h2>{authMode === 'signup' ? t.signUp : t.signIn}</h2>
          <form className="xiro-action-form" onSubmit={submitAuth}>
            {authMode === 'signup' && <input required minLength="2" placeholder={t.fullName} value={form.fullName} onChange={e => setForm({...form,fullName:e.target.value})}/>}
            <input required type="email" placeholder={t.email} value={form.email} onChange={e => setForm({...form,email:e.target.value})}/>
            <input required type="password" minLength="6" placeholder={t.password} value={form.password} onChange={e => setForm({...form,password:e.target.value})}/>
            <button className="add-button" disabled={authBusy}>{authBusy ? t.loadingAction : authMode === 'signup' ? t.signUp : t.signIn}</button>
            <button type="button" className="text-link" onClick={() => {setAuthMode(authMode === 'signup' ? 'signin' : 'signup');setActionError('');}}>{authMode === 'signup' ? t.signIn : t.signUp}</button>
          </form>
          {actionError && <p className="xiro-form-error" role="alert">{actionError}</p>}
        </>}
      </section>
    </div>}

    {bagOpen && <div className="overlay bag-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setBagOpen(false); }}>
      <aside className="bag-drawer" role="dialog" aria-modal="true" aria-label={t.bag}>
        <div className="drawer-heading"><div><p className="eyebrow">XIRO / STUDIO</p><h2>{t.bag}</h2></div><button className="modal-close" onClick={() => setBagOpen(false)} aria-label="Close"><X/></button></div>
        {!bag.length ? <div className="bag-empty"><ShoppingBag size={32}/><p>{t.emptyBag}</p><button className="text-link" onClick={() => setBagOpen(false)}>{t.close}<ArrowLeft size={15}/></button></div> : <>
          <div className="bag-items">{bag.map(item => <article className="bag-item" key={item.variant.id}><div className="bag-item-image">{getImage(item.product) && <img src={getImage(item.product)} alt=""/>}</div><div className="bag-item-info"><h3>{isArabic ? item.product.name_ar || item.product.name : item.product.name}</h3><p>{isArabic ? item.variant.color_name_ar || item.variant.color_name : item.variant.color_name} · {item.variant.size}</p><strong>{money(item.product.price, lang)}</strong><div className="quantity-control"><button onClick={() => changeQuantity(item.variant.id, -1)} aria-label="Decrease"><Minus size={13}/></button><span>{item.quantity}</span><button onClick={() => changeQuantity(item.variant.id, 1)} aria-label="Increase"><Plus size={13}/></button></div></div><button className="remove-item" onClick={() => setBag(current => current.filter(x => x.variant.id !== item.variant.id))} aria-label="Remove"><X size={16}/></button></article>)}</div>
          <div className="bag-summary"><div><span>{t.subtotal}</span><strong>{money(subtotal, lang)}</strong></div>
            {!session?.user ? <form className="xiro-action-form" onSubmit={submitAuth}>
              <h3>{authMode === 'signup' ? t.signUp : t.signIn}</h3>
              {authMode === 'signup' && <input required minLength="2" placeholder={t.fullName} value={form.fullName} onChange={e => setForm({...form,fullName:e.target.value})}/>}
              <input required type="email" placeholder={t.email} value={form.email} onChange={e => setForm({...form,email:e.target.value})}/>
              <input required type="password" minLength="6" placeholder={t.password} value={form.password} onChange={e => setForm({...form,password:e.target.value})}/>
              <button className="add-button" disabled={authBusy}>{authBusy ? t.loadingAction : authMode === 'signup' ? t.signUp : t.signIn}</button>
              <button type="button" className="text-link" onClick={() => {setAuthMode(authMode === 'signup' ? 'signin' : 'signup');setActionError('');}}>{authMode === 'signup' ? t.signIn : t.signUp}</button>
            </form> : <form className="xiro-action-form" onSubmit={submitCheckout}>
              <h3>{isArabic ? 'بيانات التوصيل' : 'Delivery details'}</h3>
              <input required placeholder={t.fullName} value={form.fullName} onChange={e => setForm({...form,fullName:e.target.value})}/>
              <input type="email" placeholder={t.email} value={form.email || session.user.email || ''} onChange={e => setForm({...form,email:e.target.value})}/>
              <input required type="tel" placeholder={t.phone} value={form.phone} onChange={e => setForm({...form,phone:e.target.value})}/>
              <input required placeholder={t.city} value={form.city} onChange={e => setForm({...form,city:e.target.value})}/>
              <textarea required placeholder={t.address} value={form.address} onChange={e => setForm({...form,address:e.target.value})}/>
              <button className="add-button" disabled={checkoutBusy}>{checkoutBusy ? t.loadingAction : t.checkout}</button>
              <button type="button" className="text-link" onClick={() => supabase.auth.signOut()}>{isArabic ? 'تسجيل الخروج' : 'Sign out'}</button>
            </form>}
            {actionError && <p className="xiro-form-error" role="alert">{actionError}</p>}
            <small>{isArabic ? 'الدفع عند الاستلام. يتم التحقق من السعر والمخزون داخل قاعدة البيانات قبل تسجيل الطلب.' : 'Cash on delivery. Price and stock are verified securely by the database before the order is created.'}</small>
          </div>
        </>}
      </aside>
    </div>}
    {notice && <div className="toast"><Check size={16}/>{notice}</div>}
  </main>;
}
