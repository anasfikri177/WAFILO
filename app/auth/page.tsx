"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, WalletCards } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import "./auth.css";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [name, setName] = useState("");
  const [business, setBusiness] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function ensureOrganization(client: ReturnType<typeof createClient>) {
    const { data: memberships, error: membershipError } = await client
      .from("organization_members").select("organization_id").limit(1);
    if (membershipError) throw membershipError;
    if (!memberships?.length) {
      const { error: orgError } = await client.rpc("create_organization", {
        org_name: business.trim(),
        org_type: "other",
      });
      if (orgError) throw orgError;
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: { full_name: name.trim(), business_name: business.trim() },
          },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          await ensureOrganization(supabase);
          router.replace("/dashboard");
          router.refresh();
          return;
        }
        setMessage("تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيده، ثم سجّل الدخول لإكمال إعداد نشاطك.");
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        await ensureOrganization(supabase);
        router.replace("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell" dir="rtl">
      <section className="auth-brand-panel">
        <Link className="brand auth-brand" href="/"><span className="brand-mark"><WalletCards size={22}/></span><span>WAFILO</span></Link>
        <div className="auth-brand-copy"><span className="auth-kicker">ولاء يدوم، وعملاء يعودون</span><h1>كل زيارة<br/><em>تستاهل مكافأة.</em></h1><p>ابدأ برنامج ولاء رقمي بسيط واحترافي، وخلي علاقتك مع عملائك تكبر مع كل زيارة.</p></div>
        <span className="auth-footnote">WAFILO · منصة الولاء الرقمية للأعمال</span>
      </section>
      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <Link className="auth-back" href="/"><ArrowLeft size={16}/> العودة للرئيسية</Link>
          <div className="auth-heading"><span className="auth-kicker">مرحباً بك في WAFILO</span><h2>{mode === "signup" ? "أنشئ حساب نشاطك" : "سجّل الدخول"}</h2><p>{mode === "signup" ? "ابدأ ببناء علاقات أقوى مع زبائنك." : "أدخل بياناتك للعودة إلى مساحة عملك."}</p></div>
          <div className="auth-tabs"><button type="button" className={mode === "signup" ? "active" : ""} onClick={() => {setMode("signup");setError("");setMessage("");}}>حساب جديد</button><button type="button" className={mode === "login" ? "active" : ""} onClick={() => {setMode("login");setError("");setMessage("");}}>تسجيل الدخول</button></div>
          <form className="auth-form" onSubmit={submit}>
            {mode === "signup" && <><label>الاسم الكامل<input required autoComplete="name" value={name} onChange={e=>setName(e.target.value)} placeholder="مثلاً: أمين العلوي"/></label><label>اسم النشاط التجاري<input required minLength={2} value={business} onChange={e=>setBusiness(e.target.value)} placeholder="مثلاً: مقهى الأمل"/></label></>}
            <label>البريد الإلكتروني<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/></label>
            <label>كلمة المرور<span className="password-wrap"><input required minLength={8} type={showPassword ? "text" : "password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="8 أحرف على الأقل"/><button type="button" aria-label="إظهار كلمة المرور" onClick={()=>setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label>
            {error && <p className="auth-alert error" role="alert">{error}</p>}
            {message && <p className="auth-alert success" role="status">{message}</p>}
            <button className="auth-submit" type="submit" disabled={busy}>{busy ? "جارٍ المعالجة..." : mode === "signup" ? "إنشاء الحساب" : "الدخول إلى حسابي"} <ArrowLeft size={17}/></button>
          </form>
          <p className="auth-terms">بالمتابعة، أنت توافق على شروط الاستخدام وسياسة الخصوصية عند نشرهما.</p>
        </div>
      </section>
    </main>
  );
}
