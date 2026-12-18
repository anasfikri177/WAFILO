"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity, ArrowUpLeft, Gift, LayoutDashboard, LogOut, Menu, Plus,
  RefreshCw, Search, Store, Users, WalletCards, X, CheckCircle2, QrCode,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import "./dashboard.css";
import "./dashboard-live.css";

type Customer = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  created_at: string;
  loyalty_cards: { id: string; stamp_count: number; program_id: string; public_token: string }[];
};
type Program = {
  id: string;
  name: string;
  stamps_required: number;
  reward_description: string;
  status: string;
};
type ChartDay = { label: string; stamps: number; rewards: number };

const nav = [
  { label: "نظرة عامة", icon: LayoutDashboard },
  { label: "العملاء", icon: Users },
  { label: "برامج الولاء", icon: WalletCards },
];

export default function DashboardPage() {
  const router = useRouter();
  const [active, setActive] = useState("نظرة عامة");
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [orgId, setOrgId] = useState("");
  const [orgName, setOrgName] = useState("مساحة العمل");
  const [ownerName, setOwnerName] = useState("مدير النشاط");
  const [email, setEmail] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [program, setProgram] = useState<Program | null>(null);
  const [stats, setStats] = useState({ customers: 0, stamps: 0, rewards: 0, cards: 0 });
  const [chart, setChart] = useState<ChartDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [showProgramForm, setShowProgramForm] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [programName, setProgramName] = useState("");
  const [stampsRequired, setStampsRequired] = useState("10");
  const [rewardDescription, setRewardDescription] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const supabase = createClient();
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
          router.replace("/auth");
          return;
        }
        if (!cancelled) {
          setEmail(user.email ?? "");
          setOwnerName(String(user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "مدير النشاط"));
        }

        let { data: membership, error: membershipError } = await supabase
          .from("organization_members").select("organization_id, role").limit(1).maybeSingle();
        if (membershipError) throw membershipError;
        if (!membership) {
          const businessName = String(user.user_metadata?.business_name ?? "").trim();
          if (!businessName) throw new Error("حسابك لا يحتوي على نشاط تجاري بعد. سجّل الخروج ثم أكمل إنشاء الحساب من جديد أو تواصل مع الدعم.");
          const { error: createError } = await supabase.rpc("create_organization", {
            org_name: businessName, org_type: "other",
          });
          if (createError) throw createError;
          const result = await supabase.from("organization_members")
            .select("organization_id, role").limit(1).maybeSingle();
          membership = result.data;
          membershipError = result.error;
          if (membershipError) throw membershipError;
        }
        if (!membership) throw new Error("تعذر العثور على مساحة العمل الخاصة بحسابك.");
        const currentOrgId = membership.organization_id;
        if (!cancelled) setOrgId(currentOrgId);

        const [orgResult, customersResult, programResult, customerCount, cardCount, stampRows, redemptionRows] = await Promise.all([
          supabase.from("organizations").select("name").eq("id", currentOrgId).single(),
          supabase.from("customers").select("id,full_name,phone,email,created_at,loyalty_cards(id,stamp_count,program_id,public_token)").eq("organization_id", currentOrgId).order("created_at", { ascending: false }).limit(100),
          supabase.from("loyalty_programs").select("id,name,stamps_required,reward_description,status").eq("organization_id", currentOrgId).eq("status", "active").order("created_at", { ascending: false }).limit(1).maybeSingle(),
          supabase.from("customers").select("id", { count: "exact", head: true }).eq("organization_id", currentOrgId),
          supabase.from("loyalty_cards").select("id", { count: "exact", head: true }).eq("organization_id", currentOrgId),
          supabase.from("stamp_events").select("created_at").eq("organization_id", currentOrgId).gte("created_at", new Date(Date.now() - 7 * 86400000).toISOString()),
          supabase.from("reward_redemptions").select("redeemed_at").eq("organization_id", currentOrgId).gte("redeemed_at", new Date(Date.now() - 7 * 86400000).toISOString()),
        ]);
        const firstError = orgResult.error || customersResult.error || programResult.error || customerCount.error || cardCount.error || stampRows.error || redemptionRows.error;
        if (firstError) throw firstError;
        const days: ChartDay[] = Array.from({ length: 7 }, (_, index) => {
          const date = new Date();
          date.setHours(0, 0, 0, 0);
          date.setDate(date.getDate() - (6 - index));
          return { label: new Intl.DateTimeFormat("ar-MA", { weekday: "short" }).format(date), stamps: 0, rewards: 0 };
        });
        const dayKey = (value: string) => {
          const date = new Date(value);
          date.setHours(0, 0, 0, 0);
          return date.toDateString();
        };
        const dateKeys = Array.from({ length: 7 }, (_, index) => {
          const date = new Date();
          date.setHours(0, 0, 0, 0);
          date.setDate(date.getDate() - (6 - index));
          return date.toDateString();
        });
        for (const row of stampRows.data ?? []) {
          const index = dateKeys.indexOf(dayKey(row.created_at));
          if (index >= 0) days[index].stamps += 1;
        }
        for (const row of redemptionRows.data ?? []) {
          const index = dateKeys.indexOf(dayKey(row.redeemed_at));
          if (index >= 0) days[index].rewards += 1;
        }
        if (!cancelled) {
          setOrgName(orgResult.data.name);
          setCustomers((customersResult.data ?? []) as unknown as Customer[]);
          setProgram(programResult.data as Program | null);
          setStats({
            customers: customerCount.count ?? 0,
            cards: cardCount.count ?? 0,
            stamps: (stampRows.data ?? []).length,
            rewards: (redemptionRows.data ?? []).length,
          });
          setChart(days);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "تعذر تحميل بيانات مساحة العمل.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [reloadKey, router]);

  const filteredCustomers = customers.filter((customer) =>
    customer.full_name.toLowerCase().includes(query.toLowerCase()) ||
    (customer.phone ?? "").includes(query) ||
    (customer.email ?? "").toLowerCase().includes(query.toLowerCase())
  );

  async function addCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!orgId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const supabase = createClient();
      const { data: customer, error: insertError } = await supabase.from("customers").insert({
        organization_id: orgId,
        full_name: customerName.trim(),
        phone: customerPhone.trim() || null,
        email: customerEmail.trim().toLowerCase() || null,
      }).select("id").single();
      if (insertError) throw insertError;
      if (program && customer) {
        const { error: cardError } = await supabase.from("loyalty_cards").insert({
          organization_id: orgId, program_id: program.id, customer_id: customer.id,
        });
        if (cardError) throw new Error("تمت إضافة العميل، لكن تعذر إنشاء بطاقة الولاء له. أعد تحميل الصفحة أو أنشئ البطاقة لاحقاً.");
      }
      setCustomerName(""); setCustomerPhone(""); setCustomerEmail("");
      setShowCustomerForm(false);
      setNotice("تمت إضافة العميل بنجاح.");
      setReloadKey((value) => value + 1);
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      setError(raw.toLowerCase().includes("duplicate") ? "رقم الهاتف مسجل من قبل في هذا النشاط." : raw || "تعذرت إضافة العميل.");
    } finally { setBusy(false); }
  }

  async function addProgram(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!orgId) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const supabase = createClient();
      const { error: insertError } = await supabase.from("loyalty_programs").insert({
        organization_id: orgId,
        name: programName.trim(),
        stamps_required: Number(stampsRequired),
        reward_description: rewardDescription.trim(),
        description: "برنامج ولاء رقمي",
        status: "active",
      });
      if (insertError) throw insertError;
      setProgramName(""); setStampsRequired("10"); setRewardDescription("");
      setShowProgramForm(false);
      setNotice("تم إنشاء برنامج الولاء بنجاح.");
      setReloadKey((value) => value + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر إنشاء برنامج الولاء.");
    } finally { setBusy(false); }
  }

  async function recordStamp(cardId: string) {
    setBusy(true); setError(""); setNotice("");
    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("record_loyalty_stamp", {
        target_card: cardId, event_note: "زيارة جديدة",
      });
      if (rpcError) throw rpcError;
      setNotice("تم تسجيل زيارة جديدة وإضافة طابع إلى البطاقة.");
      setReloadKey((value) => value + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر تسجيل الزيارة.");
    } finally { setBusy(false); }
  }

  async function redeemReward(cardId: string) {
    setBusy(true); setError(""); setNotice("");
    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc("redeem_loyalty_reward", { target_card: cardId });
      if (rpcError) throw rpcError;
      setNotice(`تم استبدال المكافأة: ${data}`);
      setReloadKey((value) => value + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر استبدال المكافأة.");
    } finally { setBusy(false); }
  }

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/auth");
    router.refresh();
  }

  const maxBar = Math.max(1, ...chart.map((day) => day.stamps + day.rewards));
  return <main className="dash-shell" dir="rtl">
    <aside className={`dash-sidebar ${menuOpen ? "sidebar-open" : ""}`}>
      <Link className="brand dash-brand" href="/"><span className="brand-mark"><WalletCards size={21}/></span><span>WAFILO</span></Link>
      <div className="workspace"><span className="workspace-icon"><Store size={18}/></span><span><b>{orgName}</b><small>مساحة العمل النشطة</small></span></div>
      <small className="side-caption">القائمة الرئيسية</small>
      <nav className="dash-nav">{nav.map(item => <button key={item.label} className={active === item.label ? "selected" : ""} onClick={() => {setActive(item.label);setMenuOpen(false);}}><item.icon size={18}/>{item.label}{item.label === "العملاء" && <span className="nav-count">{stats.customers}</span>}</button>)}</nav>
      <div className="side-bottom"><button onClick={() => setNotice("للمساعدة، راسل فريق WAFILO.")}><Activity size={18}/> المساعدة والدعم</button><button onClick={signOut}><LogOut size={18}/> تسجيل الخروج</button><div className="side-profile"><span className="profile-avatar">{ownerName.slice(0,1)}</span><span><b>{ownerName}</b><small>{email}</small></span></div></div>
    </aside>
    {menuOpen && <button className="dash-overlay" aria-label="إغلاق القائمة" onClick={() => setMenuOpen(false)}/>}
    <section className="dash-main">
      <header className="dash-topbar"><button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="القائمة">{menuOpen ? <X/> : <Menu/>}</button><div className="breadcrumb">مساحة العمل <span>/</span> <b>{active}</b></div><div className="top-actions"><button className="icon-button" aria-label="تحديث البيانات" onClick={() => setReloadKey((value) => value + 1)}><RefreshCw size={17}/></button><span className="top-avatar">{ownerName.slice(0,1)}</span></div></header>
      <div className="dash-content">
        <div className="dash-welcome"><div><div className="eyebrow">لوحة التحكم المباشرة</div><h1>مرحباً، {ownerName} <span>👋</span></h1><p>هذه هي أرقام نشاطك المسجلة في WAFILO.</p></div><button className="button button-primary" onClick={() => {setActive("العملاء");setShowCustomerForm(true);}}><Plus size={17}/> إضافة عميل</button></div>
        {error && <div className="dash-live-error" role="alert">{error}<button onClick={() => setError("")} aria-label="إغلاق"><X size={16}/></button></div>}
        {notice && <div className="dash-notice"><CheckCircle2 size={17}/>{notice}<button onClick={() => setNotice("")} aria-label="إغلاق"><X size={16}/></button></div>}
        {loading ? <div className="dash-loading">جارٍ تحميل بيانات نشاطك...</div> : <>
          {active === "نظرة عامة" && <>
            <div className="stats-grid">
              <article className="stat-card"><div className="stat-top"><span>إجمالي العملاء</span><span className="stat-icon green"><Users size={19}/></span></div><strong>{stats.customers.toLocaleString("ar-MA")}</strong><div className="stat-foot">العملاء المسجلون في نشاطك</div></article>
              <article className="stat-card"><div className="stat-top"><span>بطاقات الولاء</span><span className="stat-icon purple"><WalletCards size={19}/></span></div><strong>{stats.cards.toLocaleString("ar-MA")}</strong><div className="stat-foot">البطاقات المنشأة للعملاء</div></article>
              <article className="stat-card"><div className="stat-top"><span>زيارات آخر 7 أيام</span><span className="stat-icon orange"><Activity size={19}/></span></div><strong>{stats.stamps.toLocaleString("ar-MA")}</strong><div className="stat-foot">الطوابع المسجلة خلال الأسبوع</div></article>
              <article className="stat-card"><div className="stat-top"><span>المكافآت المستبدلة</span><span className="stat-icon blue"><Gift size={19}/></span></div><strong>{stats.rewards.toLocaleString("ar-MA")}</strong><div className="stat-foot">عمليات الاستبدال خلال الأسبوع</div></article>
            </div>
            <div className="dash-columns">
              <section className="panel activity-panel"><div className="panel-heading"><div><h2>نشاط الولاء خلال الأسبوع</h2><p>بيانات فعلية من قاعدة البيانات</p></div></div><div className="chart-legend"><span><i className="legend-dot visits-dot"/> الزيارات</span><span><i className="legend-dot rewards-dot"/> المكافآت</span></div><div className="bar-chart">{chart.map(day=><div className="bar-group" key={day.label}><div className="bars"><span className="bar visits-bar" style={{height:`${Math.max(4, day.stamps / maxBar * 100)}%`}}/><span className="bar rewards-bar" style={{height:`${Math.max(4, day.rewards / maxBar * 100)}%`}}/></div><small>{day.label}</small></div>)}</div></section>
              <section className="panel program-panel"><div className="panel-heading"><div><h2>برنامج الولاء النشط</h2><p>إعدادات المكافأة الحالية</p></div><button className="more-button" onClick={() => {setActive("برامج الولاء");setShowProgramForm(true);}} aria-label="إضافة برنامج"><Plus/></button></div>{program ? <div className="program-live-card"><span className="program-live-tag">نشط</span><h3>{program.name}</h3><p>{program.reward_description}</p><div className="program-meta"><span>الطوابع المطلوبة</span><b>{program.stamps_required}</b></div></div> : <div className="dash-empty"><Gift size={25}/><b>لا يوجد برنامج ولاء نشط</b><span>أنشئ أول برنامج وابدأ في مكافأة زبائنك.</span><button className="button button-primary" onClick={() => {setActive("برامج الولاء");setShowProgramForm(true);}}>إنشاء برنامج</button></div>}</section>
            </div>
            <section className="panel customers-panel"><div className="panel-heading"><div><h2>أحدث العملاء</h2><p>آخر العملاء الذين تمت إضافتهم</p></div><button className="view-all" onClick={() => setActive("العملاء")}>عرض الكل <ArrowUpLeft size={15}/></button></div><CustomerTable customers={customers.slice(0,5)} program={program} busy={busy} onStamp={recordStamp} onRedeem={redeemReward}/></section>
          </>}
          {active === "العملاء" && <section className="panel customers-panel"><div className="panel-heading"><div><h2>إدارة العملاء</h2><p>قاعدة بيانات العملاء وبطاقات الولاء الخاصة بهم</p></div><div className="customer-tools"><label className="customer-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث عن عميل..."/></label><button className="button button-primary" onClick={() => setShowCustomerForm(!showCustomerForm)}><Plus size={16}/> عميل جديد</button></div></div>
            {showCustomerForm && <form className="live-form" onSubmit={addCustomer}><label>اسم العميل<input required minLength={2} value={customerName} onChange={e=>setCustomerName(e.target.value)} placeholder="الاسم الكامل"/></label><label>رقم الهاتف<input value={customerPhone} onChange={e=>setCustomerPhone(e.target.value)} placeholder="06XXXXXXXX"/></label><label>البريد الإلكتروني<input type="email" value={customerEmail} onChange={e=>setCustomerEmail(e.target.value)} placeholder="اختياري"/></label><button className="button button-primary" disabled={busy} type="submit">{busy ? "جارٍ الحفظ..." : "حفظ العميل"}</button></form>}
            <CustomerTable customers={filteredCustomers} program={program} busy={busy} onStamp={recordStamp} onRedeem={redeemReward}/></section>}
          {active === "برامج الولاء" && <section className="panel customers-panel"><div className="panel-heading"><div><h2>برامج الولاء</h2><p>أنشئ مكافأة واضحة تشجع العملاء على العودة</p></div><button className="button button-primary" onClick={() => setShowProgramForm(!showProgramForm)}><Plus size={16}/> برنامج جديد</button></div>
            {showProgramForm && <form className="live-form" onSubmit={addProgram}><label>اسم البرنامج<input required minLength={2} value={programName} onChange={e=>setProgramName(e.target.value)} placeholder="مثلاً: القهوة العاشرة علينا"/></label><label>عدد الطوابع<input required type="number" min="2" max="100" value={stampsRequired} onChange={e=>setStampsRequired(e.target.value)}/></label><label>المكافأة<input required value={rewardDescription} onChange={e=>setRewardDescription(e.target.value)} placeholder="مثلاً: مشروب مجاني"/></label><button className="button button-primary" type="submit" disabled={busy}>{busy ? "جارٍ الإنشاء..." : "إنشاء البرنامج"}</button></form>}
            {program ? <div className="program-live-card"><span className="program-live-tag">نشط</span><h3>{program.name}</h3><p>{program.reward_description}</p><div className="program-meta"><span>عدد الطوابع</span><b>{program.stamps_required}</b></div></div> : <div className="dash-empty"><Gift size={25}/><b>لا يوجد برنامج بعد</b><span>ابدأ بإنشاء برنامج الولاء الأول لنشاطك.</span></div>}</section>}
          <footer className="dash-footer"><span>© {new Date().getFullYear()} WAFILO</span><span>كل الأرقام المعروضة مرتبطة بقاعدة بيانات نشاطك.</span></footer>
        </>}
      </div>
    </section>
  </main>;
}

