import {
  ArrowLeft, ArrowUpLeft, BadgeCheck, BarChart3, Gift, HeartHandshake,
  QrCode, ShieldCheck, Sparkles, Store, Users, WalletCards, Zap
} from "lucide-react";

const features = [
  { icon: QrCode, title: "بطاقة ولاء عبر QR", text: "عميلك يمسح الرمز ويحصل على بطاقة رقمية في ثوانٍ، بلا تطبيق إضافي." },
  { icon: Gift, title: "مكافآت قابلة للتخصيص", text: "حدّد عدد الزيارات والمكافأة التي تناسب نشاطك التجاري." },
  { icon: Users, title: "اعرف عملاءك أكثر", text: "تابع الزيارات والعودة والإحالات من لوحة واحدة واضحة." },
  { icon: BarChart3, title: "قرارات مبنية على الأرقام", text: "افهم أداء برنامج الولاء واكتشف العملاء الأكثر تفاعلاً." },
  { icon: HeartHandshake, title: "استرجاع العملاء", text: "خطّط لحملات تشجّع العملاء المنقطعين على العودة." },
  { icon: ShieldCheck, title: "إدارة آمنة ومنظمة", text: "مساحة مستقلة لكل نشاط مع قابلية التوسع وإدارة الصلاحيات." },
];

const steps = [
  { number: "01", title: "أنشئ برنامجك", text: "اختر نوع النشاط وحدّد مكافأتك وقواعد جمع الطوابع." },
  { number: "02", title: "اعرض رمز QR", text: "ضع الرمز في محلك ليصل العميل إلى بطاقة الولاء بسهولة." },
  { number: "03", title: "كافئ واحتفظ بعملائك", text: "أضف الزيارات وتابع التقدم نحو المكافأة من لوحة التحكم." },
];

