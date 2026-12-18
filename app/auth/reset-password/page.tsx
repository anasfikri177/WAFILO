"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, KeyRound, WalletCards } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import "../auth.css";

export default function ResetPasswordPage() {
  const router = useRouter();
  const started = useRef(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let active = true;
    async function prepare() {
      try {
        const supabase = createClient();
        const code = new URLSearchParams(window.location.search).get("code");
        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        }
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) throw new Error("رابط تغيير كلمة المرور غير صالح أو انتهت صلاحيته. اطلب رابطاً جديداً.");
        if (active) setReady(true);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "تعذر التحقق من رابط الاسترجاع.");
      }
    }
    void prepare();
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (password.length < 8) {
      setError("كلمة المرور خاصها تكون من 8 أحرف على الأقل.");
      return;
    }
    if (password !== confirmPassword) {
      setError("كلمتا المرور غير متطابقتين.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      await supabase.auth.signOut();
      setMessage("تم تغيير كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.");
      window.setTimeout(() => router.replace("/auth"), 1400);
    } catch (err) {
      setError(err instanceof Error && err.message.toLowerCase().includes("rate limit")
        ? "وصلنا للحد المؤقت للطلبات. انتظر قليلاً ثم حاول من جديد."
        : "تعذر تغيير كلمة المرور. اطلب رابط استرجاع جديداً إذا انتهت صلاحية الرابط.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell" dir="rtl">
      <section className="auth-brand-panel">
        <Link className="brand auth-brand" href="/"><span className="brand-mark"><WalletCards size={22}/></span><span>WAFILO</span></Link>
        <div className="auth-brand-copy"><span className="auth-kicker">حسابك في أمان</span><h1>كلمة مرور<br/><em>جديدة وآمنة.</em></h1><p>اختَر كلمة مرور قوية وخاصة بحساب WAFILO.</p></div>
        <span className="auth-footnote">WAFILO · منصة الولاء الرقمية للأعمال</span>
      </section>
      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <Link className="auth-back" href="/auth"><ArrowLeft size={16}/> العودة لتسجيل الدخول</Link>
          <div className="auth-heading"><span className="auth-kicker">استرجاع الحساب</span><h2>تغيير كلمة المرور</h2><p>أدخل كلمة المرور الجديدة مرتين لتأكيدها.</p></div>
          {!ready && !error && <p className="auth-alert success" role="status">جارٍ التحقق من رابط الاسترجاع...</p>}
          {ready && <form className="auth-form" onSubmit={submit}>
            <label>كلمة المرور الجديدة<span className="password-wrap"><input required minLength={8} type={showPassword ? "text" : "password"} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="8 أحرف على الأقل"/><button type="button" aria-label="إظهار كلمة المرور" onClick={()=>setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label>
            <label>تأكيد كلمة المرور<input required minLength={8} type="password" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="أعد كتابة كلمة المرور"/></label>
            {error && <p className="auth-alert error" role="alert">{error}</p>}
            {message && <p className="auth-alert success" role="status">{message}</p>}
            <button className="auth-submit" type="submit" disabled={busy}><KeyRound size={16}/>{busy ? "جارٍ الحفظ..." : "حفظ كلمة المرور الجديدة"}</button>
          </form>}
          {error && !ready && <div className="auth-recovery-help"><p className="auth-alert error" role="alert">{error}</p><Link className="auth-secondary-action" href="/auth">العودة وطلب رابط جديد</Link></div>}
        </div>
      </section>
    </main>
  );
}
