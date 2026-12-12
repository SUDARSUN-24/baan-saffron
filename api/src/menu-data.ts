import type { Category, MenuItem, OptionGroup } from '../../shared/types';

export const CATEGORIES: Category[] = [
  { id: 'starters', name: { en: 'Starters & salads', th: 'ของว่างและยำ' }, emoji: '🥗', sort: 1 },
  { id: 'mains', name: { en: 'Mains', th: 'จานหลัก' }, emoji: '🍜', sort: 2 },
  { id: 'curries', name: { en: 'Curries & soups', th: 'แกงและต้ม' }, emoji: '🍲', sort: 3 },
  { id: 'drinks', name: { en: 'Drinks', th: 'เครื่องดื่ม' }, emoji: '🧋', sort: 4 },
  { id: 'desserts', name: { en: 'Desserts', th: 'ของหวาน' }, emoji: '🍨', sort: 5 },
];

export const TABLES = [
  { id: 'T1', seats: 2, zone: 'Window' }, { id: 'T2', seats: 2, zone: 'Window' }, { id: 'T3', seats: 4, zone: 'Window' },
  { id: 'T4', seats: 4, zone: 'Main hall' }, { id: 'T5', seats: 4, zone: 'Main hall' }, { id: 'T6', seats: 6, zone: 'Main hall' },
  { id: 'T7', seats: 4, zone: 'Main hall' }, { id: 'T8', seats: 2, zone: 'Garden' }, { id: 'T9', seats: 6, zone: 'Garden' },
  { id: 'T10', seats: 8, zone: 'Garden' },
];

const SPICE: OptionGroup = {
  id: 'spice', name: { en: 'Spice level', th: 'ระดับความเผ็ด' }, type: 'single', required: true,
  choices: [
    { id: 'mild', name: { en: 'Mild (mai phet)', th: 'ไม่เผ็ด' }, price: 0 },
    { id: 'medium', name: { en: 'Medium (phet nit noi)', th: 'เผ็ดน้อย' }, price: 0 },
    { id: 'thai', name: { en: 'Thai hot (phet)', th: 'เผ็ด' }, price: 0 },
    { id: 'fire', name: { en: 'Very hot (phet mak)', th: 'เผ็ดมาก' }, price: 0 },
  ],
};
const CURRY_SIZE: OptionGroup = {
  id: 'size', name: { en: 'Size', th: 'ขนาด' }, type: 'single', required: true,
  choices: [{ id: 'regular', name: { en: 'Regular', th: 'ปกติ' }, price: 0 }, { id: 'large', name: { en: 'Large (to share)', th: 'ใหญ่ (ทานด้วยกัน)' }, price: 60 }],
};
const CURRY_ADD: OptionGroup = {
  id: 'add', name: { en: 'On the side', th: 'ทานคู่กับ' }, type: 'multi', required: false,
  choices: [
    { id: 'rice', name: { en: 'Jasmine rice', th: 'ข้าวหอมมะลิ' }, price: 20 },
    { id: 'kanomjeen', name: { en: 'Fresh rice noodles', th: 'ขนมจีน' }, price: 25 },
    { id: 'roti', name: { en: 'Roti', th: 'โรตี' }, price: 35 },
  ],
};
const MAIN_ADD: OptionGroup = {
  id: 'add', name: { en: 'Add-ons', th: 'เพิ่ม' }, type: 'multi', required: false,
  choices: [
    { id: 'kaidao', name: { en: 'Crispy fried egg (kai dao)', th: 'ไข่ดาว' }, price: 15 },
    { id: 'prawns', name: { en: 'Add prawns', th: 'เพิ่มกุ้ง' }, price: 60 },
    { id: 'extra', name: { en: 'Extra meat', th: 'เพิ่มเนื้อสัตว์' }, price: 40 },
  ],
};
const DRINK_SIZE: OptionGroup = {
  id: 'size', name: { en: 'Size', th: 'ขนาด' }, type: 'single', required: true,
  choices: [{ id: 'regular', name: { en: 'Regular', th: 'ปกติ' }, price: 0 }, { id: 'large', name: { en: 'Large', th: 'ใหญ่' }, price: 20 }],
};
const TEA_ADD: OptionGroup = {
  id: 'add', name: { en: 'Extras', th: 'เพิ่มเติม' }, type: 'multi', required: false,
  choices: [
    { id: 'boba', name: { en: 'Brown-sugar boba', th: 'ไข่มุกบราวน์ชูการ์' }, price: 15 },
    { id: 'foam', name: { en: 'Cheese foam', th: 'ชีสโฟม' }, price: 25 },
    { id: 'less', name: { en: 'Less sweet', th: 'หวานน้อย' }, price: 0 },
  ],
};
const TEMP: OptionGroup = {
  id: 'temp', name: { en: 'Hot or iced', th: 'ร้อนหรือเย็น' }, type: 'single', required: true,
  choices: [{ id: 'iced', name: { en: 'Iced', th: 'เย็น' }, price: 0 }, { id: 'hot', name: { en: 'Hot', th: 'ร้อน' }, price: 0 }],
};

