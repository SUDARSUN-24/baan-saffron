import type { Category, MenuItem, OptionGroup } from '../../shared/types';

export const CATEGORIES: Category[] = [
  { id: 'starters', name: { en: 'Starters', th: 'ของว่าง' }, emoji: '🥟', sort: 1 },
  { id: 'mains', name: { en: 'Mains', th: 'จานหลัก' }, emoji: '🍜', sort: 2 },
  { id: 'curries', name: { en: 'Curries', th: 'แกง' }, emoji: '🍛', sort: 3 },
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
    { id: 'mild', name: { en: 'Mild', th: 'ไม่เผ็ด' }, price: 0 },
    { id: 'medium', name: { en: 'Medium', th: 'เผ็ดกลาง' }, price: 0 },
    { id: 'thai', name: { en: 'Thai hot', th: 'เผ็ดแบบไทย' }, price: 0 },
    { id: 'fire', name: { en: 'Bangkok fire 🔥', th: 'เผ็ดสะใจ 🔥' }, price: 0 },
  ],
};
const CURRY_SIZE: OptionGroup = {
  id: 'size', name: { en: 'Size', th: 'ขนาด' }, type: 'single', required: true,
  choices: [{ id: 'regular', name: { en: 'Regular', th: 'ปกติ' }, price: 0 }, { id: 'large', name: { en: 'Large (to share)', th: 'ใหญ่ (ทานด้วยกัน)' }, price: 60 }],
};
const CURRY_ADD: OptionGroup = {
  id: 'add', name: { en: 'Add-ons', th: 'เพิ่ม' }, type: 'multi', required: false,
  choices: [
    { id: 'naan', name: { en: 'Garlic naan', th: 'นานกระเทียม' }, price: 49 },
    { id: 'rice', name: { en: 'Jasmine rice', th: 'ข้าวหอมมะลิ' }, price: 29 },
    { id: 'roti', name: { en: 'Flaky roti', th: 'โรตี' }, price: 39 },
  ],
};
const MAIN_ADD: OptionGroup = {
  id: 'add', name: { en: 'Add-ons', th: 'เพิ่ม' }, type: 'multi', required: false,
  choices: [
    { id: 'egg', name: { en: 'Crispy fried egg', th: 'ไข่ดาวกรอบ' }, price: 20 },
    { id: 'chicken', name: { en: 'Extra chicken', th: 'เพิ่มไก่' }, price: 49 },
    { id: 'cashew', name: { en: 'Roasted cashews', th: 'เม็ดมะม่วงคั่ว' }, price: 25 },
  ],
};
const DRINK_SIZE: OptionGroup = {
  id: 'size', name: { en: 'Size', th: 'ขนาด' }, type: 'single', required: true,
  choices: [{ id: 'regular', name: { en: 'Regular', th: 'ปกติ' }, price: 0 }, { id: 'large', name: { en: 'Large', th: 'ใหญ่' }, price: 30 }],
};
const TEA_ADD: OptionGroup = {
  id: 'add', name: { en: 'Extras', th: 'เพิ่มเติม' }, type: 'multi', required: false,
  choices: [
    { id: 'boba', name: { en: 'Brown-sugar boba', th: 'ไข่มุกน้ำตาลทรายแดง' }, price: 25 },
    { id: 'oat', name: { en: 'Oat milk', th: 'นมโอ๊ต' }, price: 20 },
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
  // Starters
  { id: 'larb-samosa', categoryId: 'starters', name: { en: 'Larb Samosa', th: 'ซาโมซ่าลาบไก่' }, desc: { en: 'Crisp pastry stuffed with spicy chicken larb, toasted rice and mint, with tamarind chutney.', th: 'แป้งกรอบสอดไส้ลาบไก่รสจัด ข้าวคั่ว ใบสะระแหน่ เสิร์ฟกับชัทนีย์มะขาม' }, price: 139, veg: false, spicy: 2, prepMin: 8, emoji: '🥟', color: '#F2C46D', popular: true },
  { id: 'tomyum-panipuri', categoryId: 'starters', name: { en: 'Tom Yum Pani Puri', th: 'ปานีปูรีต้มยำ' }, desc: { en: 'Six hollow puris with chickpeas, filled at the table with chilled tom yum broth.', th: 'ปูรีกรอบ 6 ลูก ไส้ถั่วลูกไก่ ราดน้ำต้มยำเย็นที่โต๊ะ' }, price: 149, veg: true, spicy: 2, prepMin: 6, emoji: '🫓', color: '#F0A86A' },
  { id: 'satay-tikka', categoryId: 'starters', name: { en: 'Chicken Tikka Satay', th: 'สะเต๊ะไก่ทิกก้า' }, desc: { en: 'Tandoor-marinated chicken skewers with peanut–mint chutney and cucumber ajad.', th: 'ไก่หมักเครื่องทันดูรีเสียบไม้ย่าง เสิร์ฟกับน้ำจิ้มถั่วมินต์และอาจาด' }, price: 169, veg: false, spicy: 1, prepMin: 12, emoji: '🍢', color: '#E58F5B', options: [SPICE] },
  { id: 'paneer-miang', categoryId: 'starters', name: { en: 'Paneer Miang Kham', th: 'เมี่ยงคำปานีร์' }, desc: { en: 'Betel-leaf wraps with crispy paneer, lime, ginger, shallot and coconut–jaggery sauce.', th: 'ใบชะพลูห่อปานีร์ทอดกรอบ มะนาว ขิง หอมแดง ราดน้ำเมี่ยงมะพร้าว' }, price: 139, veg: true, spicy: 1, prepMin: 7, emoji: '🥬', color: '#A9C27A' },
  { id: 'masala-tod-mun', categoryId: 'starters', name: { en: 'Masala Fish Cakes', th: 'ทอดมันปลามาซาลา' }, desc: { en: 'Red-curry fish cakes with garam masala and a cool cucumber raita.', th: 'ทอดมันปลาพริกแกงแดงผสมการัมมาซาลา เสิร์ฟกับไรต้าแตงกวา' }, price: 159, veg: false, spicy: 1, prepMin: 10, emoji: '🐟', color: '#E8B48A' },
  // Mains
  { id: 'pad-thai-makhani', categoryId: 'mains', name: { en: 'Pad Thai Makhani', th: 'ผัดไทยมาคานี' }, desc: { en: 'Rice noodles wok-tossed in buttery tomato makhani sauce with prawns, peanuts and bean sprouts.', th: 'เส้นจันท์ผัดซอสมาคานีมะเขือเทศเนยกับกุ้ง ถั่วลิสง และถั่วงอก' }, price: 229, veg: false, spicy: 1, prepMin: 12, emoji: '🍜', color: '#F0B35A', popular: true, options: [SPICE, MAIN_ADD] },
  { id: 'kaprao-biryani', categoryId: 'mains', name: { en: 'Kaprao Chicken Biryani', th: 'ข้าวบิรยานีไก่กะเพรา' }, desc: { en: 'Saffron basmati layered with holy-basil chicken, topped with a crispy fried egg.', th: 'ข้าวบาสมาติหญ้าฝรั่นอบกับไก่ผัดกะเพรา ท็อปไข่ดาวกรอบ' }, price: 249, veg: false, spicy: 2, prepMin: 15, emoji: '🍛', color: '#E9A23B', popular: true, options: [SPICE, MAIN_ADD] },
  { id: 'tandoori-gai-yang', categoryId: 'mains', name: { en: 'Tandoori Gai Yang', th: 'ไก่ย่างทันดูรี' }, desc: { en: 'Half chicken marinated Isaan-style in yogurt and spices, charcoal-grilled, with jaew and sticky rice.', th: 'ไก่ครึ่งตัวหมักโยเกิร์ตและเครื่องเทศสไตล์อีสาน ย่างเตาถ่าน เสิร์ฟน้ำจิ้มแจ่วและข้าวเหนียว' }, price: 279, veg: false, spicy: 1, prepMin: 20, emoji: '🍗', color: '#D9763F', options: [SPICE] },
  { id: 'tamarind-prawn-rice', categoryId: 'mains', name: { en: 'Tamarind Prawn Fried Rice', th: 'ข้าวผัดกุ้งมะขาม' }, desc: { en: 'Jasmine rice with prawns, curry leaves, mustard seed and a sweet tamarind glaze.', th: 'ข้าวหอมมะลิผัดกุ้ง ใบกะหรี่ เมล็ดมัสตาร์ด และซอสมะขามหวาน' }, price: 239, veg: false, spicy: 1, prepMin: 12, emoji: '🍤', color: '#EFA27A', options: [SPICE, MAIN_ADD] },
  { id: 'chole-see-ew', categoryId: 'mains', name: { en: 'Chole Pad See Ew', th: 'ผัดซีอิ๊วโชเล' }, desc: { en: 'Wide rice noodles, Chinese kale and spiced chickpea chole in sweet soy.', th: 'เส้นใหญ่ผัดคะน้ากับถั่วลูกไก่โชเลในซีอิ๊วหวาน' }, price: 199, veg: true, spicy: 1, prepMin: 10, emoji: '🥢', color: '#C9A56B', options: [SPICE] },
  // Curries
  { id: 'massaman-lamb', categoryId: 'curries', name: { en: 'Massaman Lamb Shank', th: 'แกงมัสมั่นขาแกะ' }, desc: { en: 'Slow-braised lamb shank in massaman curry with potato, cashews and star anise.', th: 'ขาแกะตุ๋นนุ่มในแกงมัสมั่น มันฝรั่ง เม็ดมะม่วงหิมพานต์ และโป๊ยกั๊ก' }, price: 389, veg: false, spicy: 1, prepMin: 15, emoji: '🍖', color: '#C8652F', popular: true, options: [SPICE, CURRY_SIZE, CURRY_ADD] },
  { id: 'green-curry-paneer', categoryId: 'curries', name: { en: 'Green Curry Paneer', th: 'แกงเขียวหวานปานีร์' }, desc: { en: 'House green curry paste, Thai eggplant, sweet basil and soft paneer.', th: 'แกงเขียวหวานพริกแกงสูตรร้าน มะเขือเปราะ โหระพา และปานีร์นุ่ม' }, price: 239, veg: true, spicy: 2, prepMin: 12, emoji: '🥘', color: '#8FAE5D', options: [SPICE, CURRY_SIZE, CURRY_ADD] },
  { id: 'butter-chicken-panang', categoryId: 'curries', name: { en: 'Butter Chicken Panang', th: 'แกงพะแนงไก่บัตเตอร์' }, desc: { en: 'Panang meets butter chicken: tandoori thigh, kaffir lime and cream.', th: 'พะแนงผสมบัตเตอร์ชิกเก้น ไก่ทันดูรี ใบมะกรูด และครีม' }, price: 269, veg: false, spicy: 1, prepMin: 12, emoji: '🍲', color: '#E07B3C', popular: true, options: [SPICE, CURRY_SIZE, CURRY_ADD] },
  { id: 'jungle-dal', categoryId: 'curries', name: { en: 'Jungle Dal', th: 'แกงป่าถั่วเลนทิล' }, desc: { en: 'Fiery gaeng pa–style yellow lentils with krachai, green peppercorn and young jackfruit.', th: 'ถั่วเลนทิลเหลืองปรุงแบบแกงป่า กระชาย พริกไทยอ่อน และขนุนอ่อน' }, price: 189, veg: true, spicy: 3, prepMin: 10, emoji: '🫕', color: '#E3B23C', options: [SPICE, CURRY_SIZE, CURRY_ADD] },
  { id: 'saffron-seafood-red', categoryId: 'curries', name: { en: 'Saffron Seafood Red Curry', th: 'แกงแดงซีฟู้ดหญ้าฝรั่น' }, desc: { en: 'Prawns, squid and sea bass in red curry with saffron, coconut and pineapple.', th: 'กุ้ง ปลาหมึก และปลากะพงในแกงแดงหญ้าฝรั่น กะทิ และสับปะรด' }, price: 349, veg: false, spicy: 2, prepMin: 15, emoji: '🦐', color: '#D4553A', options: [SPICE, CURRY_SIZE, CURRY_ADD] },
  // Drinks
  { id: 'thai-tea-chai', categoryId: 'drinks', name: { en: 'Thai Tea Masala Chai', th: 'ชาไทยมาซาลา' }, desc: { en: 'Iced Thai tea brewed with cardamom, ginger and clove.', th: 'ชาไทยเย็นต้มกับกระวาน ขิง และกานพลู' }, price: 89, veg: true, spicy: 0, prepMin: 3, emoji: '🧋', color: '#E89A5A', popular: true, options: [DRINK_SIZE, TEA_ADD] },
  { id: 'mango-lassi', categoryId: 'drinks', name: { en: 'Mango Lassi', th: 'ลัสซีมะม่วง' }, desc: { en: 'Nam dok mai mango blended with yogurt and a pinch of cardamom.', th: 'มะม่วงน้ำดอกไม้ปั่นกับโยเกิร์ต โรยกระวาน' }, price: 99, veg: true, spicy: 0, prepMin: 3, emoji: '🥭', color: '#F4BC4B', options: [DRINK_SIZE] },
  { id: 'lemongrass-soda', categoryId: 'drinks', name: { en: 'Lemongrass Lime Soda', th: 'โซดาตะไคร้มะนาว' }, desc: { en: 'Sparkling lemongrass, lime and a little palm sugar.', th: 'โซดาตะไคร้ มะนาว และน้ำตาลโตนดเล็กน้อย' }, price: 79, veg: true, spicy: 0, prepMin: 2, emoji: '🍋', color: '#D6D36A', options: [DRINK_SIZE] },
  { id: 'butterfly-rose', categoryId: 'drinks', name: { en: 'Butterfly Pea Rose Cooler', th: 'อัญชันกุหลาบโซดา' }, desc: { en: 'Blue butterfly-pea tea that turns pink when you add the rose-lime syrup.', th: 'ชาอัญชันสีฟ้าที่เปลี่ยนเป็นสีชมพูเมื่อเติมไซรัปกุหลาบมะนาว' }, price: 89, veg: true, spicy: 0, prepMin: 3, emoji: '🌸', color: '#9C8FD1', options: [DRINK_SIZE] },
  { id: 'saffron-coffee', categoryId: 'drinks', name: { en: 'Saffron Cardamom Coffee', th: 'กาแฟกระวานหญ้าฝรั่น' }, desc: { en: 'Thai robusta with saffron milk and cardamom.', th: 'กาแฟโรบัสต้าไทย นมหญ้าฝรั่น และกระวาน' }, price: 109, veg: true, spicy: 0, prepMin: 4, emoji: '☕', color: '#B07A4F', options: [TEMP, TEA_ADD] },
  // Desserts
  { id: 'mango-sticky-kulfi', categoryId: 'desserts', name: { en: 'Mango Sticky Rice Kulfi', th: 'กุลฟีข้าวเหนียวมะม่วง' }, desc: { en: 'Coconut sticky rice, ripe mango and pistachio kulfi.', th: 'ข้าวเหนียวมูน มะม่วงสุก และไอศกรีมกุลฟีพิสตาชิโอ' }, price: 149, veg: true, spicy: 0, prepMin: 5, emoji: '🍨', color: '#F3C55C', popular: true },
  { id: 'gulab-bua-loy', categoryId: 'desserts', name: { en: 'Gulab Jamun Bua Loy', th: 'บัวลอยกุหลาบจามุน' }, desc: { en: 'Warm gulab jamun in pandan coconut milk with toasted sesame.', th: 'กุหลาบจามุนอุ่นในกะทิใบเตย โรยงาคั่ว' }, price: 119, veg: true, spicy: 0, prepMin: 6, emoji: '🍡', color: '#E9A0A0' },
  { id: 'pandan-kheer', categoryId: 'desserts', name: { en: 'Pandan Coconut Kheer', th: 'ขีร์มะพร้าวใบเตย' }, desc: { en: 'Rice pudding with pandan, toasted coconut and palm sugar.', th: 'พุดดิ้งข้าวใบเตย มะพร้าวคั่ว และน้ำตาลมะพร้าว' }, price: 109, veg: true, spicy: 0, prepMin: 4, emoji: '🍮', color: '#A8C686' },
  { id: 'roti-sai-mai', categoryId: 'desserts', name: { en: 'Cardamom Roti Sai Mai', th: 'โรตีสายไหมกระวาน' }, desc: { en: 'Ayutthaya cotton-candy floss rolled in warm cardamom roti.', th: 'สายไหมอยุธยาม้วนในโรตีอุ่นกลิ่นกระวาน' }, price: 99, veg: true, spicy: 0, prepMin: 5, emoji: '🍬', color: '#EDB3C8' },
  { id: 'thai-tea-rasmalai', categoryId: 'desserts', name: { en: 'Thai Tea Rasmalai', th: 'รสมาลัยชาไทย' }, desc: { en: 'Soft cheese dumplings soaked in chilled Thai-tea milk.', th: 'ชีสบอลนุ่มแช่นมชาไทยเย็น' }, price: 129, veg: true, spicy: 0, prepMin: 4, emoji: '🍥', color: '#E3A46F' },
  // Combos
  { id: 'combo-solo-lunch', kind: 'combo', categoryId: null, name: { en: 'Solo Lunch Set', th: 'ชุดอิ่มคนเดียว' }, desc: { en: 'Kaprao Chicken Biryani + Mango Lassi + Gulab Jamun Bua Loy.', th: 'ข้าวบิรยานีไก่กะเพรา + ลัสซีมะม่วง + บัวลอยกุหลาบจามุน' }, price: 399, compareAt: 467, veg: false, spicy: 2, prepMin: 15, emoji: '🍱', color: '#E9A23B', comboItems: ['kaprao-biryani', 'mango-lassi', 'gulab-bua-loy'], options: [SPICE] },
  { id: 'combo-curry-night', kind: 'combo', categoryId: null, name: { en: 'Curry Night for Two', th: 'ชุดแกงสำหรับสองท่าน' }, desc: { en: 'Butter Chicken Panang + Green Curry Paneer + Larb Samosa + 2 Thai Tea Masala Chai.', th: 'พะแนงไก่บัตเตอร์ + แกงเขียวหวานปานีร์ + ซาโมซ่าลาบไก่ + ชาไทยมาซาลา 2 แก้ว' }, price: 699, compareAt: 825, veg: false, spicy: 1, prepMin: 15, emoji: '🍛', color: '#C8652F', popular: true, comboItems: ['butter-chicken-panang', 'green-curry-paneer', 'larb-samosa', 'thai-tea-chai', 'thai-tea-chai'], options: [SPICE] },
  { id: 'combo-veggie-feast', kind: 'combo', categoryId: null, name: { en: 'Veggie Feast', th: 'ชุดมังสวิรัติ' }, desc: { en: 'Paneer Miang Kham + Chole Pad See Ew + Jungle Dal + Butterfly Pea Rose Cooler.', th: 'เมี่ยงคำปานีร์ + ผัดซีอิ๊วโชเล + แกงป่าถั่วเลนทิล + อัญชันกุหลาบโซดา' }, price: 499, compareAt: 616, veg: true, spicy: 2, prepMin: 12, emoji: '🥗', color: '#8FAE5D', comboItems: ['paneer-miang', 'chole-see-ew', 'jungle-dal', 'butterfly-rose'], options: [SPICE] },
];

export const MENU: MenuItem[] = DEFS.map((d, i) => ({
  kind: 'item', options: [], comboItems: [], popular: false, ...d, available: true, hidden: false, sort: i + 1,
}));
