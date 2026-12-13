import { useState, type FormEvent } from 'react';
import { cn } from '../lib/cn';
import { formatNumber } from '../lib/format';
import { api, ApiError } from '../lib/api';
import { SHOP_ITEM_MAP } from '../lib/shop';
import { useAuth } from '../state/AuthContext';
import { useGame } from '../state/GameContext';
import { Button } from './Button';
import { SectionHeader } from './primitives';
import { useToast } from './Toast';

const REDEEM_ERRORS: Record<string, string> = {
  invalid_code: 'รูปแบบรหัสไม่ถูกต้อง (ใช้ A-Z, 0-9 และ - เท่านั้น)',
  code_not_found: 'ไม่พบรหัสนี้ หรือถูกปิดใช้งานแล้ว',
  code_exhausted: 'รหัสนี้ถูกใช้ครบจำนวนสิทธิ์แล้ว',
  already_redeemed: 'คุณใช้รหัสนี้ไปแล้ว (1 คนใช้ได้ 1 ครั้งต่อรหัส)',
  no_save: 'เริ่มสร้างตัวละครและเล่นหนึ่งครั้งก่อนแลกโค้ด',
  unauthenticated: 'กรุณาเข้าสู่ระบบด้วยอีเมลก่อนแลกโค้ด',
  banned: 'บัญชีนี้ถูกระงับการใช้งาน',
  save_too_large: 'เซฟของคุณใหญ่เกินกำหนด กรุณาติดต่อแอดมิน',
};

export function RedeemPanel({ className }: { className?: string }) {
  const { status, user, signIn } = useAuth();
  const { syncFromCloud } = useGame();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const value = code.trim().toUpperCase();
    if (!value || busy) return;
    setBusy(true);
    setResult(null);
    try {
      const grant = await api.redeemCode(value);
      const parts: string[] = [];
      if (grant.stones) parts.push(`${formatNumber(grant.stones)} หินวิญญาณ`);
      if (grant.jade) parts.push(`${formatNumber(grant.jade)} หยก`);
      const names = grant.items.map((id) => SHOP_ITEM_MAP[id]?.nameTH ?? id);
      if (names.length) parts.push(names.join(' · '));
      const summary = parts.join(' + ') || 'ของรางวัล';
      setResult(`แลกสำเร็จ ได้รับ ${summary}`);
      setCode('');
      toast.push({ tone: 'success', title: 'แลกโค้ดสำเร็จ', description: summary });
      await syncFromCloud();
    } catch (error) {
      const key = error instanceof ApiError ? error.code : '';
      toast.push({
        tone: 'error',
        title: 'แลกโค้ดไม่สำเร็จ',
        description: REDEEM_ERRORS[key] ?? 'ลองใหม่อีกครั้ง หรือตรวจสอบการเชื่อมต่อ',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={cn('panel p-5 sm:p-6', className)}>
      <SectionHeader
        eyebrow="CODE REDEEM"
        title="แลกโค้ด"
        description="กรอกรหัสที่แอดมินประกาศไว้ หนึ่งบัญชีแลกได้หนึ่งครั้งต่อรหัส และรหัสมีจำนวนสิทธิ์จำกัด"
      />
      {status !== 'online' ? (
        <p className="mt-4 rounded-xl border border-line/70 bg-white/[0.02] px-3.5 py-3 text-[0.8rem] text-muted">
          ระบบแลกโค้ดต้องเชื่อมต่อเซิร์ฟเวอร์ ซึ่งขณะนี้ยังไม่พร้อมใช้งาน
        </p>
      ) : !user ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-line/70 bg-white/[0.02] px-3.5 py-3 text-[0.8rem] text-muted">
          เข้าสู่ระบบด้วยอีเมลเพื่อแลกโค้ด
          <Button type="button" variant="secondary" size="sm" onClick={signIn}>
            เข้าสู่ระบบ
          </Button>
        </div>
      ) : (
        <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={submit}>
          <input
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            placeholder="AETHER-XXXXXX"
            aria-label="รหัสแลกของ"
            maxLength={32}
            className="w-full rounded-xl border border-line/80 bg-[#0b0b12] px-3.5 py-2.5 font-mono text-sm tracking-[0.12em] text-text outline-none transition focus:border-jade/60"
          />
          <Button type="submit" variant="primary" disabled={busy || code.trim().length < 3}>
            {busy ? 'กำลังแลก…' : 'แลกโค้ด'}
          </Button>
        </form>
      )}
      {result ? <p className="mt-3 text-[0.8rem] text-jade">{result}</p> : null}
    </section>
  );
}