type Def = Omit<MenuItem, 'available' | 'hidden' | 'sort' | 'comboItems' | 'kind' | 'options' | 'popular'> &
  Partial<Pick<MenuItem, 'options' | 'popular' | 'comboItems' | 'kind'>>;

const DEFS: Def[] = [
  // Starters & salads
  { id: 'som-tam', categoryId: 'starters', name: { en: 'Som Tam Thai', th: 'ส้มตำไทย' }, desc: { en: 'Green papaya pounded with lime, palm sugar, cherry tomatoes, long beans, peanuts and dried shrimp.', th: 'มะละกอดิบตำกับมะนาว น้ำตาลปี๊บ มะเขือเทศ ถั่วฝักยาว ถั่วลิสง และกุ้งแห้ง' }, price: 89, veg: false, spicy: 2, prepMin: 6, emoji: '🥗', color: '#A9C27A', popular: true, options: [SPICE] },
  { id: 'moo-satay', categoryId: 'starters', name: { en: 'Moo Satay', th: 'หมูสะเต๊ะ' }, desc: { en: 'Turmeric-marinated pork skewers off the charcoal, with peanut sauce and cucumber ajad.', th: 'หมูหมักขมิ้นเสียบไม้ย่างเตาถ่าน เสิร์ฟกับน้ำจิ้มถั่วและอาจาด' }, price: 129, veg: false, spicy: 0, prepMin: 12, emoji: '🍢', color: '#E58F5B' },
  { id: 'tod-mun-pla', categoryId: 'starters', name: { en: 'Tod Mun Pla', th: 'ทอดมันปลากราย' }, desc: { en: 'Red-curry fish cakes with kaffir lime and long beans, with sweet cucumber relish.', th: 'ทอดมันปลากรายพริกแกงแดง ใบมะกรูด ถั่วฝักยาว เสิร์ฟกับน้ำจิ้มอาจาด' }, price: 139, veg: false, spicy: 1, prepMin: 10, emoji: '🐟', color: '#E8B48A' },
  { id: 'miang-kham', categoryId: 'starters', name: { en: 'Miang Kham', th: 'เมี่ยงคำ' }, desc: { en: 'Betel-leaf wraps you fold yourself: lime, ginger, shallot, chilli, toasted coconut, peanuts and sweet palm-sugar sauce.', th: 'ใบชะพลูห่อเอง มะนาว ขิง หอมแดง พริก มะพร้าวคั่ว ถั่วลิสง ราดน้ำเมี่ยง' }, price: 119, veg: true, spicy: 1, prepMin: 7, emoji: '🌿', color: '#8FB46A' },
  { id: 'por-pia-tod', categoryId: 'starters', name: { en: 'Por Pia Tod', th: 'ปอเปี๊ยะทอด' }, desc: { en: 'Crispy spring rolls with glass noodles, cabbage and mushroom, with sweet chilli sauce.', th: 'ปอเปี๊ยะทอดกรอบไส้วุ้นเส้น กะหล่ำ และเห็ด เสิร์ฟกับน้ำจิ้มไก่' }, price: 99, veg: true, spicy: 0, prepMin: 8, emoji: '🥟', color: '#F2C46D', popular: true },
  // Mains
  { id: 'pad-thai', categoryId: 'mains', name: { en: 'Pad Thai Goong', th: 'ผัดไทยกุ้งสด' }, desc: { en: 'Rice noodles wok-fried with tamarind, prawns, tofu, egg, bean sprouts and crushed peanuts.', th: 'เส้นจันท์ผัดซอสมะขาม กุ้งสด เต้าหู้ ไข่ ถั่วงอก โรยถั่วลิสง' }, price: 189, veg: false, spicy: 1, prepMin: 12, emoji: '🍜', color: '#F0B35A', popular: true, options: [SPICE, MAIN_ADD] },
  { id: 'pad-kaprao', categoryId: 'mains', name: { en: 'Pad Kaprao Moo Sab', th: 'ผัดกะเพราหมูสับ' }, desc: { en: 'Minced pork stir-fried with holy basil, garlic and bird’s-eye chilli, over jasmine rice.', th: 'หมูสับผัดใบกะเพรา กระเทียม พริกขี้หนู ราดข้าวหอมมะลิ' }, price: 129, veg: false, spicy: 2, prepMin: 8, emoji: '🍛', color: '#E9A23B', popular: true, options: [SPICE, MAIN_ADD] },
  { id: 'gai-yang', categoryId: 'mains', name: { en: 'Gai Yang & Sticky Rice', th: 'ไก่ย่างข้าวเหนียว' }, desc: { en: 'Isaan-style lemongrass chicken off the charcoal, with jaew dipping sauce and sticky rice.', th: 'ไก่ย่างตะไคร้สไตล์อีสาน เสิร์ฟกับน้ำจิ้มแจ่วและข้าวเหนียว' }, price: 199, veg: false, spicy: 1, prepMin: 18, emoji: '🍗', color: '#D9763F', options: [SPICE] },
  { id: 'khao-pad-pu', categoryId: 'mains', name: { en: 'Khao Pad Pu', th: 'ข้าวผัดปู' }, desc: { en: 'Jasmine fried rice with blue-crab meat, egg and spring onion, with lime and prik nam pla.', th: 'ข้าวผัดเนื้อปู ไข่ ต้นหอม เสิร์ฟกับมะนาวและพริกน้ำปลา' }, price: 219, veg: false, spicy: 0, prepMin: 10, emoji: '🦀', color: '#EFA27A', options: [MAIN_ADD] },
  { id: 'pad-see-ew', categoryId: 'mains', name: { en: 'Pad See Ew Tofu', th: 'ผัดซีอิ๊วเต้าหู้' }, desc: { en: 'Wide rice noodles charred in the wok with Chinese kale, tofu and sweet soy.', th: 'เส้นใหญ่ผัดซีอิ๊วกับคะน้าและเต้าหู้ หอมกลิ่นกระทะ' }, price: 149, veg: true, spicy: 0, prepMin: 10, emoji: '🥢', color: '#C9A56B', options: [SPICE] },
  // Curries & soups
  { id: 'tom-yum-goong', categoryId: 'curries', name: { en: 'Tom Yum Goong', th: 'ต้มยำกุ้งน้ำข้น' }, desc: { en: 'Hot and sour prawn soup with lemongrass, galangal, kaffir lime, mushrooms and a splash of evaporated milk.', th: 'ต้มยำกุ้งน้ำข้น ตะไคร้ ข่า ใบมะกรูด เห็ด' }, price: 239, veg: false, spicy: 2, prepMin: 12, emoji: '🦐', color: '#D4553A', popular: true, options: [SPICE, CURRY_SIZE, CURRY_ADD] },
  { id: 'green-curry', categoryId: 'curries', name: { en: 'Gaeng Keow Wan Gai', th: 'แกงเขียวหวานไก่' }, desc: { en: 'Green curry with chicken, Thai eggplant, sweet basil and fresh coconut milk.', th: 'แกงเขียวหวานไก่ มะเขือเปราะ โหระพา กะทิสด' }, price: 199, veg: false, spicy: 2, prepMin: 12, emoji: '🥘', color: '#8FAE5D', popular: true, options: [SPICE, CURRY_SIZE, CURRY_ADD] },
  { id: 'massaman', categoryId: 'curries', name: { en: 'Massaman Beef', th: 'แกงมัสมั่นเนื้อ' }, desc: { en: 'Slow-cooked beef in a mild, nutty massaman curry with potato, shallots and roasted peanuts.', th: 'เนื้อตุ๋นในแกงมัสมั่น มันฝรั่ง หอมแดง และถั่วลิสงคั่ว' }, price: 259, veg: false, spicy: 1, prepMin: 15, emoji: '🍖', color: '#C8652F', popular: true, options: [SPICE, CURRY_SIZE, CURRY_ADD] },
  { id: 'panang-moo', categoryId: 'curries', name: { en: 'Panang Moo', th: 'พะแนงหมู' }, desc: { en: 'Thick, rich panang curry with tender pork, kaffir lime leaves and a drizzle of coconut cream.', th: 'พะแนงหมูน้ำขลุกขลิก ใบมะกรูด ราดหัวกะทิ' }, price: 189, veg: false, spicy: 1, prepMin: 12, emoji: '🍲', color: '#E07B3C', options: [SPICE, CURRY_SIZE, CURRY_ADD] },
  { id: 'khao-soi', categoryId: 'curries', name: { en: 'Khao Soi Gai', th: 'ข้าวซอยไก่' }, desc: { en: 'Chiang Mai curry noodle soup with a chicken leg, crispy egg noodles, pickled mustard greens and shallots.', th: 'ข้าวซอยไก่สูตรเชียงใหม่ หมี่กรอบ ผักกาดดอง หอมแดง' }, price: 179, veg: false, spicy: 1, prepMin: 12, emoji: '🍜', color: '#E3B23C', options: [SPICE, CURRY_SIZE] },
  { id: 'tom-kha-hed', categoryId: 'curries', name: { en: 'Tom Kha Hed', th: 'ต้มข่าเห็ด' }, desc: { en: 'Creamy coconut and galangal soup with mixed mushrooms, lemongrass and lime.', th: 'ต้มข่าเห็ดรวม กะทิ ข่า ตะไคร้ มะนาว' }, price: 169, veg: true, spicy: 1, prepMin: 10, emoji: '🥥', color: '#D9C08A', options: [SPICE, CURRY_SIZE, CURRY_ADD] },
  // Drinks
  { id: 'cha-yen', categoryId: 'drinks', name: { en: 'Cha Yen (Thai Iced Tea)', th: 'ชาเย็น' }, desc: { en: 'Strong orange Thai tea with condensed milk over crushed ice.', th: 'ชาไทยเข้มข้นใส่นมข้นหวาน ราดน้ำแข็งใส' }, price: 69, veg: true, spicy: 0, prepMin: 3, emoji: '🧋', color: '#E89A5A', popular: true, options: [DRINK_SIZE, TEA_ADD] },
  { id: 'cha-manao', categoryId: 'drinks', name: { en: 'Cha Manao (Lime Tea)', th: 'ชามะนาว' }, desc: { en: 'Iced Thai tea with fresh lime juice: sweet, sour and very refreshing.', th: 'ชาดำเย็นบีบมะนาวสด หวานอมเปรี้ยว สดชื่น' }, price: 65, veg: true, spicy: 0, prepMin: 3, emoji: '🍹', color: '#D98A3C', options: [DRINK_SIZE] },
  { id: 'nam-takrai', categoryId: 'drinks', name: { en: 'Lemongrass Pandan Cooler', th: 'น้ำตะไคร้ใบเตย' }, desc: { en: 'Fresh lemongrass and pandan, lightly sweet, served over ice.', th: 'น้ำตะไคร้ใบเตยหวานน้อย เสิร์ฟเย็น' }, price: 59, veg: true, spicy: 0, prepMin: 2, emoji: '🍋', color: '#C8CF6A', options: [DRINK_SIZE] },
  { id: 'anchan-soda', categoryId: 'drinks', name: { en: 'Butterfly Pea Lime Soda', th: 'อัญชันมะนาวโซดา' }, desc: { en: 'Blue butterfly-pea flower tea that turns purple when you stir in the lime.', th: 'น้ำอัญชันสีฟ้าที่เปลี่ยนเป็นสีม่วงเมื่อคนมะนาว' }, price: 79, veg: true, spicy: 0, prepMin: 3, emoji: '🌸', color: '#9C8FD1', options: [DRINK_SIZE] },
  { id: 'oliang', categoryId: 'drinks', name: { en: 'Oliang (Thai Black Coffee)', th: 'โอเลี้ยง' }, desc: { en: 'Old-school Thai coffee brewed in a cloth filter, sweet and dark.', th: 'กาแฟโบราณชงถุงผ้า หวานเข้ม' }, price: 65, veg: true, spicy: 0, prepMin: 3, emoji: '☕', color: '#8A5A3B', options: [TEMP] },
  { id: 'maprao', categoryId: 'drinks', name: { en: 'Young Coconut', th: 'มะพร้าวน้ำหอม' }, desc: { en: 'A whole chilled nam hom coconut, opened at the table.', th: 'มะพร้าวน้ำหอมเย็นทั้งลูก เปิดที่โต๊ะ' }, price: 89, veg: true, spicy: 0, prepMin: 2, emoji: '🥥', color: '#CFC39A' },
  // Desserts
  { id: 'mango-sticky-rice', categoryId: 'desserts', name: { en: 'Mango Sticky Rice', th: 'ข้าวเหนียวมะม่วง' }, desc: { en: 'Nam dok mai mango with sweet coconut sticky rice and crispy mung beans.', th: 'มะม่วงน้ำดอกไม้กับข้าวเหนียวมูน โรยถั่วทอง' }, price: 129, veg: true, spicy: 0, prepMin: 5, emoji: '🥭', color: '#F3C55C', popular: true },
  { id: 'bua-loy', categoryId: 'desserts', name: { en: 'Bua Loy', th: 'บัวลอย' }, desc: { en: 'Little rice-flour dumplings in warm, salty-sweet coconut milk with pandan.', th: 'บัวลอยในน้ำกะทิอุ่น หอมใบเตย' }, price: 79, veg: true, spicy: 0, prepMin: 6, emoji: '🍡', color: '#E9A0A0' },
  { id: 'tub-tim-krob', categoryId: 'desserts', name: { en: 'Tub Tim Krob', th: 'ทับทิมกรอบ' }, desc: { en: 'Crunchy “red ruby” water chestnuts in coconut milk over crushed ice.', th: 'ทับทิมกรอบในน้ำกะทิ ราดน้ำแข็งใส' }, price: 79, veg: true, spicy: 0, prepMin: 4, emoji: '🍧', color: '#E37B8E' },
  { id: 'roti-sai-mai', categoryId: 'desserts', name: { en: 'Roti Sai Mai', th: 'โรตีสายไหม' }, desc: { en: 'Ayutthaya cotton-candy floss rolled up in soft, thin pandan roti.', th: 'สายไหมอยุธยาม้วนในแป้งโรตีใบเตย' }, price: 89, veg: true, spicy: 0, prepMin: 5, emoji: '🍬', color: '#EDB3C8' },
  { id: 'khanom-krok', categoryId: 'desserts', name: { en: 'Khanom Krok', th: 'ขนมครก' }, desc: { en: 'Crispy-edged coconut rice cups with a soft, creamy middle, topped with spring onion or corn.', th: 'ขนมครกขอบกรอบ ไส้นุ่ม หน้าต้นหอมหรือข้าวโพด' }, price: 79, veg: true, spicy: 0, prepMin: 8, emoji: '🥞', color: '#EBC07A' },
  // Combos
  { id: 'combo-solo-lunch', kind: 'combo', categoryId: null, name: { en: 'Solo Lunch Set', th: 'ชุดอิ่มคนเดียว' }, desc: { en: 'Pad Kaprao Moo Sab + Cha Yen + Bua Loy.', th: 'ผัดกะเพราหมูสับ + ชาเย็น + บัวลอย' }, price: 239, compareAt: 277, veg: false, spicy: 2, prepMin: 10, emoji: '🍱', color: '#E9A23B', comboItems: ['pad-kaprao', 'cha-yen', 'bua-loy'], options: [SPICE] },
  { id: 'combo-thai-feast', kind: 'combo', categoryId: null, name: { en: 'Thai Feast for Two', th: 'ชุดอาหารไทยสำหรับสองท่าน' }, desc: { en: 'Tom Yum Goong + Gaeng Keow Wan Gai + Som Tam Thai + 2 Cha Yen.', th: 'ต้มยำกุ้ง + แกงเขียวหวานไก่ + ส้มตำไทย + ชาเย็น 2 แก้ว' }, price: 569, compareAt: 665, veg: false, spicy: 2, prepMin: 15, emoji: '🍲', color: '#C8652F', popular: true, comboItems: ['tom-yum-goong', 'green-curry', 'som-tam', 'cha-yen', 'cha-yen'], options: [SPICE] },
  { id: 'combo-veggie', kind: 'combo', categoryId: null, name: { en: 'Veggie Set', th: 'ชุดมังสวิรัติ' }, desc: { en: 'Miang Kham + Pad See Ew Tofu + Tom Kha Hed + Butterfly Pea Lime Soda.', th: 'เมี่ยงคำ + ผัดซีอิ๊วเต้าหู้ + ต้มข่าเห็ด + อัญชันมะนาวโซดา' }, price: 429, compareAt: 516, veg: true, spicy: 1, prepMin: 12, emoji: '🥗', color: '#8FAE5D', comboItems: ['miang-kham', 'pad-see-ew', 'tom-kha-hed', 'anchan-soda'], options: [SPICE] },
];

export const MENU: MenuItem[] = DEFS.map((d, i) => ({
  kind: 'item', options: [], comboItems: [], popular: false, ...d, available: true, hidden: false, sort: i + 1,
}));