export default function Home() {
  return (
    <main>
      <div className="announcement"><Sparkles size={14} /> <span>طريقة أذكى لبناء ولاء العملاء في المغرب</span> <span className="announcement-link">اكتشف WAFILO <ArrowLeft size={13} /></span></div>
      <header className="site-header container">
        <a className="brand" href="#" aria-label="WAFILO"><span className="brand-mark"><WalletCards size={22} /></span><span>WAFILO</span></a>
        <nav className="nav-links"><a href="#features">المميزات</a><a href="#how">كيف يعمل؟</a><a href="#businesses">الأنشطة</a></nav>
        <div className="header-actions"><a className="login-link" href="#contact">تواصل معنا</a><a className="button button-dark button-small" href="#contact">ابدأ الآن <ArrowUpLeft size={15} /></a></div>
      </header>

      <section className="hero container">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> منصة الولاء الرقمية للأعمال الطموحة</div>
          <h1>خلّي عملاءك<br /><span>يرجعوا ليك</span> ديما.</h1>
          <p className="hero-description">حوّل كل زيارة إلى علاقة دائمة. أنشئ بطاقة ولاء رقمية، كافئ عملاءك، واكتشف فرصاً جديدة لنمو نشاطك — بكل بساطة.</p>
          <div className="hero-actions"><a className="button button-primary" href="#contact">ابدأ برنامج الولاء <ArrowLeft size={17} /></a><a className="text-link" href="#how">اكتشف كيف يعمل <span>←</span></a></div>
          <div className="hero-proof"><div className="avatar-stack"><span>م</span><span>س</span><span>ي</span><span>+</span></div><div><strong>علاقة أقوى مع كل زيارة</strong><small>تجربة سهلة للتاجر والعميل</small></div></div>
        </div>

        <div className="hero-visual" aria-label="معاينة توضيحية لبطاقة ولاء WAFILO">
          <div className="visual-glow" />
          <div className="floating-chip chip-top"><span className="chip-icon"><Gift size={17} /></span><span><b>مكافأة جديدة!</b><small>باقي ليك غير طابع واحد</small></span></div>
          <div className="loyalty-card">
            <div className="loyalty-card-top"><span className="mini-brand"><WalletCards size={17} /> WAFILO</span><span className="card-tag">بطاقة الولاء</span></div>
            <div className="shop-label">مقهى المثال</div><h3>قهوتك العاشرة<br />علينا ☕</h3>
            <div className="stamp-grid">{Array.from({ length: 10 }, (_, i) => <span className={i < 7 ? "stamp filled" : "stamp"} key={i}>{i < 7 ? <BadgeCheck size={18} /> : <span>{i + 1}</span>}</span>)}</div>
            <div className="card-progress"><span>7 من 10 زيارات</span><b>70%</b></div><div className="progress-track"><span /></div>
            <div className="card-footer"><span>استمر، المكافأة قريبة!</span><QrCode size={30} /></div>
          </div>
          <div className="floating-chip chip-bottom"><span className="success-icon"><Zap size={16} /></span><span><b>عميل وفيّ</b><small>7 زيارات مسجّلة</small></span><span className="trend">+7</span></div>
          <div className="visual-caption"><span /> نموذج توضيحي للبطاقة الرقمية</div>
        </div>
      </section>

      <section className="trust-strip"><div className="container trust-inner"><span>مصممة لتناسب أنشطة مختلفة</span><div><Store size={17} /> الحلاقة والتجميل</div><div><Gift size={17} /> المقاهي والمطاعم</div><div><WalletCards size={17} /> المتاجر والخدمات</div><div><Sparkles size={17} /> والمزيد...</div></div></section>

      <section className="section container" id="features">
        <div className="section-heading"><div className="eyebrow">كل ما تحتاجه في مكان واحد</div><h2>ولاء أسهل. نمو أذكى.</h2><p>أدوات عملية تساعدك على تحويل الزبون العابر إلى عميل دائم.</p></div>
        <div className="feature-grid">{features.map(({ icon: Icon, title, text }) => <article className="feature-card" key={title}><div className="feature-icon"><Icon size={21} /></div><h3>{title}</h3><p>{text}</p></article>)}</div>
      </section>

      <section className="how-section" id="how"><div className="container how-layout"><div className="how-intro"><div className="eyebrow">بداية بسيطة، أثر كبير</div><h2>ثلاث خطوات.<br /><span>وعلاقة تدوم.</span></h2><p>ما تحتاجش تجهيزات معقدة ولا تطبيق خاص بالزبون. WAFILO يخلي البداية سهلة.</p><a className="button button-dark" href="#contact">اكتشف WAFILO <ArrowLeft size={16} /></a></div><div className="steps-list">{steps.map(step => <article className="step" key={step.number}><span className="step-number">{step.number}</span><div><h3>{step.title}</h3><p>{step.text}</p></div><ArrowUpLeft className="step-arrow" size={19} /></article>)}</div></div></section>

      <section className="business-section container" id="businesses"><div className="business-panel"><div><div className="eyebrow eyebrow-light">لكل نشاط قصته</div><h2>نشاطك مختلف.<br />وبرنامج الولاء خاصّك.</h2><p>سواء كنت كتسير صالوناً أو مقهى أو متجراً، صمّم تجربة تناسب زبناءك وطريقة خدمتك.</p><a className="button button-white" href="#contact">خلينا نبدأو <ArrowLeft size={16} /></a></div><div className="business-orbit"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit-center"><WalletCards size={35} /></div><span className="orbit-icon orbit-a"><Store size={20} /></span><span className="orbit-icon orbit-b"><Gift size={20} /></span><span className="orbit-icon orbit-c"><Users size={20} /></span><span className="orbit-icon orbit-d"><Sparkles size={20} /></span></div></div></section>

      <section className="cta-section container" id="contact"><div className="cta-card"><div className="cta-spark"><Sparkles size={22} /></div><h2>مستعد تقوّي العلاقة مع زبناءك؟</h2><p>WAFILO كيبدا معاك خطوة بخطوة. تواصل معنا باش تكون من أوائل التجار.</p><a className="button button-primary" href="mailto:hello@wafilo.com?subject=WAFILO%20Early%20Access">طلب الانضمام المبكر <ArrowLeft size={17} /></a><small>الانضمام المبكر — التفاصيل والأسعار قيد الإعداد</small></div></section>

      <footer className="site-footer"><div className="container footer-inner"><a className="brand footer-brand" href="#"><span className="brand-mark"><WalletCards size={20} /></span><span>WAFILO</span></a><span>ولاء يدوم، وعملاء يعودون.</span><span>© {new Date().getFullYear()} WAFILO. جميع الحقوق محفوظة.</span></div></footer>
    </main>
  );
}
