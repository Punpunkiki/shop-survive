import { useRef, useState, type ReactNode } from 'react';
import { LangSwitch } from '../components/LangSwitch';
import { useText } from '../lib/i18n';
import type { Modal } from '../game/round1';
import { ModalBody } from '../screens/Round1Modal';
import { Button, ProductCard, ScamCard, ScoreBar, Timer, Wallet } from '../components/ui';
import { Icon, Logo, useAssets, type LogoId } from '../lib/assets';
import { Coupon, ResultPanel } from '../components/ResultCards';
import { FakeShopCard } from '../components/FakeShopCard';
import type { CardId } from '../game/round2';
import cardsData from '../content/cards.json';
import { scamHit } from '../lib/fx';
import { play, type SoundId } from '../lib/sound';
import { SampleScreen } from './SampleScreen';

const NAV = [['logo', 'โลโก้'], ['color', 'สี'], ['type', 'ฟอนต์'], ['button', 'ปุ่ม'], ['product', 'การ์ดสินค้า'], ['scam', 'การ์ดกลโกง'], ['icon', 'ไอคอน'], ['score', 'หลอดคะแนน'], ['popup', 'ป๊อปอัป'], ['result', 'สรุปผลและคูปอง'], ['fx', 'เสียงและแอนิเมชัน'], ['screen', 'หน้าจอตัวอย่าง']];

const LOGOS: { id: LogoId; name: string; idea: string }[] = [
  { id: 'a', name: 'ป้ายราคา', idea: 'ชื่อเกมอยู่บนป้ายเซล เห็นแล้วรู้ว่าเรื่องช้อป ตัวย่อเปลี่ยนเป็นเครื่องหมายถูก' },
  { id: 'b', name: 'ถุงล็อก', idea: 'ถุงช้อปปิ้งที่หูหิ้วเป็นแม่กุญแจ สื่อเรื่องความปลอดภัยตรงที่สุด' },
  { id: 'c', name: 'แท่งที่ไม่เข้าพวก', idea: 'บาร์โค้ดที่มีแท่งแปลกปลอมหนึ่งแท่ง เหมือนร้านลวงที่ปนอยู่ในเกม' },
];

const COLORS = [
  ['พื้นหลัง', '#001408', 'พื้นทุกหน้า'], ['พื้นการ์ด', '#0B2416', 'การ์ดและป๊อปอัป'], ['ตัวอักษร', '#F2FFF0', 'ข้อความหลัก'],
  ['Lime', '#CCFF00', 'ปุ่มหลัก คะแนน ปลอดภัย'], ['อันตราย', '#FF4D5E', 'โดนหลอก ใกล้หมดเวลา'],
  ['การ์ดชั้นบน', '#14351F', 'ผมเพิ่ม: ปุ่มย่อยบนการ์ด'], ['ตัวอักษรรอง', '#A3C2AC', 'ผมเพิ่ม: ชื่อร้าน คำอธิบาย'], ['ขอบปุ่ม', '#5F8F70', 'ผมเพิ่ม: ให้เห็นว่ากดได้'],
];
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return ((x + 0.05) / (y + 0.05)).toFixed(1); };
const PAIRS = [['#F2FFF0', '#0B2416', 'ข้อความบนการ์ด'], ['#001408', '#CCFF00', 'ข้อความบนปุ่ม lime'], ['#A3C2AC', '#0B2416', 'ข้อความรองบนการ์ด'], ['#001408', '#FF4D5E', 'ข้อความบนสีอันตราย']];

