"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Gift, LoaderCircle, QrCode, Share2, WalletCards } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type PublicCard = {
  business_name: string;
  program_name: string;
  reward_description: string;
  stamps_required: number;
  stamp_count: number;
};

export default function PublicLoyaltyCard({ params }: { params: Promise<{ token: string }> }) {
  const [token, setToken] = useState("");
  const [card, setCard] = useState<PublicCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void params.then(({ token: value }) => {
      if (!cancelled) setToken(value);
      return createClient().rpc("get_public_loyalty_card", { card_token: value });
    }).then((result) => {
      if (cancelled || !result) return;
      if (result.error) throw result.error;
      const row = Array.isArray(result.data) ? result.data[0] : null;
      if (!row) setError("هذه البطاقة غير متاحة أو أن برنامج الولاء متوقف حالياً.");
      else setCard(row as PublicCard);
    }).catch(() => {
      if (!cancelled) setError("تعذر تحميل البطاقة. تحقق من الرابط وحاول مرة أخرى.");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [params]);

  const shareUrl = useMemo(() => typeof window === "undefined" || !token ? "" : `${window.location.origin}/card/${token}`, [token]);
  const qrUrl = useMemo(() => shareUrl ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=12&data=${encodeURIComponent(shareUrl)}` : "", [shareUrl]);
  const progress = card ? Math.min(100, Math.round((card.stamp_count / card.stamps_required) * 100)) : 0;

  async function copyLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      setError("تعذر نسخ الرابط تلقائياً. انسخه من شريط العنوان.");
    }
  }

  async function shareCard() {
    if (!shareUrl) return;
    if (navigator.share) {
      try { await navigator.share({ title: "بطاقة ولائي", text: "تابع تقدمك نحو مكافأتك", url: shareUrl }); }
      catch { /* User cancelled sharing. */ }
    } else {
      await copyLink();
    }
  }

  return (
    <main className="public-card-page" dir="rtl">
      <header className="public-card-header">
        <Link className="public-card-brand" href="/"><span><WalletCards size={21}/></span> WAFILO</Link>
        <Link href="/" className="public-card-back"><ArrowRight size={16}/> الرئيسية</Link>
      </header>
      <section className="public-card-content">
        {loading ? <div className="public-card-state"><LoaderCircle className="spin" size={30}/> جارٍ تحميل بطاقة الولاء...</div> :
          error ? <div className="public-card-state public-card-error"><Gift size={32}/><h1>البطاقة غير متاحة</h1><p>{error}</p></div> :
          card && <article className="public-loyalty-card">
            <div className="public-card-kicker"><CheckCircle2 size={16}/> بطاقة ولاء رقمية</div>
            <div className="public-card-business">{card.business_name}</div>
            <h1>{card.program_name}</h1>
            <p className="public-card-reward"><Gift size={18}/> المكافأة: {card.reward_description}</p>
            <div className="public-stamps" aria-label={`${card.stamp_count} من ${card.stamps_required} طوابع`}>
              {Array.from({ length: card.stamps_required }, (_, index) =>
                <span key={index} className={index < card.stamp_count ? "public-stamp earned" : "public-stamp"}>
                  {index < card.stamp_count ? <CheckCircle2 size={17}/> : index + 1}
                </span>
              )}
            </div>
            <div className="public-progress-label"><span>{card.stamp_count} من {card.stamps_required} زيارات</span><b>{progress}%</b></div>
            <div className="public-progress-track"><span style={{ width: `${progress}%` }}/></div>
            <div className="public-card-message">{progress >= 100 ? "تهانينا! وصلت إلى مكافأتك 🎉" : `باقي ليك ${Math.max(0, card.stamps_required - card.stamp_count)} زيارات وتوصل للمكافأة!`}</div>
            <div className="public-qr-wrap"><div className="public-qr-title"><QrCode size={18}/> رمز البطاقة</div>{qrUrl && <img src={qrUrl} width="160" height="160" alt="رمز QR لبطاقة الولاء"/>}<small>اعرض هذه البطاقة عند زيارة النشاط التجاري.</small></div>
            <div className="public-card-actions"><button onClick={shareCard}><Share2 size={17}/> مشاركة البطاقة</button><button className="secondary" onClick={copyLink}>{copied ? <CheckCircle2 size={17}/> : <QrCode size={17}/>} {copied ? "تم نسخ الرابط" : "نسخ الرابط"}</button></div>
          </article>}
        <p className="public-card-footer">مدعومة بواسطة <b>WAFILO</b> · ولاء يدوم، وعملاء يعودون.</p>
      </section>
      <style jsx>{`
        .public-card-page{min-height:100vh;background:#f5f7f6;color:#14231e;font-family:inherit}
        .public-card-header{height:76px;display:flex;align-items:center;justify-content:space-between;padding:0 max(22px,calc((100vw - 1080px)/2));background:#fff;border-bottom:1px solid #e7ece9}
        .public-card-brand{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:850;letter-spacing:-.5px}
        .public-card-brand span{width:38px;height:38px;border-radius:12px;background:#e4f4ec;color:#168451;display:grid;place-items:center}
        .public-card-back{display:flex;align-items:center;gap:7px;color:#60736a;font-size:14px}
        .public-card-content{width:min(100% - 32px,510px);margin:42px auto 0}
        .public-card-state{min-height:340px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;color:#537066}
        .public-card-error h1{margin:0;color:#14231e}.public-card-error p{max-width:340px;line-height:1.8}
        .public-loyalty-card{background:#fff;border:1px solid #e5ece8;border-radius:26px;padding:28px;box-shadow:0 20px 70px #193c2b12}
        .public-card-kicker{display:inline-flex;align-items:center;gap:7px;color:#168451;background:#eaf7f0;padding:8px 12px;border-radius:30px;font-size:12px;font-weight:750}
        .public-card-business{margin-top:25px;color:#75877f;font-size:14px}.public-loyalty-card h1{font-size:30px;line-height:1.35;margin:8px 0 12px;font-weight:850}
        .public-card-reward{display:flex;align-items:center;gap:8px;color:#4f665b;font-size:14px;margin:0 0 26px}
        .public-stamps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
        .public-stamp{aspect-ratio:1;border:1px dashed #cbd9d1;border-radius:14px;display:grid;place-items:center;color:#98a9a0;font-weight:700;background:#fbfcfb}
        .public-stamp.earned{background:#e8f6ee;border:1px solid #c7ead5;color:#168451}
        .public-progress-label{display:flex;justify-content:space-between;margin:22px 0 9px;font-size:13px;color:#64776e}.public-progress-label b{color:#168451}
        .public-progress-track{height:9px;border-radius:20px;background:#edf2ef;overflow:hidden}.public-progress-track span{display:block;height:100%;background:#20a268;border-radius:20px;transition:width .25s}
        .public-card-message{margin:18px 0 24px;padding:14px;border-radius:13px;background:#f1f8f4;color:#28734e;text-align:center;font-weight:700;font-size:14px}
        .public-qr-wrap{border-top:1px solid #edf1ee;padding-top:22px;display:flex;flex-direction:column;align-items:center;gap:10px}
        .public-qr-title{display:flex;align-items:center;gap:8px;font-weight:750;font-size:14px}.public-qr-wrap img{border:1px solid #edf1ee;border-radius:14px;padding:7px;background:#fff}.public-qr-wrap small{font-size:11px;color:#83938b}
        .public-card-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:22px}.public-card-actions button{height:48px;border:0;border-radius:12px;background:#168451;color:#fff;font-weight:750;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer}.public-card-actions button.secondary{background:#edf5f0;color:#26714d}
        .public-card-footer{text-align:center;color:#91a099;font-size:12px;margin:24px 0 35px}.public-card-footer b{color:#168451}
        .spin{animation:spin 1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
        @media(max-width:420px){.public-loyalty-card{padding:20px}.public-loyalty-card h1{font-size:25px}.public-stamps{gap:7px}.public-card-actions{grid-template-columns:1fr}}
      `}</style>
    </main>
  );
}
