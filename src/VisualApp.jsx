import { useState } from 'react';
import { ArrowDown, ArrowUpRight, Menu, X, Globe2, Instagram, MoveUpRight } from 'lucide-react';
import './visual.css';

const pieces = [
  { id: '01', name: 'FORM / 01', ar: 'التكوين / 01', type: 'OVERSIZED TEE', tone: 'silver' },
  { id: '02', name: 'FORM / 02', ar: 'التكوين / 02', type: 'STRUCTURED LAYER', tone: 'ice' },
  { id: '03', name: 'FORM / 03', ar: 'التكوين / 03', type: 'DAILY UNIFORM', tone: 'graphite' }
];

function Garment({ tone = 'silver', small = false }) {
  return <svg className={small ? 'garment garment-small' : 'garment'} viewBox="0 0 420 480" role="img" aria-label="XIRO apparel concept">
    <defs>
      <linearGradient id={'cloth-' + tone} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={tone === 'ice' ? '#e7f3ff' : tone === 'graphite' ? '#596575' : '#d8e0e8'}/>
        <stop offset=".48" stopColor={tone === 'ice' ? '#91b9d8' : tone === 'graphite' ? '#202a36' : '#8997a5'}/>
        <stop offset="1" stopColor={tone === 'ice' ? '#526f8c' : tone === 'graphite' ? '#080e16' : '#303b49'}/>
      </linearGradient>
      <linearGradient id={'shade-' + tone} x1="0" y1="0" x2="1" y2="0">
        <stop stopColor="#fff" stopOpacity=".22"/><stop offset=".5" stopColor="#fff" stopOpacity="0"/><stop offset="1" stopColor="#000" stopOpacity=".3"/>
      </linearGradient>
      <filter id="shadow"><feGaussianBlur stdDeviation="14"/></filter>
    </defs>
    <ellipse cx="210" cy="440" rx="130" ry="18" fill="#000" opacity=".45" filter="url(#shadow)"/>
    <path d="M135 57 171 36Q210 57 249 36L285 57 382 128 338 218 294 194 302 438 118 438 126 194 82 218 38 128Z" fill={'url(#cloth-' + tone + ')'} stroke="#e8f4ff" strokeOpacity=".24" strokeWidth="2"/>
    <path d="M171 36Q210 95 249 36" fill="none" stroke="#eaf5ff" strokeOpacity=".48" strokeWidth="8"/>
    <path d="M135 57 126 194 118 438M285 57 294 194 302 438" fill="none" stroke="#fff" strokeOpacity=".12" strokeWidth="2"/>
    <path d="M135 57 171 36Q210 57 249 36L285 57 382 128 338 218 294 194 302 438 118 438 126 194 82 218 38 128Z" fill={'url(#shade-' + tone + ')'} />
    <text x="210" y="250" textAnchor="middle" fill="#f2f7fc" fillOpacity=".8" fontSize="22" fontFamily="Arial" letterSpacing="8">XIRO</text>
    <path d="M150 416H270" stroke="#fff" strokeOpacity=".25"/>
  </svg>;
}

