import "./dashboard.css";
"use client";

import { useMemo, useState } from "react";
import { Activity, ArrowDownRight, ArrowUpLeft, Bell, CalendarDays, ChevronDown, CircleHelp, Gift, LayoutDashboard, LogOut, Menu, MoreHorizontal, Plus, QrCode, Search, Settings, ShieldCheck, Sparkles, Store, Users, WalletCards, X } from "lucide-react";

const initialCustomers = [
  { name: "سارة العلوي", phone: "06 •• •• 42 18", visits: 9, points: 90, status: "عميل وفيّ", color: "mint" },
  { name: "ياسين المرابط", phone: "06 •• •• 81 32", visits: 7, points: 70, status: "نشط", color: "blue" },
  { name: "مريم الإدريسي", phone: "06 •• •• 19 64", visits: 5, points: 50, status: "نشط", color: "peach" },
  { name: "حمزة بناني", phone: "06 •• •• 73 09", visits: 3, points: 30, status: "جديد", color: "lavender" },
];
const nav = [{ label: "نظرة عامة", icon: LayoutDashboard }, { label: "العملاء", icon: Users }, { label: "برامج الولاء", icon: WalletCards }, { label: "المكافآت", icon: Gift }, { label: "رموز QR", icon: QrCode }, { label: "الإحصائيات", icon: Activity }];
export default function DashboardPage() {
  const [active, setActive] = useState("نظرة عامة");
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const customers = useMemo(() => initialCustomers.filter(c => c.name.includes(query) || c.phone.includes(query)), [query]);
  return <main className="dash-shell" dir="rtl">
    <aside className={`dash-sidebar ${menuOpen ? "sidebar-open" : ""}`}>
      <a className="brand dash-brand" href="/"><span className="brand-mark"><WalletCards size={21}/></span><span>WAFILO</span></a>
      <div className="workspace"><span className="workspace-icon"><Store size={18}/></span><span><b>متجري التجريبي</b><small>الباقة المجانية التجريبية</small></span><ChevronDown size={15}/></div>
      <small className="side-caption">القائمة الرئيسية</small>
      <nav className="dash-nav">{nav.map(item => <button key={item.label} className={active === item.label ? "selected" : ""} onClick={() => {setActive(item.label);setNotice(item.label === "نظرة عامة" ? "" : "هذه الصفحة ضمن واجهات الإصدار القادم.");}}><item.icon size={18}/>{item.label}{item.label === "العملاء" && <span className="nav-count">24</span>}</button>)}</nav>
      <div className="side-bottom"><button onClick={() => setNotice("مركز المساعدة قيد الإعداد.")}><CircleHelp size={18}/> المساعدة والدعم</button><button onClick={() => setNotice("إعدادات الحساب قيد الإعداد.")}><Settings size={18}/> الإعدادات</button><div className="side-profile"><span className="profile-avatar">م</span><span><b>مدير المتجر</b><small>owner@example.com</small></span><MoreHorizontal size={18}/></div></div>
    </aside>
    {menuOpen && <button className="dash-overlay" aria-label="إغلاق القائمة" onClick={() => setMenuOpen(false)}/>}
    <section className="dash-main">
      <header className="dash-topbar"><button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="القائمة">{menuOpen ? <X/> : <Menu/>}</button><div className="breadcrumb">مساحة العمل <span>/</span> <b>{active}</b></div><div className="top-actions"><button className="icon-button" aria-label="بحث"><Search size={18}/></button><button className="icon-button notification-button" aria-label="الإشعارات" onClick={() => setNotice("لا توجد إشعارات جديدة.")}><Bell size={18}/><i/></button><span className="top-avatar">م</span></div></header>
      <div className="dash-content">
        <div className="dash-welcome"><div><div className="eyebrow">الخميس، أهلاً بك من جديد</div><h1>صباح الخير، مدير المتجر <span>👋</span></h1><p>إليك ملخص أداء برنامج الولاء الخاص بك اليوم.</p></div><button className="button button-primary" onClick={() => setNotice("إنشاء برنامج الولاء سيتاح بعد ربط قاعدة البيانات.")}><Plus size={17}/> برنامج جديد</button></div>
        {notice && <div className="dash-notice"><Sparkles size={17}/>{notice}<button onClick={() => setNotice("")} aria-label="إغلاق"><X size={16}/></button></div>}
        <div className="demo-banner"><ShieldCheck size={18}/><span><b>وضع العرض التجريبي</b> — هذه بيانات توضيحية وليست بيانات عملاء حقيقية. اربط Supabase لتفعيل الحسابات والبيانات الفعلية.</span></div>
        <div className="stats-grid">
          <article className="stat-card"><div className="stat-top"><span>إجمالي العملاء</span><span className="stat-icon green"><Users size={19}/></span></div><strong>248</strong><div className="stat-foot"><span className="positive"><ArrowUpLeft size={14}/> 12.8%</span><span>مقارنة بالشهر الماضي</span></div></article>
          <article className="stat-card"><div className="stat-top"><span>الزيارات هذا الشهر</span><span className="stat-icon purple"><WalletCards size={19}/></span></div><strong>1,284</strong><div className="stat-foot"><span className="positive"><ArrowUpLeft size={14}/> 8.2%</span><span>مقارنة بالشهر الماضي</span></div></article>
          <article className="stat-card"><div className="stat-top"><span>المكافآت المستبدلة</span><span className="stat-icon orange"><Gift size={19}/></span></div><strong>86</strong><div className="stat-foot"><span className="positive"><ArrowUpLeft size={14}/> 5.4%</span><span>مقارنة بالشهر الماضي</span></div></article>
          <article className="stat-card"><div className="stat-top"><span>معدل عودة العملاء</span><span className="stat-icon blue"><Activity size={19}/></span></div><strong>64.5%</strong><div className="stat-foot"><span className="positive"><ArrowUpLeft size={14}/> 3.1%</span><span>مقارنة بالشهر الماضي</span></div></article>
        </div>
        <div className="dash-columns"><section className="panel activity-panel"><div className="panel-heading"><div><h2>نشاط برنامج الولاء</h2><p>نظرة على تفاعل العملاء خلال الأسبوع</p></div><button className="period-select" onClick={() => setNotice("عرض آخر 7 أيام (بيانات تجريبية).")}>آخر 7 أيام <ChevronDown size={14}/></button></div><div className="chart-legend"><span><i className="legend-dot visits-dot"/> الزيارات</span><span><i className="legend-dot rewards-dot"/> المكافآت</span></div><div className="bar-chart">{[{d:"السبت",v:48,r:22},{d:"الأحد",v:68,r:32},{d:"الإثنين",v:54,r:25},{d:"الثلاثاء",v:82,r:40},{d:"الأربعاء",v:62,r:29},{d:"الخميس",v:92,r:46},{d:"الجمعة",v:72,r:35}].map(x=><div className="bar-group" key={x.d}><div className="bars"><span className="bar visits-bar" style={{height:x.v+"%"}}/><span className="bar rewards-bar" style={{height:x.r+"%"}}/></div><small>{x.d}</small></div>)}</div></section>
          <section className="panel program-panel"><div className="panel-heading"><div><h2>برنامجك النشط</h2><p>تفاصيل بطاقة الولاء الحالية</p></div><button className="more-button" aria-label="المزيد" onClick={() => setNotice("إدارة البرنامج قيد الإعداد.")}><MoreHorizontal/></button></div><div className="mini-loyalty"><div className="mini-card-head"><span><WalletCards size={15}/> WAFILO</span><span>بطاقة رقمية</span></div><small>مقهى المثال</small><h3>قهوتك العاشرة علينا</h3><div className="mini-stamps">{Array.from({length:10},(_,i)=><span className={i<7?"done":""} key={i}>{i<7?"✓":i+1}</span>)}</div><div className="mini-progress"><span>7 / 10 طوابع</span><b>70%</b></div><div className="mini-track"><i/></div></div><div className="program-meta"><span>العملاء المشاركون</span><b>184 عميل</b></div><div className="program-meta"><span>المكافأة</span><b>مشروب مجاني</b></div></section></div>
        <section className="panel customers-panel"><div className="panel-heading"><div><h2>أحدث العملاء</h2><p>تابع نشاط عملائك وولاءهم</p></div><div className="customer-tools"><label className="customer-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث عن عميل..."/></label><button className="view-all" onClick={() => setActive("العملاء")}>عرض الكل <ArrowLeftSmall/></button></div></div><div className="table-wrap"><table><thead><tr><th>العميل</th><th>عدد الزيارات</th><th>النقاط</th><th>الحالة</th><th/></tr></thead><tbody>{customers.map(c=><tr key={c.name}><td><div className="customer-name"><span className={`customer-avatar ${c.color}`}>{c.name[0]}</span><span><b>{c.name}</b><small>{c.phone}</small></span></div></td><td>{c.visits} زيارات</td><td><b>{c.points}</b></td><td><span className="customer-status">{c.status}</span></td><td><MoreHorizontal size={18}/></td></tr>)}</tbody></table>{customers.length===0&&<p className="empty-search">لا توجد نتائج مطابقة.</p>}</div></section>
        <footer className="dash-footer"><span>© 2026 WAFILO</span><span>منصة الولاء التي تقرّبك من عملائك.</span></footer>
      </div>
    </section>
  </main>;
}
function ArrowLeftSmall(){return <ArrowUpLeft size={15}/>;}
