"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, WalletCards, MailCheck, KeyRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import "./auth.css";

type AuthMode = "login" | "signup";

function friendlyAuthError(message: string) {
  const value = message.toLowerCase();
  if (value.includes("rate limit") || value.includes("too many requests")) {
    return "وصلنا للحد المؤقت لإرسال الرسائل. ما تعاودش المحاولة دابا؛ انتظر شوية، أو تواصل معنا لإعداد بريد إرسال مخصص.";
  }
  if (value.includes("email not confirmed")) {
    return "البريد الإلكتروني مازال ما تأكدش. افتح رسالة التأكيد أو أعد إرسالها من الزر أسفله.";
  }
  if (value.includes("invalid login credentials")) {
    return "البريد الإلكتروني أو كلمة المرور غير صحيحة. تأكد من البيانات أو استعمل استرجاع كلمة المرور.";
  }
  if (value.includes("password")) {
    return "كلمة المرور غير مقبولة. استعمل 8 أحرف على الأقل.";
  }
  return "تعذرت العملية حالياً. تحقق من الاتصال وحاول مرة أخرى بعد قليل.";
}

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signup");
  const [name, setName] = useState("");
  const [business, setBusiness] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showResend, setShowResend] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function ensureOrganization(client: ReturnType<typeof createClient>, businessName?: string) {
    const { data: memberships, error: membershipError } = await client
      .from("organization_members").select("organization_id").limit(1);
    if (membershipError) throw membershipError;
    if (memberships?.length) return;

    const { data: { user }, error: userError } = await client.auth.getUser();
    if (userError) throw userError;
    const savedBusiness = String(user?.user_metadata?.business_name ?? "").trim();
    const orgName = (businessName ?? "").trim() || savedBusiness;
    if (!orgName) {
      throw new Error("حسابك مازال ما مرتبطش بنشاط تجاري. تواصل مع الدعم لإكمال الإعداد.");
    }
    const { error: orgError } = await client.rpc("create_organization", {
      org_name: orgName,
      org_type: "other",
    });
    if (orgError) throw orgError;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    setShowResend(false);
    try {
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: { full_name: name.trim(), business_name: business.trim() },
          },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          await ensureOrganization(supabase, business);
          router.replace("/dashboard");
          router.refresh();
          return;
        }
        setMessage("تم تسجيل طلب إنشاء الحساب. افتح رسالة التأكيد التي وصلتك إلى بريدك الإلكتروني، ثم ارجع لتسجيل الدخول.");
        setShowResend(true);
        setCooldown(60);
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (signInError) throw signInError;
        await ensureOrganization(supabase);
        router.replace("/dashboard");
        router.refresh();
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      setError(friendlyAuthError(raw));
      if (raw.toLowerCase().includes("email not confirmed") || raw.toLowerCase().includes("rate limit") || raw.toLowerCase().includes("too many requests")) {\n        setShowResend(true);\n        setCooldown(60);\n      }
    } finally {
      setBusy(false);
    }
  }

  async function resendConfirmation() {
    if (!email.trim() || cooldown > 0 || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const supabase = createClient();
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: email.trim().toLowerCase(),
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (resendError) throw resendError;
      setMessage("طلبنا إعادة إرسال رسالة التأكيد. تفقد صندوق الوارد ومجلد الرسائل غير المرغوب فيها.");
      setCooldown(60);
    } catch (err) {
      setError(friendlyAuthError(err instanceof Error ? err.message : ""));
      setCooldown(60);
    } finally {
      setBusy(false);
    }
  }

  async function requestPasswordReset() {
    if (!email.trim() || busy) {
      setError("أدخل بريدك الإلكتروني أولاً لاسترجاع كلمة المرور.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: `${window.location.origin}/auth/reset-password` },
      );
      if (resetError) throw resetError;
      setMessage("إذا كان البريد مسجلاً، فستصلك رسالة فيها رابط آمن لتغيير كلمة المرور. تحقق كذلك من مجلد الرسائل غير المرغوب فيها.");
      setCooldown(60);
    } catch (err) {
      setError(friendlyAuthError(err instanceof Error ? err.message : ""));
      setCooldown(60);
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
          <div className="auth-tabs"><button type="button" className={mode === "signup" ? "active" : ""} onClick={() => {setMode("signup");setError("");setMessage("");setShowResend(false);}}>حساب جديد</button><button type="button" className={mode === "login" ? "active" : ""} onClick={() => {setMode("login");setError("");setMessage("");setShowResend(false);}}>تسجيل الدخول</button></div>
          <form className="auth-form" onSubmit={submit}>
            {mode === "signup" && <><label>الاسم الكامل<input required autoComplete="name" value={name} onChange={e=>setName(e.target.value)} placeholder="مثلاً: أمين العلوي"/></label><label>اسم النشاط التجاري<input required minLength={2} value={business} onChange={e=>setBusiness(e.target.value)} placeholder="مثلاً: مقهى الأمل"/></label></>}
            <label>البريد الإلكتروني<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/></label>
            <label>كلمة المرور<span className="password-wrap"><input required minLength={8} type={showPassword ? "text" : "password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="8 أحرف على الأقل"/><button type="button" aria-label="إظهار كلمة المرور" onClick={()=>setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label>
            {mode === "login" && <button type="button" className="auth-text-action" onClick={requestPasswordReset} disabled={busy || cooldown > 0}><KeyRound size={15}/> {cooldown > 0 ? `انتظر ${cooldown} ثانية قبل طلب رسالة أخرى` : "نسيت كلمة المرور؟ أرسل رابط الاسترجاع"}</button>}
            {error && <p className="auth-alert error" role="alert">{error}</p>}
            {message && <p className="auth-alert success" role="status">{message}</p>}
            {showResend && <button type="button" className="auth-secondary-action" onClick={resendConfirmation} disabled={busy || cooldown > 0}><MailCheck size={16}/>{cooldown > 0 ? `إعادة الإرسال بعد ${cooldown} ثانية` : "إعادة إرسال رسالة التأكيد"}</button>}
            <button className="auth-submit" type="submit" disabled={busy}>{busy ? "جارٍ المعالجة..." : mode === "signup" ? "إنشاء الحساب" : "الدخول إلى حسابي"} <ArrowLeft size={17}/></button>
          </form>
          <p className="auth-terms">بالمتابعة، أنت توافق على شروط الاستخدام وسياسة الخصوصية عند نشرهما.</p>
        </div>
      </section>
    </main>
  );
}
