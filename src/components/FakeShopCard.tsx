import { Icon, ProductImage } from '../lib/assets';
import { useText } from '../lib/i18n';
import type { CardId } from '../game/round2';

/** หน้าร้านลวงที่เปลี่ยนตามการ์ดที่ใส่ */
export function FakeShopCard({ cards }: { cards: CardId[] }) {
  const { t, round2: { shop } } = useText();
  const has = (id: CardId) => cards.includes(id);
  return (
    <article className="pcard fshop" aria-label={t('myShop')}>
      <div className="pcard-main">
        <ProductImage id={shop.product} />
        <div>
          <span className="pcard-name">{shop.item}</span>
          <span className="pcard-shop">{shop.name}{has('badge') && <span className="fshop-badge"><Icon name="badge" size={14} />{t('fakeBadge')}</span>}</span>
          <span className="pcard-shop">{has('reviews') ? <b key="farm" className="fshop-pop">{t('fakeReviews')}</b> : t('stars', { rating: shop.rating, sold: shop.sold })}</span>
          <span className="pcard-price">
            <span key={has('price') ? 'shock' : 'full'} className={`tag ${has('price') ? 'fshop-pop' : ''}`}>฿{has('price') ? shop.shockPrice : shop.price}</span>
            {has('price') && <s><span className="sr">{t('wasPrice')} </span>฿{shop.price}</s>}
          </span>
        </div>
      </div>
      {has('countdown') && <p className="fshop-rush"><Icon name="countdown" size={16} />{t('fakeRush')}</p>}
      {has('offapp') && <p className="fshop-chat"><Icon name="chat" size={16} />{t('fakeChat')}</p>}
    </article>
  );
}
