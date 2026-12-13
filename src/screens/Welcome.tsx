import { useMemo } from 'react';
import { AnnouncementBar } from '../components/AnnouncementBar';
import { Brand } from '../components/Brand';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { loadProfile } from '../lib/save';
import { useAuth } from '../state/AuthContext';

export function Welcome() {
  const { status, signIn, startGuest, config } = useAuth();
  const guestSave = useMemo(() => loadProfile(), []);
  const busy = status === 'loading';

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="absolute inset-0">
        <img
          src="/generated/lobby-backdrop.jpg"
          alt=""
          className="h-full w-full object-cover object-center"
          decoding="async"
        />
        <div className="absolute inset-0 bg-[#06060b]/72" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06060b] via-[#06060b]/88 to-[#06060b]/45 lg:bg-gradient-to-r lg:from-[#06060b] lg:via-[#06060b]/90 lg:to-[#06060b]/50" />
      </div>

      <div role="main" className="relative mx-auto grid min-h-dvh w-full max-w-[1160px] gap-8 px-4 py-7 sm:px-8 lg:grid-cols-[1fr_400px] lg:items-center lg:gap-16 lg:py-12">
        <section className="min-w-0">
          <Brand />
          <AnnouncementBar className="mt-6" />
          <p className="eyebrow mt-8 sm:mt-12">Action RPG · Typing · Roguelike</p>
          <h1 className="display-1 mt-3 max-w-[17ch] text-text">
            สลักอักขระ
            <br />
            <span className="text-jade">ปลุกพลัง Aether</span>
          </h1>
          <p className="lede mt-5 max-w-[46ch] text-[#cdc8dd]">
            ลมหายใจของคุณคือดาบ ทุกตัวอักษรที่แม่นยำคือการโจมตี ไต่แรงค์เก้าขั้นในลีกไทยและลีกอังกฤษ
            ด้วยตัวละครเดียว
          </p>

          <ul className="mt-8 hidden gap-3 sm:grid sm:grid-cols-3">
            {[
              { icon: 'trophy' as const, title: 'แรงค์ 9 ขั้น', detail: 'แยกอิสระ 2 ลีกภาษา' },
              { icon: 'sparkle' as const, title: 'กาชา 5 ระดับ', detail: 'อนิเมชั่นเปิดตามความหายาก' },
              { icon: 'quest' as const, title: 'รางวัลทุกวัน', detail: 'ภารกิจ 3 ข้อและร้านค้าในเกม' },
            ].map((item) => (
              <li key={item.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 backdrop-blur-sm">
                <Icon name={item.icon} size={17} className="text-jade" />
                <p className="mt-2 text-[0.82rem] text-text">{item.title}</p>
                <p className="mt-0.5 text-[0.68rem] leading-snug text-muted">{item.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="min-w-0 pb-8 lg:pb-0">
          <div className="panel border-white/12 bg-[#0b0b13]/92 p-5 backdrop-blur-xl sm:p-7">
            <p className="eyebrow">เริ่มต้นการเดินทาง</p>
            <h2 className="mt-2 text-lg text-text">เลือกวิธีเข้าเล่น</h2>
            <p className="mt-1.5 text-[0.78rem] leading-relaxed text-muted">
              ล็อกอินเพื่อเก็บเซฟบนเซิร์ฟเวอร์ หรือลองเล่นก่อนโดยไม่ต้องสมัคร
            </p>

            <Button
              variant="primary"
              size="lg"
              className="mt-5 w-full"
              disabled={busy}
              onClick={signIn}
            >
              <Icon name="shield" size={17} />
              เข้าสู่ระบบ / สมัครสมาชิก
            </Button>
            <ul className="mt-3 space-y-1.5 text-[0.72rem] text-muted">
              <li className="flex items-center gap-2">
                <Icon name="check" size={13} className="text-jade" />
                เซฟออนไลน์ ซิงก์ได้ทุกอุปกรณ์
              </li>
              <li className="flex items-center gap-2">
                <Icon name="check" size={13} className="text-jade" />
                ขึ้นกระดานอันดับและแลกโค้ดได้
              </li>
              {config.googleEnabled ? (
                <li className="flex items-center gap-2">
                  <Icon name="check" size={13} className="text-jade" />
                  ล็อกอินด้วย Google ได้
                </li>
              ) : null}
            </ul>

            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-line" />
              <span className="text-[0.62rem] uppercase tracking-[0.22em] text-faint">หรือ</span>
              <span className="h-px flex-1 bg-line" />
            </div>

            <Button variant="secondary" size="lg" className="w-full" disabled={busy} onClick={startGuest}>
              <Icon name="sword" size={17} />
              {guestSave ? `เล่นต่อในชื่อ ${guestSave.ign}` : 'เล่นแบบผู้เยี่ยมชม'}
            </Button>
            <p className="mt-2.5 rounded-xl border border-line bg-void/45 px-3 py-2.5 text-[0.72rem] leading-relaxed text-faint">
              โหมดผู้เยี่ยมชม เซฟจะเก็บอยู่ในเบราว์เซอร์นี้เครื่องเดียว ไม่ขึ้นเซิร์ฟเวอร์
              และล้างเมื่อคุณล้างข้อมูลเว็บไซต์
            </p>

            {status === 'offline' ? (
              <p className="mt-3 flex items-start gap-2 text-[0.72rem] leading-relaxed text-gold">
                <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
                ตอนนี้เชื่อมเซิร์ฟเวอร์ไม่ได้ — เล่นแบบผู้เยี่ยมชมได้เลย แล้วค่อยสมัครภายหลัง
              </p>
            ) : null}
          </div>

          <p className="mt-4 text-center text-[0.66rem] text-faint">
            เปลี่ยนใจภายหลังได้ทุกเมื่อ — ล็อกอินแล้วระบบจะถามว่าจะนำเซฟผู้เยี่ยมชมเข้ามาด้วยหรือไม่
          </p>
        </section>
      </div>
    </div>
  );
}
