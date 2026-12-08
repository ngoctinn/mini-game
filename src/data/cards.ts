import card01 from '../assets/cards/card-01.svg';
import card02 from '../assets/cards/card-02.svg';
import card03 from '../assets/cards/card-03.svg';
import card04 from '../assets/cards/card-04.svg';
import card05 from '../assets/cards/card-05.svg';
import card06 from '../assets/cards/card-06.svg';
import card07 from '../assets/cards/card-07.svg';
import card08 from '../assets/cards/card-08.svg';
import card09 from '../assets/cards/card-09.svg';
import card10 from '../assets/cards/card-10.svg';
import cardBack from '../assets/cards/card-back.svg';
import type { CardItem } from '../types/game';

export const PAIR_COUNT = 10;

export const CARD_BACK_IMAGE = cardBack;

export const CARD_DECK: CardItem[] = [
  { id: 'jabra-headset', label: 'Tai nghe Jabra', image: card01 },
  { id: 'video-bar', label: 'Camera hội nghị', image: card02 },
  { id: 'speak-puck', label: 'Loa họp trực tuyến', image: card03 },
  { id: 'clickshare', label: 'Nút ClickShare', image: card04 },
  { id: 'meeting-display', label: 'Màn hình phòng họp', image: card05 },
  { id: 'enterprise-laptop', label: 'Laptop doanh nghiệp', image: card06 },
  { id: 'touch-controller', label: 'Bảng điều khiển', image: card07 },
  { id: 'usb-hub', label: 'Trạm kết nối Hub', image: card08 },
  { id: 'conference-mic', label: 'Micro hội nghị', image: card09 },
  { id: 'av-switch', label: 'Bộ chuyển mạch AV', image: card10 },
];