export default function VisualApp() {
  const [lang, setLang] = useState('en');
  const [menu, setMenu] = useState(false);
  const ar = lang === 'ar';
  const t = ar ? {
    home: 'الرئيسية', collection: 'المجموعة', story: 'الحكاية', contact: 'تواصل',
    over: 'ما وراء المألوف', title: <>بساطة لها<br/><i>حضور.</i></>, intro: 'تصميم هادئ. تفاصيل محسوبة. وهوية لا تحتاج إلى شرح.',
    explore: 'اكتشف المجموعة', scroll: 'اكتشف XIRO', selected: 'اختيارات الاستوديو',
    selectedSub: 'قطع مختارة — إصدار تجريبي', storyTitle: <>الفكرة في<br/><i>التفاصيل.</i></>,
    storyText: 'نؤمن أن القطعة الجيدة لا تحتاج إلى ضجيج. خطوط واضحة، خامات بصرية غنية، ومساحة تترك للبساطة أن تتكلم.',
    contactTitle: 'قريبًا، بشكل مختلف.', contactText: 'XIRO — تجربة بصرية قيد التطوير.'
  } : {
    home: 'Home', collection: 'Collection', story: 'The approach', contact: 'Contact',
    over: 'BEYOND THE ORDINARY', title: <>QUIET FORM.<br/><i>STRONG PRESENCE.</i></>, intro: 'Considered design. Deliberate details. An identity that speaks without trying.',
    explore: 'Explore the collection', scroll: 'Discover XIRO', selected: 'THE SELECTED FORMS',
    selectedSub: 'A study in essentials — visual preview', storyTitle: <>LESS, BUT<br/><i>NEVER ORDINARY.</i></>,
    storyText: 'We believe a good piece needs no noise. Clear lines, rich visual texture, and enough space for simplicity to speak.',
    contactTitle: 'A different form is coming.', contactText: 'XIRO — A visual experience in progress.'
  };
  return <main className="visual-site" dir={ar ? 'rtl' : 'ltr'} lang={lang}>
    <div className="visual-topline"><span>XIRO / STUDIO</span><span>CAIRO · EGYPT</span><span>VISUAL EDITION — 001</span></div>
    <header className="visual-nav">
      <button className="visual-menu" onClick={() => setMenu(!menu)} aria-label="Toggle menu">{menu ? <X/> : <Menu/>}</button>
      <a className="visual-logo" href="#home">XI<span>R</span>O<span className="logo-period">.</span></a>
      <nav className={menu ? 'visual-links is-open' : 'visual-links'}>
        <a href="#home" onClick={() => setMenu(false)}>{t.home}</a>
        <a href="#collection" onClick={() => setMenu(false)}>{t.collection}</a>
        <a href="#story" onClick={() => setMenu(false)}>{t.story}</a>
        <a href="#contact" onClick={() => setMenu(false)}>{t.contact}</a>
      </nav>
      <button className="visual-language" onClick={() => setLang(ar ? 'en' : 'ar')}><Globe2 size={15}/>{ar ? 'EN' : 'AR'}</button>
    </header>

    <section className="visual-hero" id="home">
      <div className="visual-grain"/>
      <div className="visual-hero-copy">
        <p className="visual-kicker"><span/> {t.over}</p>
        <h1>{t.title}</h1>
        <p className="visual-intro">{t.intro}</p>
        <a className="visual-cta" href="#collection">{t.explore}<ArrowUpRight size={17}/></a>
        <div className="visual-hero-foot"><span>01 — 03</span><span>SCROLL TO EXPLORE <ArrowDown size={13}/></span></div>
      </div>
      <div className="visual-stage">
        <div className="stage-halo halo-one"/><div className="stage-halo halo-two"/>
        <div className="stage-orbit"/>
        <div className="stage-caption stage-caption-top">X / FORM STUDY</div>
        <div className="stage-garment stage-garment-back"><Garment tone="graphite"/></div>
        <div className="stage-garment stage-garment-front"><Garment tone="silver"/></div>
        <div className="stage-index"><b>01</b><span/><small>ESSENTIAL<br/>OBJECTS</small></div>
        <div className="stage-caption stage-caption-bottom">DESIGNED IN CAIRO · EST. 2026</div>
      </div>
      <div className="visual-hero-side">XIRO — WEAR THE UNCOMMON</div>
    </section>

    <div className="visual-marquee" aria-hidden="true"><div>{Array.from({length:4},(_,i)=><span key={i}>FORM FOLLOWS FEELING <b>✳</b> XIRO STUDIO <b>✳</b> </span>)}</div></div>

    <section className="visual-collection" id="collection">
      <div className="visual-section-head"><div><p className="visual-kicker">02 / {ar ? 'المجموعة' : 'THE COLLECTION'}</p><h2>{t.selected}</h2><p>{t.selectedSub}</p></div><span className="visual-count">03 / 03</span></div>
      <div className="visual-products">{pieces.map((piece,i)=><article className="visual-product" key={piece.id}>
        <div className={'visual-product-art tone-' + piece.tone}><span className="product-number">XIRO / {piece.id}</span><Garment tone={piece.tone} small/><span className="product-open"><MoveUpRight size={18}/></span></div>
        <div className="visual-product-meta"><div><h3>{ar ? piece.ar : piece.name}</h3><p>{piece.type}</p></div><span>0{i+1}</span></div>
      </article>)}</div>
      <p className="visual-disclaimer">{ar ? 'معاينة بصرية فقط — المنتجات والشراء سيتم تفعيلهما في مرحلة لاحقة.' : 'Visual preview only — products and shopping features will be activated in a later phase.'}</p>
    </section>

    <section className="visual-story" id="story"><div className="story-mark">X.</div><div className="story-content"><p className="visual-kicker">03 / {ar ? 'الفلسفة' : 'THE PHILOSOPHY'}</p><h2>{t.storyTitle}</h2><p>{t.storyText}</p></div><div className="story-side">XIRO<br/>STUDIO<br/>001</div></section>
    <section className="visual-contact" id="contact"><div className="contact-glow"/><p className="visual-kicker">XIRO / NEXT CHAPTER</p><h2>{t.contactTitle}</h2><p>{t.contactText}</p><a href="#home" className="back-top">BACK TO TOP <ArrowUpRight size={15}/></a></section>
    <footer className="visual-footer"><a className="visual-logo" href="#home">XI<span>R</span>O<span className="logo-period">.</span></a><span>© 2026 XIRO STUDIO</span><span>CAIRO · EGYPT</span><a href="#contact" aria-label="Contact"><Instagram size={16}/></a></footer>
  </main>;
}