function CustomerTable({ customers, program, busy, onStamp, onRedeem }: {
  customers: Customer[];
  program: Program | null;
  busy: boolean;
  onStamp: (id: string) => void;
  onRedeem: (id: string) => void;
}) {
  if (!customers.length) return <div className="dash-empty"><Users size={25}/><b>لا يوجد عملاء بعد</b><span>أضف أول عميل لتبدأ في تسجيل الزيارات.</span></div>;
  return <div className="table-wrap"><table><thead><tr><th>العميل</th><th>الهاتف</th><th>الطوابع</th><th>الإجراء</th></tr></thead><tbody>{customers.map(customer => {
    const card = customer.loyalty_cards?.[0];
    return <tr key={customer.id}><td><div className="customer-name"><span className="customer-avatar mint">{customer.full_name.slice(0,1)}</span><span><b>{customer.full_name}</b><small>{customer.email || "عميل WAFILO"}</small></span></div></td><td>{customer.phone || "—"}</td><td>{card ? `${card.stamp_count} / ${program?.stamps_required ?? "—"}` : "بدون بطاقة"}</td><td><div className="customer-row-actions">{card && <><a href={`/card/${card.public_token}`} target="_blank" rel="noreferrer" aria-label="فتح بطاقة QR" title="بطاقة الزبون"><QrCode size={17}/></a><button disabled={busy} onClick={() => onStamp(card.id)}>+ طابع</button><button disabled={busy || !program || card.stamp_count < program.stamps_required} onClick={() => onRedeem(card.id)}>استبدال</button></>}</div></td></tr>;
  })}</tbody></table></div>;
}