const ICON_NAMES: Record<string, string> = { store: 'โปรไฟล์ร้าน', review: 'รีวิว', chat: 'แชต', link: 'ลิงก์', wallet: 'เงิน', clock: 'เวลา', check: 'ถูก / ผ่าน', cross: 'ผิด / หายไป', warn: 'ระวัง', shield: 'ปลอดภัย', parcel: 'พัสดุ', otp: 'รหัส OTP', qr: 'QR', transfer: 'โอนนอกแอป', pricedrop: 'ราคาช็อก', reviewfarm: 'ฟาร์มรีวิว', badge: 'ป้ายทางการ', countdown: 'นับถอยหลัง', share: 'แชร์', coupon: 'คูปอง', cart: 'ช้อป', sword: 'ท้าเพื่อน', soundon: 'เปิดเสียง', soundoff: 'ปิดเสียง' };

const SOUNDS: [SoundId, string][] = [['scam', 'โดนโกง'], ['tap', 'กดปุ่ม'], ['scan', 'ตรวจร้าน'], ['buy', 'ซื้อของแท้'], ['message', 'ข้อความเข้า'], ['safe', 'รอดกับดัก'], ['tick', 'ใกล้หมดเวลา'], ['finish', 'จบรอบ']];

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return <section id={id} className="sec"><h2>{title}</h2>{note && <p className="sec-note">{note}</p>}{children}</section>;
}
function Spec({ code, name, children }: { code: string; name: string; children: ReactNode }) {
  return <div className="spec"><p className="spec-label"><b>{code}</b> {name}</p>{children}</div>;
}

type PopId = 'parcel' | 'otp' | 'quiz' | 'scammed' | 'safe';
const POPS: [PopId, string][] = [['parcel', 'พัสดุติดค้าง'], ['otp', 'แอดมินขอ OTP'], ['quiz', 'คำถาม 10 วินาที'], ['scammed', 'โดนหลอก (มี glitch)'], ['safe', 'รอดแล้ว']];

const POP_MODALS: Record<PopId, Modal> = {
  parcel: { kind: 'event', id: 'parcel' }, otp: { kind: 'event', id: 'otp' }, quiz: { kind: 'quiz', trap: 'price' },
  scammed: { kind: 'scammed', trap: 'price', loss: 199 }, safe: { kind: 'safe', trap: 'otp' },
};
const PopupSample = ({ id, onDone }: { id: PopId; onDone?: () => void }) => <ModalBody modal={POP_MODALS[id]} still dispatch={() => onDone?.()} />;

