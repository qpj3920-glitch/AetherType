import { Button } from './Button';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { levelInfo } from '../lib/format';
import { useGame } from '../state/GameContext';
import type { PlayerProfile } from '../types';

function summary(profile: PlayerProfile): string {
  const { level } = levelInfo(profile.exp);
  const stones = profile.currencies.spiritStones.toLocaleString('th-TH');
  const jade = profile.currencies.imperialJade.toLocaleString('th-TH');
  return `${profile.ign} · Lv.${level} · ${stones} หินวิญญาณ · ${jade} หยก`;
}

export function GuestImportModal() {
  const { guestImport, resolveGuestImport } = useGame();
  if (!guestImport) return null;

  const { guest, remote } = guestImport;

  return (
    <Modal
      open
      onClose={() => resolveGuestImport('account')}
      title="พบเซฟผู้เยี่ยมชมในเครื่องนี้"
      description={
        remote
          ? 'บัญชีนี้มีเซฟออนไลน์อยู่แล้ว เลือกว่าจะใช้เซฟไหน — อีกเซฟจะไม่ถูกเก็บไว้'
          : 'บัญชีนี้ยังไม่มีเซฟออนไลน์ ต้องการนำเซฟผู้เยี่ยมชมขึ้นเซิร์ฟเวอร์เลยหรือไม่'
      }
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => resolveGuestImport('account')} className="sm:order-1">
            {remote ? 'ใช้เซฟบัญชี' : 'เริ่มใหม่ในบัญชีนี้'}
          </Button>
          <Button variant="primary" onClick={() => resolveGuestImport('import')} className="sm:order-2">
            <Icon name="upload" size={16} />
            นำเซฟผู้เยี่ยมชมเข้ามา
          </Button>
        </div>
      }
    >
      <div className="space-y-2.5">
        <div className="rounded-xl border border-jade/35 bg-jade/[0.06] px-3.5 py-3">
          <p className="text-[0.66rem] uppercase tracking-[0.16em] text-jade">เซฟผู้เยี่ยมชม (เครื่องนี้)</p>
          <p className="mt-1 text-sm text-text">{summary(guest)}</p>
        </div>
        <div className="rounded-xl border border-line bg-void/45 px-3.5 py-3">
          <p className="text-[0.66rem] uppercase tracking-[0.16em] text-faint">เซฟบนบัญชี</p>
          <p className="mt-1 text-sm text-muted">
            {remote ? summary(remote) : 'ยังไม่มีเซฟออนไลน์'}
          </p>
        </div>
        <p className="text-[0.72rem] leading-relaxed text-faint">
          นำเข้าแล้วเซฟผู้เยี่ยมชมจะกลายเป็นเซฟหลักของบัญชีนี้ และซิงก์อัตโนมัติต่อไป
        </p>
      </div>
    </Modal>
  );
}