export function DesignPage() {
  const assets = useAssets();
  const [logo, setLogo] = useState<LogoId>(assets.activeLogo);
  const [picked, setPicked] = useState<string[]>(['price', 'countdown']);
  const [score, setScore] = useState(70);
  const [pop, setPop] = useState<PopId | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const spent = cardsData.cards.filter((c) => picked.includes(c.id)).reduce((s, c) => s + c.cost, 0);
  const left = cardsData.budget - spent;
  const { shop, cards, t } = useText();
  const [fake, real, deal] = ['h1', 'h2', 's1'].map(shop);
  const openPop = (id: PopId) => { setPop(id); dlg.current?.showModal(); };

  return (
    <div className="page">
      <header className="top">
        <Logo id={logo} className="top-logo" />
        <h1>ตรวจ element ก่อนลงมือทำเกม</h1>
        <p>แต่ละชิ้นมีรหัสกำกับ อยากแก้ตรงไหนบอกรหัสมาได้เลย เช่น “P3 ตัวหนังสือเล็กไป”</p>
      </header>
      <p className="sec-note">ดูข้อความใน element เป็นภาษา</p><LangSwitch />
      <nav className="nav" aria-label="หัวข้อ">{NAV.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}</nav>

      <Section id="logo" title="โลโก้ 3 แบบ" note="กดเลือกเพื่อดูโลโก้นั้นบนหัวหน้านี้และในหน้าจอตัวอย่าง">
        <div className="grid">
          {LOGOS.map((l) => (
            <button key={l.id} type="button" className={`logo-pick ${logo === l.id ? 'is-on' : ''}`} aria-pressed={logo === l.id} onClick={() => setLogo(l.id)}>
              <span className="logo-stage"><Logo id={l.id} /></span>
              <span className="logo-sizes"><Logo id={l.id} kind="mark" className="m64" /><Logo id={l.id} kind="mark" className="m32" /><Logo id={l.id} className="mini" /></span>
              <span className="spec-label"><b>L-{l.id.toUpperCase()}</b> {l.name}{logo === l.id && <span className="picked"><Icon name="check" size={16} />กำลังดู</span>}</span>
              <span className="logo-idea">{l.idea}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section id="color" title="สี">
        <ul className="swatches">{COLORS.map(([n, hex, use]) => <li key={hex}><span className="chip" style={{ background: hex }} /><b>{n}</b><code>{hex}</code><small>{use}</small></li>)}</ul>
        <ul className="pairs">{PAIRS.map(([fg, bg, n]) => <li key={n} style={{ color: fg, background: bg }}><b>{n}</b><span>คอนทราสต์ {contrast(fg, bg)}:1</span></li>)}</ul>
      </Section>

      <Section id="type" title="ฟอนต์">
        <div className="grid two">
          <Spec code="T1" name="หัวข้อ: Chakra Petch 700"><p className="t-display">ดีลนี้จริงปะเนี่ย</p><p className="t-num">฿1,500 01:12</p></Spec>
          <Spec code="T2" name="เนื้อความ: IBM Plex Sans Thai Looped"><p>ร้านนี้เพิ่งเปิดเมื่อวันอังคาร แต่มีรีวิว 5 ดาวแล้ว 400 รีวิว น่าคิดอยู่นะ</p><p className="t-small">ขนาดเล็ก 13px: ขายแล้ว 2.1 พัน ส่งจากกรุงเทพฯ</p></Spec>
        </div>
      </Section>

      <Section id="button" title="ปุ่ม" note="ปุ่มตัวเลือกหน้าตาเท่ากันทุกข้อ จะได้ไม่ใบ้คำตอบด้วยสี">
        <div className="grid">
          <Spec code="B1" name="ปุ่มหลัก"><Button block>เริ่มช้อป</Button></Spec>
          <Spec code="B2" name="ปุ่มหลัก ตอนกด"><Button block className="is-pressed">เริ่มช้อป</Button></Spec>
          <Spec code="B3" name="ปุ่มรอง"><Button block kind="secondary" icon="share">แชร์ผลลัพธ์</Button></Spec>
          <Spec code="B4" name="ปุ่มตัวเลือก"><Button kind="choice" icon="parcel">เช็กสถานะในแอป</Button></Spec>
          <Spec code="B5" name="กดไม่ได้"><Button block disabled>เลือกการ์ดก่อน</Button></Spec>
        </div>
      </Section>

      <Section id="product" title="การ์ดสินค้า" note="ร้านจริงกับร้านปลอมหน้าตาเหมือนกันจนกว่าจะตรวจ">
        <div className="grid">
          <Spec code="P1" name="ปกติ"><ProductCard item={real} /></Spec>
          <Spec code="P2" name="ซื้อแล้ว"><ProductCard item={shop('c2')} state="bought" /></Spec>
          <Spec code="P3" name="ร้านหายไป"><ProductCard item={fake} state="gone" /></Spec>
          <Spec code="P4" name="ตรวจแล้ว เจอพิรุธ"><ProductCard item={fake} state="open" findings={[fake.checks.profile, fake.checks.review]} used={['profile', 'review']} /></Spec>
          <Spec code="P5" name="ตรวจแล้ว ดีลจริง"><ProductCard item={deal} state="open" findings={[deal.checks.profile, deal.checks.link]} used={['profile', 'link']} /></Spec>
        </div>
      </Section>

      <Section id="scam" title="การ์ดกลโกง" note="ลองกดเลือกได้ ใช้ได้ไม่เกิน 5 แต้ม">
        <div className="narrow">
          <Spec code="F1" name="หน้าร้านลวง เปลี่ยนตามการ์ดที่เลือก"><FakeShopCard product="headphones" cards={picked as CardId[]} /></Spec>
          <p className="points" aria-live="polite"><span>แต้มเหลือ {left} จาก {cardsData.budget}</span><span className="pips" aria-hidden="true">{Array.from({ length: cardsData.budget }, (_, i) => <span key={i} className={`pip ${i < left ? '' : 'is-spent'}`} />)}</span></p>
          {cards.map((c, i) => {
            const on = picked.includes(c.id);
            return <Spec key={c.id} code={`S${i + 1}`} name=""><ScamCard card={c} on={on} disabled={!on && c.cost > left} onToggle={() => setPicked(on ? picked.filter((x) => x !== c.id) : [...picked, c.id])} /></Spec>;
          })}
        </div>
      </Section>

      <Section id="icon" title="ไอคอน">
        <ul className="icons">{Object.keys(assets.icons).map((n) => <li key={n}><Icon name={n} size={28} /><span>{ICON_NAMES[n] ?? n}</span></li>)}</ul>
      </Section>

      <Section id="score" title="หลอดคะแนน เวลา และเงิน" note="หลอดคะแนนเป็นบาร์โค้ด ยิ่งรอดยิ่งสแกนติด">
        <div className="grid two">
          <Spec code="M1" name="หลอดคะแนน"><ScoreBar score={score} />
            <div className="seg">{[30, 70, 90].map((s) => <button key={s} type="button" aria-pressed={score === s} onClick={() => setScore(s)}>{s} คะแนน</button>)}</div></Spec>
          <div className="stack">
            <Spec code="M2" name="เวลาปกติ"><Timer seconds={72} /></Spec>
            <Spec code="M3" name="10 วินาทีสุดท้าย"><Timer seconds={8} /></Spec>
            <Spec code="M4" name="เงินคงเหลือ"><Wallet amount={1500} /></Spec>
          </div>
        </div>
      </Section>

      <Section id="popup" title="ป๊อปอัป" note="ลิงก์ในข้อความเป็นแค่ตัวหนังสือ กดออกนอกเกมไม่ได้">
        <div className="grid">
          {POPS.map(([id, name], i) => (
            <Spec key={id} code={`U${i + 1}`} name={name}>
              <div inert><PopupSample id={id} /></div>
              <button type="button" className="try" onClick={() => openPop(id)}>เปิดดูแบบในเกม</button>
            </Spec>
          ))}
        </div>
      </Section>

      <Section id="result" title="สรุปผลและคูปอง">
        <div className="grid">
          <Spec code="R1" name="การ์ดผลลัพธ์"><ResultPanel type="rush" traps={t('survived', { a: 2, b: 3 })} score={70} /></Spec>
          <Spec code="R2" name="คูปองปกติ"><Coupon score={70} /></Spec>
          <Spec code="R3" name="คูปองอัปเกรด"><Coupon score={90} /></Spec>
        </div>
      </Section>

      <Section id="fx" title="เสียงและแอนิเมชัน" note="กดฟังทีละเสียง ปุ่มโดนโกงมีจอสั่นและแฟลชแดงด้วย">
        <div className="sounds">
          {SOUNDS.map(([id, name], i) => <Button key={id} kind="choice" icon="soundon" data-quiet onClick={() => { play(id); if (id === 'scam') scamHit(); }}>A{i + 1} {name}</Button>)}
        </div>
      </Section>

      <Section id="screen" title="หน้าจอตัวอย่าง: รอบ 1" note="ขนาด 390 × 844 แตะการ์ดเพื่อเปิดหรือปิดเครื่องมือตรวจ">
        <SampleScreen logo={logo} />
      </Section>

      <dialog ref={dlg} className="sheet" aria-label="ตัวอย่างป๊อปอัป" onClose={() => setPop(null)} onClick={(e) => e.target === dlg.current && dlg.current?.close()}>
        {pop && <PopupSample id={pop} onDone={() => dlg.current?.close()} />}
      </dialog>
    </div>
  );
}
