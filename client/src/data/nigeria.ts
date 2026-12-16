import type { DayCode } from '../types/ijobconnect';

export interface SkillDefinition {
  id: string;
  trade: string;
  nameEn: string;
  namePcm: string;
  synonyms: string[];
}

export const DAYS_OF_WEEK: {
  code: DayCode;
  shortEn: string;
  shortPcm: string;
  labelEn: string;
  labelPcm: string;
}[] = [
  { code: 'Mon', shortEn: 'M', shortPcm: 'M', labelEn: 'Monday', labelPcm: 'Monday' },
  { code: 'Tue', shortEn: 'T', shortPcm: 'T', labelEn: 'Tuesday', labelPcm: 'Tuesday' },
  { code: 'Wed', shortEn: 'W', shortPcm: 'W', labelEn: 'Wednesday', labelPcm: 'Wednesday' },
  { code: 'Thu', shortEn: 'T', shortPcm: 'T', labelEn: 'Thursday', labelPcm: 'Thursday' },
  { code: 'Fri', shortEn: 'F', shortPcm: 'F', labelEn: 'Friday', labelPcm: 'Friday' },
  { code: 'Sat', shortEn: 'S', shortPcm: 'S', labelEn: 'Saturday', labelPcm: 'Saturday' },
  { code: 'Sun', shortEn: 'S', shortPcm: 'S', labelEn: 'Sunday', labelPcm: 'Sunday' },
];

export const SKILLS_TAXONOMY: SkillDefinition[] = [
  // Construction & Masonry
  { id: 'bricklaying', trade: 'Construction & Masonry', nameEn: 'Bricklaying', namePcm: 'Lay block', synonyms: ['mason', 'block laying', 'bricklayer'] },
  { id: 'block_work', trade: 'Construction & Masonry', nameEn: 'Block work & plastering', namePcm: 'Plaster wall', synonyms: ['plaster', 'cement', 'mortar', 'rendering'] },
  { id: 'concrete_mixing', trade: 'Construction & Masonry', nameEn: 'Concrete mixing & casting', namePcm: 'Mix concrete', synonyms: ['decking', 'cast', 'lintel'] },
  { id: 'iron_bending', trade: 'Construction & Masonry', nameEn: 'Iron bending & reinforcement', namePcm: 'Bend iron', synonyms: ['rebar', 'steel bender', 'rod'] },
  { id: 'scaffolding', trade: 'Construction & Masonry', nameEn: 'Scaffolding setup', namePcm: 'Build scaffold', synonyms: ['scaffold', 'bamboo', 'platform'] },
  { id: 'interlocking_paving', trade: 'Construction & Masonry', nameEn: 'Interlocking & stone paving', namePcm: 'Lay interlock', synonyms: ['paver', 'compound floor', 'kerb'] },
  { id: 'borehole_digging', trade: 'Construction & Masonry', nameEn: 'Well & soakaway digging', namePcm: 'Dig well or pit', synonyms: ['digging', 'trench', 'soakaway', 'excavation'] },
  { id: 'demolition', trade: 'Construction & Masonry', nameEn: 'Demolition & site clearing', namePcm: 'Break wall & clear site', synonyms: ['rubble', 'clearing', 'breaker'] },

  // Painting, POP & Finishing
  { id: 'painting', trade: 'Painting, POP & Finishing', nameEn: 'Interior & exterior painting', namePcm: 'Paint house', synonyms: ['paint', 'emulsion', 'gloss', 'painter'] },
  { id: 'screeding', trade: 'Painting, POP & Finishing', nameEn: 'Wall screeding & putty', namePcm: 'Screed wall', synonyms: ['putty', 'smooth wall', 'skimming'] },
  { id: 'pop_ceiling', trade: 'Painting, POP & Finishing', nameEn: 'POP ceiling & cornice', namePcm: 'Do POP ceiling', synonyms: ['pop', 'gypsum', 'pvc ceiling'] },
  { id: 'tiling', trade: 'Painting, POP & Finishing', nameEn: 'Floor & wall tiling', namePcm: 'Lay tiles', synonyms: ['tiles', 'ceramic', 'marble', 'granite'] },
  { id: 'wallpaper_decor', trade: 'Painting, POP & Finishing', nameEn: 'Wallpaper & wall panels', namePcm: 'Put wallpaper', synonyms: ['3d panel', 'wall sticker', 'decor'] },

  // Carpentry, Roofing & Furniture
  { id: 'carpentry', trade: 'Carpentry, Roofing & Furniture', nameEn: 'Carpentry & woodwork', namePcm: 'Carpenter work', synonyms: ['wood', 'doors', 'furniture'] },
  { id: 'roofing_formwork', trade: 'Carpentry, Roofing & Furniture', nameEn: 'Roofing & decking formwork', namePcm: 'Roof & board work', synonyms: ['formwork', 'roofing', 'zinc', 'gerard'] },
  { id: 'cabinet_making', trade: 'Carpentry, Roofing & Furniture', nameEn: 'Cabinet & wardrobe fitting', namePcm: 'Make cabinet & wardrobe', synonyms: ['kitchen cabinet', 'shelf', 'joinery'] },
  { id: 'upholstery', trade: 'Carpentry, Roofing & Furniture', nameEn: 'Furniture upholstery & cushion repair', namePcm: 'Cushion & sofa work', synonyms: ['sofa', 'chair', 'foam', 'leather'] },
  { id: 'aluminum_glass', trade: 'Carpentry, Roofing & Furniture', nameEn: 'Aluminium windows & glass fitting', namePcm: 'Aluminium & glass work', synonyms: ['casement', 'sliding window', 'glass'] },

  // Plumbing & Water
  { id: 'plumbing', trade: 'Plumbing & Water', nameEn: 'Plumbing & pipe fitting', namePcm: 'Plumber work', synonyms: ['pipes', 'tap', 'toilet', 'sink'] },
  { id: 'water_tank_pump', trade: 'Plumbing & Water', nameEn: 'Water tank & pumping machine setup', namePcm: 'Tank & water pump', synonyms: ['sumo', 'gp tank', 'stanchion', 'borehole pump'] },
  { id: 'septic_drainage', trade: 'Plumbing & Water', nameEn: 'Drainage & soakaway clearing', namePcm: 'Clear gutter & soakaway', synonyms: ['blocked pipe', 'septic', 'gutter'] },

  // Electrical, Solar & Cooling
  { id: 'electrical', trade: 'Electrical, Solar & Cooling', nameEn: 'Electrical wiring & fittings', namePcm: 'Light & wire work', synonyms: ['wiring', 'sockets', 'changeover', 'electrician'] },
  { id: 'solar_inverter', trade: 'Electrical, Solar & Cooling', nameEn: 'Solar panel & inverter setup', namePcm: 'Solar & inverter work', synonyms: ['solar', 'inverter', 'battery', 'lithium'] },
  { id: 'ac_fridge_repair', trade: 'Electrical, Solar & Cooling', nameEn: 'AC & refrigerator servicing', namePcm: 'AC & fridge repair', synonyms: ['air conditioner', 'freezer', 'gas refill'] },
  { id: 'generator_repair', trade: 'Electrical, Solar & Cooling', nameEn: 'Generator servicing & repair', namePcm: 'Repair gen', synonyms: ['i better pass my neighbor', 'sumec', 'gen mechanic'] },
  { id: 'cctv_dstv', trade: 'Electrical, Solar & Cooling', nameEn: 'CCTV, satellite dish & decoder setup', namePcm: 'CCTV & DSTV setup', synonyms: ['dish', 'camera', 'gotv', 'starlink'] },

  // Metalwork & Welding
  { id: 'welding', trade: 'Metalwork & Welding', nameEn: 'Welding & iron gate fabrication', namePcm: 'Welder work', synonyms: ['welder', 'gate', 'arc welding', 'metal'] },
  { id: 'burglar_proof', trade: 'Metalwork & Welding', nameEn: 'Burglar proof & railing installation', namePcm: 'Put burglar proof', synonyms: ['iron bar', 'handrail', 'protector'] },

  // Auto & Mechanical Repairs
  { id: 'auto_mechanic', trade: 'Auto & Mechanical Repairs', nameEn: 'Motor mechanic & vehicle repair', namePcm: 'Car mechanic', synonyms: ['engine', 'brake', 'car repair'] },
  { id: 'auto_electrician', trade: 'Auto & Mechanical Repairs', nameEn: 'Auto electrician (rewiring)', namePcm: 'Rewire motor', synonyms: ['car battery', 'alternator', 'rewire'] },
  { id: 'panel_beating', trade: 'Auto & Mechanical Repairs', nameEn: 'Panel beating & spray painting', namePcm: 'Panel beater & spray', synonyms: ['car body', 'dent', 'oven spray'] },
  { id: 'vulcanizer', trade: 'Auto & Mechanical Repairs', nameEn: 'Tyre repair & vulcanizing', namePcm: 'Vulcanizer work', synonyms: ['tyre', 'wheel', 'tube', 'patch'] },
  { id: 'okada_keke_repair', trade: 'Auto & Mechanical Repairs', nameEn: 'Motorcycle & Keke Napep repair', namePcm: 'Repair bike & Keke', synonyms: ['okada', 'tricycle', 'bike mechanic'] },

  // Domestic & Caregiving
  { id: 'house_help', trade: 'Domestic & Caregiving', nameEn: 'Housekeeping & domestic help', namePcm: 'House help', synonyms: ['maid', 'chores', 'home keeper'] },
  { id: 'cleaning', trade: 'Domestic & Caregiving', nameEn: 'Post-build & compound cleaning', namePcm: 'Wash & clean house', synonyms: ['sweeping', 'washing', 'compound', 'fumigation'] },
  { id: 'laundry_ironing', trade: 'Domestic & Caregiving', nameEn: 'Laundry, washing & ironing', namePcm: 'Wash & iron clothes', synonyms: ['dry cleaning', 'press clothes', 'washman'] },
  { id: 'cooking_catering', trade: 'Domestic & Caregiving', nameEn: 'Home cooking & event catering', namePcm: 'Cook & cater', synonyms: ['chef', 'pot of soup', 'party food'] },
  { id: 'nanny_childcare', trade: 'Domestic & Caregiving', nameEn: 'Nanny & childcare support', namePcm: 'Look after pikin', synonyms: ['babysitter', 'childcare', 'school run'] },
  { id: 'elderly_care', trade: 'Domestic & Caregiving', nameEn: 'Elderly care & home assistance', namePcm: 'Care for mama or papa', synonyms: ['caregiver', 'senior care', 'home attendant'] },

  // Logistics, Driving & Manual Labour
  { id: 'loading', trade: 'Logistics, Driving & Manual Labour', nameEn: 'Loading, offloading & general labour', namePcm: 'Carry load / helper', synonyms: ['offload', 'cement bags', 'labourer'] },
  { id: 'truck_moving', trade: 'Logistics, Driving & Manual Labour', nameEn: 'Packing & house/office moving', namePcm: 'Pack & move load', synonyms: ['relocation', 'movers', 'haulage'] },
  { id: 'dispatch_rider', trade: 'Logistics, Driving & Manual Labour', nameEn: 'Dispatch riding & parcel delivery', namePcm: 'Dispatch rider', synonyms: ['delivery', 'courier', 'waybill'] },
  { id: 'driver', trade: 'Logistics, Driving & Manual Labour', nameEn: 'Personal or commercial driving', namePcm: 'Driver', synonyms: ['chauffeur', 'van driver', 'bus'] },
  { id: 'warehouse_helper', trade: 'Logistics, Driving & Manual Labour', nameEn: 'Storekeeping & market offloading', namePcm: 'Store & market helper', synonyms: ['barrow', 'store helper', 'stacking'] },

  // Agriculture & Gardening
  { id: 'gardening_landscaping', trade: 'Agriculture & Gardening', nameEn: 'Gardening, grass cutting & landscaping', namePcm: 'Cut grass & garden', synonyms: ['lawn', 'mower', 'flowers', 'compound grass'] },
  { id: 'farm_labour', trade: 'Agriculture & Gardening', nameEn: 'Farm clearing, planting & harvesting', namePcm: 'Farm work', synonyms: ['weeding', 'cassava', 'yam', 'machete'] },
  { id: 'poultry_livestock', trade: 'Agriculture & Gardening', nameEn: 'Poultry, fish & livestock care', namePcm: 'Poultry & animal care', synonyms: ['catfish', 'broiler', 'goat', 'pig'] },
  { id: 'tree_trimming', trade: 'Agriculture & Gardening', nameEn: 'Tree cutting & bush clearing', namePcm: 'Cut tree & clear bush', synonyms: ['chainsaw', 'palm tree', 'stump'] },

  // Fashion, Beauty & Personal Services
  { id: 'tailoring', trade: 'Fashion, Beauty & Personal Services', nameEn: 'Tailoring & garment sewing', namePcm: 'Tailor work', synonyms: ['fashion designer', 'ankara', 'senator', 'sewing'] },
  { id: 'fashion_alterations', trade: 'Fashion, Beauty & Personal Services', nameEn: 'Clothes mending & alterations', namePcm: 'Mend & adjust cloth', synonyms: ['zip', 'hem', 'obioma'] },
  { id: 'hair_braiding', trade: 'Fashion, Beauty & Personal Services', nameEn: 'Hairdressing, braiding & weaving', namePcm: 'Make hair & braid', synonyms: ['stylist', 'locs', 'wig', 'salon'] },
  { id: 'barbing', trade: 'Fashion, Beauty & Personal Services', nameEn: 'Barbing & grooming', namePcm: 'Barber work', synonyms: ['haircut', 'clipper', 'shave'] },
  { id: 'cobbler_shoe_repair', trade: 'Fashion, Beauty & Personal Services', nameEn: 'Shoe making & cobbler repair', namePcm: 'Repair shoe & bag', synonyms: ['leather', 'sandal', 'bag zip'] },

  // Food, Events & Services
  { id: 'event_steward', trade: 'Food, Events & Services', nameEn: 'Event serving, ushering & canopy setup', namePcm: 'Event server & canopy', synonyms: ['waiter', 'chair rental', 'party setup'] },
  { id: 'dishwashing_kitchen', trade: 'Food, Events & Services', nameEn: 'Kitchen assistant & dishwashing', namePcm: 'Kitchen helper & wash plate', synonyms: ['buka', 'restaurant helper', 'pots'] },
  { id: 'butcher_fish_prep', trade: 'Food, Events & Services', nameEn: 'Meat & fish cutting / prep', namePcm: 'Butcher & fish prep', synonyms: ['abattoir', 'smoke fish', 'chicken dressing'] },
  { id: 'baker_pastry', trade: 'Food, Events & Services', nameEn: 'Baking, bread & small chops prep', namePcm: 'Bake bread & small chops', synonyms: ['meat pie', 'puff puff', 'oven'] },

  // Security, Errands & Tech Support
  { id: 'gate_security', trade: 'Security, Errands & Tech Support', nameEn: 'Gatekeeping & security watch', namePcm: 'Gate & security guard', synonyms: ['maiguard', 'watchman', 'night guard'] },
  { id: 'errand_runner', trade: 'Security, Errands & Tech Support', nameEn: 'Market shopping & local errands', namePcm: 'Run errands & market', synonyms: ['pickup', 'shopping', 'queue'] },
  { id: 'phone_computer_repair', trade: 'Security, Errands & Tech Support', nameEn: 'Phone & laptop basic repair', namePcm: 'Repair phone & laptop', synonyms: ['screen', 'charging port', 'software'] },
  { id: 'printing_photocopy', trade: 'Security, Errands & Tech Support', nameEn: 'Banner mounting & print assistant', namePcm: 'Banner & print helper', synonyms: ['flex banner', 'signboard', 'flyers'] },
];

export interface NigeriaLocation {
  name: string;
  state: string;
  lat: number;
  lng: number;
  areas: string[];
  featuredOnMap?: boolean;
}

export const NIGERIA_STATES: string[] = [
  'Abia',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'FCT Abuja',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Lagos',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
];

/**
 * Cities and intra-city areas/locations across all 36 states + FCT Abuja.
 */
export const NIGERIA_LOCATIONS: NigeriaLocation[] = [
  // Abia
  {
    name: 'Umuahia',
    state: 'Abia',
    lat: 5.5250,
    lng: 7.4922,
    areas: ['Isi Gate', 'World Bank Housing', 'Ubakala', 'Agbama', 'Amuzukwu', 'Ohokobe', 'Low Cost Housing', 'Mission Hill'],
  },
  {
    name: 'Aba',
    state: 'Abia',
    lat: 5.1066,
    lng: 7.3667,
    areas: ['Ariaria', 'Asa Road', 'Ogbor Hill', 'Faulks Road', 'Osisioma', 'Ngwa Road', 'Abayi', 'Eziama', 'Brass Junction'],
  },
  {
    name: 'Ohafia',
    state: 'Abia',
    lat: 5.6145,
    lng: 7.8364,
    areas: ['Ebem', 'Amaekpu', 'Elu', 'Asaga', 'Nkporo'],
  },

  // Adamawa
  {
    name: 'Yola',
    state: 'Adamawa',
    lat: 9.2035,
    lng: 12.4954,
    featuredOnMap: true,
    areas: ['Jimeta', 'Yola Town', 'Dougirei', 'Karewa', 'Bekaji', 'Jambutu', 'Luggere', 'Damilu', 'Nassarawo'],
  },
  {
    name: 'Mubi',
    state: 'Adamawa',
    lat: 10.2686,
    lng: 13.2670,
    areas: ['Lokuwa', 'Sabon Layi', 'Kolere', 'Wuro Patuji', 'Gipalma'],
  },

  // Akwa Ibom
  {
    name: 'Uyo',
    state: 'Akwa Ibom',
    lat: 5.0377,
    lng: 7.9128,
    featuredOnMap: true,
    areas: ['Ibom Plaza', 'Ewet Housing', 'Shelter Afrique', 'Oron Road', 'Ikot Ekpene Road', 'Abak Road', 'Nwaniba', 'Itam', 'Osongama'],
  },
  {
    name: 'Eket',
    state: 'Akwa Ibom',
    lat: 4.6467,
    lng: 7.9261,
    areas: ['Eket Main Town', 'Marina Road', 'Grace Bill', 'Afaha Ukwa', 'Ikot Ibiok', 'Ibeno Road'],
  },
  {
    name: 'Ikot Ekpene',
    state: 'Akwa Ibom',
    lat: 5.1819,
    lng: 7.7148,
    areas: ['Aba Road', 'Abiakpo', 'Umuahia Road', 'Chubb Road', 'GRA Ikot Ekpene'],
  },

  // Anambra
  {
    name: 'Awka',
    state: 'Anambra',
    lat: 6.2105,
    lng: 7.0723,
    areas: ['Aroma Junction', 'Ifite Awka', 'Unizik Temp Site', 'Amawbia', 'Okpuno', 'Udoka Housing', 'Regina Caeli', 'Nibo'],
  },
  {
    name: 'Onitsha',
    state: 'Anambra',
    lat: 6.1498,
    lng: 6.7857,
    areas: ['Upper Iweka', 'Main Market', 'Fegge', 'GRA Onitsha', 'Odoakpu', 'Woliwo', 'Nkpor', 'Obosi', '3-3 Housing'],
  },
  {
    name: 'Nnewi',
    state: 'Anambra',
    lat: 6.0199,
    lng: 6.9172,
    areas: ['Nkwo Nnewi', 'Otolo', 'Uruagu', 'Umudim', 'Nnewichi', 'Okpuno Egbu'],
  },

  // Bauchi
  {
    name: 'Bauchi',
    state: 'Bauchi',
    lat: 10.3158,
    lng: 9.8442,
    featuredOnMap: true,
    areas: ['Wunti', 'Muda Lawal', 'Yelwa', 'GRA Bauchi', 'Fadaman Mada', 'Gwallameji', 'Ibrahim Bako', 'Kobi Street'],
  },
  {
    name: 'Azare',
    state: 'Bauchi',
    lat: 11.6748,
    lng: 10.1907,
    areas: ['Kofar Fada', 'Matsango', 'Sabon Layi', 'GRA Azare'],
  },

  // Bayelsa
  {
    name: 'Yenagoa',
    state: 'Bayelsa',
    lat: 4.9267,
    lng: 6.2676,
    areas: ['Kpansia', 'Biogbolo', 'Opolo', 'Ekeki', 'Swali', 'Amarata', 'Tombia', 'Agudama-Epie', 'Azikoro'],
  },

  // Benue
  {
    name: 'Makurdi',
    state: 'Benue',
    lat: 7.7322,
    lng: 8.5391,
    featuredOnMap: true,
    areas: ['Wurukum', 'High Level', 'Modern Market', 'North Bank', 'Wadata', 'New GRA', 'Kanshio', 'Fiidi'],
  },
  {
    name: 'Gboko',
    state: 'Benue',
    lat: 7.3228,
    lng: 9.0038,
    areas: ['Gboko Central', 'GRA Gboko', 'Adekaa', 'Mkar', 'Yandev'],
  },
  {
    name: 'Otukpo',
    state: 'Benue',
    lat: 7.1930,
    lng: 8.1333,
    areas: ['Otukpo Central', 'GRA Otukpo', 'Sabon Gari', 'Upu Road', 'Ewulo'],
  },

  // Borno
  {
    name: 'Maiduguri',
    state: 'Borno',
    lat: 11.8311,
    lng: 13.1510,
    featuredOnMap: true,
    areas: ['Post Office', 'GRA Maiduguri', 'Custom Area', 'Bulumkutu', 'Gwange', 'Mairi', 'Monday Market', 'Pompomari'],
  },

  // Cross River
  {
    name: 'Calabar',
    state: 'Cross River',
    lat: 4.9757,
    lng: 8.3417,
    featuredOnMap: true,
    areas: ['Marian Road', 'Watt Market', 'State Housing', 'Ekorinim', '8 Miles', 'Ikot Ansa', 'Calabar South', 'Parliamentary'],
  },
  {
    name: 'Ikom',
    state: 'Cross River',
    lat: 5.9624,
    lng: 8.7082,
    areas: ['Four Corners', 'Okundi', 'Abakpa Ikom', 'GRA Ikom'],
  },

  // Delta
  {
    name: 'Asaba',
    state: 'Delta',
    lat: 6.2059,
    lng: 6.6959,
    areas: ['Nnebisi Road', 'Okpanam Road', 'Summit Junction', 'GRA Core Area', 'Cable Point', 'Koka Junction', 'Asaba West End', 'Bonsaac'],
  },
  {
    name: 'Warri',
    state: 'Delta',
    lat: 5.5544,
    lng: 5.7932,
    featuredOnMap: true,
    areas: ['Effurun', 'Airport Road', 'PTI Road', 'Jakpa Road', 'Enerhen', 'Udu', 'Okumagba Layout', 'Ekpan', 'Osubi'],
  },
  {
    name: 'Ughelli',
    state: 'Delta',
    lat: 5.4896,
    lng: 6.0041,
    areas: ['Otovwodo', 'Isoko Road', 'Ekuigbo', 'Agbarha', 'Afiesere'],
  },

  // Ebonyi
  {
    name: 'Abakaliki',
    state: 'Ebonyi',
    lat: 6.3249,
    lng: 7.1133,
    featuredOnMap: true,
    areas: [
      'Abakpa / Central Market',
      'Presco Junction',
      'Kpirikpiri',
      'Mile 50',
      'Ezza Road',
      'Gunning Road',
      'Nkaliki',
      'Azuiyiokwu',
      'CAS Campus / Udensi',
      'Onueke Road',
    ],
  },
  {
    name: 'Afikpo',
    state: 'Ebonyi',
    lat: 5.8926,
    lng: 7.9353,
    areas: ['Eke Market Afikpo', 'Ndibe', 'Amasiri', 'Unwana', 'Ukpa', 'Ozizza'],
  },

  // Edo
  {
    name: 'Benin City',
    state: 'Edo',
    lat: 6.3350,
    lng: 5.6037,
    featuredOnMap: true,
    areas: ['Ring Road', 'Ugbowo', 'GRA Benin', 'Uselu', 'Sapele Road', 'Akpakpava', 'New Benin', 'Aduwawa', 'Ekenwan', 'Ikpoba Hill'],
  },
  {
    name: 'Auchi',
    state: 'Edo',
    lat: 7.0676,
    lng: 6.2636,
    areas: ['Jattu', 'Igbei', 'Auchi Polytechnic Gate', 'Iyekhei', 'Aibotse'],
  },

  // Ekiti
  {
    name: 'Ado-Ekiti',
    state: 'Ekiti',
    lat: 7.6211,
    lng: 5.2214,
    areas: ['Fajuyi Park', 'Basiri', 'Adebayo', 'Okesha', 'Ajilosun', 'Iworoko Road', 'Dalimore', 'Oke-Ila'],
  },
  {
    name: 'Ikere-Ekiti',
    state: 'Ekiti',
    lat: 7.4975,
    lng: 5.2304,
    areas: ['Odo-Oja', 'Afao Road', 'Uro', 'Oke-Osun'],
  },

  // Enugu
  {
    name: 'Enugu',
    state: 'Enugu',
    lat: 6.4584,
    lng: 7.5464,
    featuredOnMap: true,
    areas: ['New Haven', 'Independence Layout', 'GRA Enugu', 'Ogbete', 'Abakpa Nike', 'Emene', 'Uwani', 'Achara Layout', 'Trans-Ekulu', 'Coal Camp'],
  },
  {
    name: 'Nsukka',
    state: 'Enugu',
    lat: 6.8567,
    lng: 7.3958,
    areas: ['Ogige Market', 'UNN / Onuiyi', 'Odenigbo', 'Opi', 'Ibagwa Road', 'Obukpa'],
  },

  // FCT Abuja
  {
    name: 'Abuja Central & Wuse',
    state: 'FCT Abuja',
    lat: 9.0765,
    lng: 7.4820,
    featuredOnMap: true,
    areas: ['Wuse II', 'Wuse Zone 1–7', 'Maitama', 'Central Business District', 'Utako', 'Jabi', 'Wuye', 'Katampe'],
  },
  {
    name: 'Garki & Apo',
    state: 'FCT Abuja',
    lat: 9.0289,
    lng: 7.4934,
    areas: ['Garki Area 1–11', 'Apo Resettlement', 'Apo Mechanic', 'Asokoro', 'Gudu', 'Durumi', 'Lokogoma', 'Galadimawa'],
  },
  {
    name: 'Gwarinpa & Kubwa',
    state: 'FCT Abuja',
    lat: 9.1108,
    lng: 7.3991,
    areas: ['Gwarinpa', 'Kubwa', 'Life Camp', 'Dawaki', 'Kado', 'Lugbe', 'Karu / Nyanya', 'Bwari', 'Dutse Alhaji'],
  },

  // Gombe
  {
    name: 'Gombe',
    state: 'Gombe',
    lat: 10.2897,
    lng: 11.1673,
    areas: ['Gombe Main Market', 'GRA Gombe', 'Pantami', 'Tudun Wada', 'Jekadafari', 'Federal Low Cost', 'Herwagana'],
  },

  // Imo
  {
    name: 'Owerri',
    state: 'Imo',
    lat: 5.4840,
    lng: 7.0351,
    featuredOnMap: true,
    areas: ['Wetheral Road', 'New Owerri', 'Ikenegbu', 'World Bank', 'Aladinma', 'Douglas Road', 'Orji', 'Amakohia', 'Egbu', 'Nekede'],
  },
  {
    name: 'Orlu',
    state: 'Imo',
    lat: 5.7957,
    lng: 7.0351,
    areas: ['Orlu Central', 'Mgbidi Road', 'Amaifeke', 'Ihioma', 'Owerri-Ebeiri'],
  },

  // Jigawa
  {
    name: 'Dutse',
    state: 'Jigawa',
    lat: 11.7562,
    lng: 9.3389,
    areas: ['Dutse Ultra Modern Market', 'Takur', 'Gida Dubu', 'Dan Masara', 'Yadi', 'FUD Area'],
  },

  // Kaduna
  {
    name: 'Kaduna',
    state: 'Kaduna',
    lat: 10.5105,
    lng: 7.4165,
    featuredOnMap: true,
    areas: ['Barnawa', 'Kawo', 'Sabon Tasha', 'Tudun Wada', 'Ungwan Rimi', 'Malali', 'Kakuri', 'Narayi', 'Rigasa', 'Central Market'],
  },
  {
    name: 'Zaria',
    state: 'Kaduna',
    lat: 11.0855,
    lng: 7.7199,
    areas: ['Samaru', 'Sabon Gari', 'Tudun Wada Zaria', 'Zaria City', 'GRA Zaria', 'Kwangila'],
  },

  // Kano
  {
    name: 'Kano',
    state: 'Kano',
    lat: 12.0022,
    lng: 8.5920,
    featuredOnMap: true,
    areas: ['Sabon Gari', 'Nassarawa GRA', 'Fagge', 'Kofar Mata', 'Tarauni', 'Dala', 'Gwale', 'Bompai', 'Hotoro', 'Ungogo'],
  },

  // Katsina
  {
    name: 'Katsina',
    state: 'Katsina',
    lat: 12.9816,
    lng: 7.6223,
    areas: ['Katsina Central', 'GRA Katsina', 'Kofar Kaura', 'Kofar Marusa', 'Dutsinma Road', 'Batagarawa'],
  },

  // Kebbi
  {
    name: 'Birnin Kebbi',
    state: 'Kebbi',
    lat: 12.4539,
    lng: 4.1975,
    areas: ['Ahmadu Bello Way', 'Badariya', 'Gesse Phase 1–2', 'Tudun Wada', 'GRA Birnin Kebbi'],
  },

  // Kogi
  {
    name: 'Lokoja',
    state: 'Kogi',
    lat: 7.8023,
    lng: 6.7333,
    featuredOnMap: true,
    areas: ['Ganaja', 'Lokongoma', 'Adankolo', 'Felele', 'Kabawa', 'GRA Lokoja', 'Nataco', 'Zango'],
  },
  {
    name: 'Okene',
    state: 'Kogi',
    lat: 7.5512,
    lng: 6.2359,
    areas: ['Okene Central', 'Idare', 'Obehira', 'Upogoro'],
  },

  // Kwara
  {
    name: 'Ilorin',
    state: 'Kwara',
    lat: 8.4799,
    lng: 4.5418,
    featuredOnMap: true,
    areas: ['Tanke', 'GRA Ilorin', 'Taiwo Road', 'Challenge', 'Sabo Oke', 'Adewole', 'Fate', 'Oja Oba', 'Gaa Akanbi', 'Kulende'],
  },

  // Lagos
  {
    name: 'Ikeja',
    state: 'Lagos',
    lat: 6.6018,
    lng: 3.3515,
    featuredOnMap: true,
    areas: ['Alausa', 'Allen Avenue', 'Opebi', 'Computer Village', 'Ikeja GRA', 'Ogba', 'Oregun', 'Maryland', 'Agidingbi', 'Ojodu Berger'],
  },
  {
    name: 'Lekki & Victoria Island',
    state: 'Lagos',
    lat: 6.4474,
    lng: 3.4756,
    areas: ['Lekki Phase 1', 'Victoria Island', 'Ikoyi', 'Ajah', 'Ikate', 'Chevron', 'Oniru', 'Jakande', 'Sangotedo'],
  },
  {
    name: 'Surulere & Yaba',
    state: 'Lagos',
    lat: 6.5059,
    lng: 3.3592,
    areas: ['Surulere', 'Yaba', 'Bode Thomas', 'Ojuelegba', 'Akoka', 'Ebute Metta', 'Aguda', 'Mushin', 'Oshodi', 'Gbagada'],
  },
  {
    name: 'Alimosho & Agege',
    state: 'Lagos',
    lat: 6.6152,
    lng: 3.2982,
    areas: ['Egbeda', 'Ikotun', 'Idimu', 'Iyana Ipaja', 'Agege', 'Abule Egba', 'Dopemu', 'Ayobo'],
  },
  {
    name: 'Festac, Ojo & Badagry',
    state: 'Lagos',
    lat: 6.4659,
    lng: 3.2799,
    areas: ['Festac Town', 'Amuwo-Odofin', 'Mile 2', 'Ojo', 'Alaba International', 'Satellite Town', 'Badagry', 'Okokomaiko'],
  },
  {
    name: 'Ikorodu',
    state: 'Lagos',
    lat: 6.6194,
    lng: 3.5105,
    areas: ['Ikorodu Garage', 'Agric', 'Igbogbo', 'Ebute Ikorodu', 'Odogunyan', 'Itamaga', 'Owode Onirin'],
  },

  // Nasarawa
  {
    name: 'Lafia',
    state: 'Nasarawa',
    lat: 8.4939,
    lng: 8.5153,
    areas: ['Lafia Central', 'Tudun Gwandara', 'Shabu', 'GRA Lafia', 'Doma Road', 'Millionaires Quarters'],
  },
  {
    name: 'Karu & Keffi',
    state: 'Nasarawa',
    lat: 9.0273,
    lng: 7.6033,
    areas: ['Mararaba', 'Masaka', 'New Nyanya', 'Ado', 'One Man Village', 'Keffi Town'],
  },

  // Niger
  {
    name: 'Minna',
    state: 'Niger',
    lat: 9.5836,
    lng: 6.5463,
    areas: ['Bosso', 'Chanchaga', 'Tunga', 'Mobil', 'Maitumbi', 'GRA Minna', 'Kpakungu', 'Sauka Kahuta'],
  },
  {
    name: 'Suleja',
    state: 'Niger',
    lat: 9.1806,
    lng: 7.1794,
    areas: ['Suleja Central', 'Madalla', 'Kwamba', 'Maje', 'Dawaki Suleja'],
  },

  // Ogun
  {
    name: 'Abeokuta',
    state: 'Ogun',
    lat: 7.1475,
    lng: 3.3619,
    areas: ['Panseke', 'Oke-Ilewo', 'Kuto', 'Lafenwa', 'Obantoko', 'Itoku', 'Adatan', 'Camp', 'Asero'],
  },
  {
    name: 'Sango Ota & Mowe',
    state: 'Ogun',
    lat: 6.7077,
    lng: 3.2377,
    areas: ['Sango Ota', 'Ijoko', 'Ifo', 'Mowe', 'Ibafo', 'Arepo', 'Magboro', 'Agbara'],
  },

  // Ondo
  {
    name: 'Akure',
    state: 'Ondo',
    lat: 7.2571,
    lng: 5.2058,
    areas: ['Oba Adesida Road', 'Alagbaka', 'Ijapo Estate', 'Oke-Aro', 'Arakale', 'Oda Road', 'FUTA / South Gate', 'Fanibi'],
  },
  {
    name: 'Ondo Town',
    state: 'Ondo',
    lat: 7.0932,
    lng: 4.8353,
    areas: ['Yaba Ondo', 'Sabo', 'Brigadier Ademulegun', 'Oke-Odunwo'],
  },

  // Osun
  {
    name: 'Osogbo',
    state: 'Osun',
    lat: 7.7827,
    lng: 4.5418,
    areas: ['Olaiya Junction', 'Oke-Fia', 'Alekuwodo', 'Dada Estate', 'Ogo-Oluwa', 'Ota-Efun', 'Lameco', 'GRA Osogbo'],
  },
  {
    name: 'Ile-Ife',
    state: 'Osun',
    lat: 7.4905,
    lng: 4.5521,
    areas: ['Mayfair', 'Lagere', 'Sabo Ife', 'Modakeke', 'Ede Road', 'Parakin', 'OAU Campus Gate'],
  },

  // Oyo
  {
    name: 'Ibadan',
    state: 'Oyo',
    lat: 7.3775,
    lng: 3.9470,
    featuredOnMap: true,
    areas: ['Bodija', 'Ring Road', 'Akobo', 'Dugbe', 'Challenge', 'Mokola', 'Apata', 'UI / Ojoo', 'Oluyole Estate', 'Iwo Road', 'Agodi'],
  },
  {
    name: 'Ogbomoso',
    state: 'Oyo',
    lat: 8.1227,
    lng: 4.2436,
    areas: ['Takie Square', 'Sabo Ogbomoso', 'Adenike', 'Oke-Ado', 'Under-G / LAUTECH'],
  },

  // Plateau
  {
    name: 'Jos',
    state: 'Plateau',
    lat: 9.8965,
    lng: 8.8583,
    featuredOnMap: true,
    areas: ['Terminus', 'Rayfield', 'Bukuru', 'Angwan Rogo', 'Tudun Wada Jos', 'Jenta Adamu', 'Rantya', 'Dadinkowa', 'Lamingo'],
  },

  // Rivers
  {
    name: 'Port Harcourt',
    state: 'Rivers',
    lat: 4.8156,
    lng: 7.0498,
    featuredOnMap: true,
    areas: ['New GRA', 'Old GRA', 'D-Line', 'Diobu / Mile 1–3', 'Trans-Amadi', 'Borokiri', 'Elekahia', 'Garrison', 'Aba Road'],
  },
  {
    name: 'Obio-Akpor',
    state: 'Rivers',
    lat: 4.8472,
    lng: 7.0110,
    areas: ['Rumuola', 'Rumuokoro', 'Rumuigbo', 'Choba', 'Woji', 'Rukpokwu', 'Eliozu', 'Elelenwo', 'Ada George', 'Mgbuoba'],
  },

  // Sokoto
  {
    name: 'Sokoto',
    state: 'Sokoto',
    lat: 13.0059,
    lng: 5.2476,
    featuredOnMap: true,
    areas: ['Sokoto Central Market', 'GRA Sokoto', 'Arkilla', 'Runjin Sambo', 'Tudun Wada Sokoto', 'Gwiwa', 'Mabera'],
  },

  // Taraba
  {
    name: 'Jalingo',
    state: 'Taraba',
    lat: 8.8937,
    lng: 11.3596,
    areas: ['Jalingo Main Market', 'Mile Six', 'ATC', 'Magami', 'Sabon Gari', 'GRA Jalingo', 'Nukkai'],
  },

  // Yobe
  {
    name: 'Damaturu',
    state: 'Yobe',
    lat: 11.7470,
    lng: 11.9608,
    areas: ['Damaturu Central', 'Nayinawa', 'Bindigari', 'Pompomari', 'Pawari', 'Red Bricks Estate'],
  },

  // Zamfara
  {
    name: 'Gusau',
    state: 'Zamfara',
    lat: 12.1702,
    lng: 6.6641,
    areas: ['Gusau Central Market', 'Tudun Wada', 'Sabon Gari', 'GRA Gusau', 'Damba', 'Samaru Gusau'],
  },
];

export const DEFAULT_NIGERIA_COORDS = { lat: 9.0765, lng: 7.4820 };

export function getLocationsForState(state: string): NigeriaLocation[] {
  return NIGERIA_LOCATIONS.filter((loc) => loc.state === state);
}

export function formatAreaLabel(areaName: string, city: string, state: string): string {
  const cleanArea = areaName.trim();
  const cleanCity = city.trim();
  const cleanState = state.trim();

  const parts: string[] = [];
  if (cleanArea) parts.push(cleanArea);
  if (cleanCity && !cleanArea.toLowerCase().includes(cleanCity.toLowerCase())) {
    parts.push(cleanCity);
  }
  if (
    cleanState &&
    !parts.some((p) => p.toLowerCase().includes(cleanState.toLowerCase()))
  ) {
    parts.push(cleanState);
  }
  const combined = parts.join(', ');
  return (combined || cleanState).slice(0, 100);
}

export interface ParsedLocationSelection {
  state: string;
  city: string;
  area: string;
  isCustomArea: boolean;
}

export function parseAreaState(areaStr?: string): ParsedLocationSelection {
  const fallbackCity = NIGERIA_LOCATIONS.find((l) => l.state === 'Lagos') ?? NIGERIA_LOCATIONS[0];
  if (!areaStr || !areaStr.trim()) {
    return {
      state: fallbackCity.state,
      city: fallbackCity.name,
      area: fallbackCity.areas[0] || fallbackCity.name,
      isCustomArea: false,
    };
  }

  const raw = areaStr.trim();
  const segments = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  // Match explicit 3-part "Area, City, State" or 2-part "City/Area, State"
  const lastSeg = segments[segments.length - 1];
  const matchedState = NIGERIA_STATES.find(
    (s) => s.toLowerCase() === lastSeg.toLowerCase(),
  );

  if (matchedState) {
    const stateLocs = getLocationsForState(matchedState);
    if (segments.length >= 3) {
      const citySeg = segments[segments.length - 2];
      const areaSeg = segments.slice(0, -2).join(', ');
      const foundCity =
        stateLocs.find((c) => c.name.toLowerCase() === citySeg.toLowerCase()) ?? stateLocs[0];
      const matchedArea = foundCity?.areas.find(
        (a) => a.toLowerCase() === areaSeg.toLowerCase(),
      );
      return {
        state: matchedState,
        city: foundCity?.name || citySeg,
        area: matchedArea || areaSeg,
        isCustomArea: !matchedArea,
      };
    }
    if (segments.length === 2) {
      const firstSeg = segments[0];
      const foundCityByName = stateLocs.find(
        (c) => c.name.toLowerCase() === firstSeg.toLowerCase(),
      );
      if (foundCityByName) {
        return {
          state: matchedState,
          city: foundCityByName.name,
          area: foundCityByName.areas[0] || foundCityByName.name,
          isCustomArea: false,
        };
      }
      const foundCityByArea = stateLocs.find((c) =>
        c.areas.some((a) => a.toLowerCase() === firstSeg.toLowerCase()),
      );
      if (foundCityByArea) {
        const matchedArea = foundCityByArea.areas.find(
          (a) => a.toLowerCase() === firstSeg.toLowerCase(),
        )!;
        return {
          state: matchedState,
          city: foundCityByArea.name,
          area: matchedArea,
          isCustomArea: false,
        };
      }
      return {
        state: matchedState,
        city: stateLocs[0]?.name || matchedState,
        area: firstSeg,
        isCustomArea: true,
      };
    }
  }

  // Try matching area or city across all locations (e.g. legacy Abakaliki zones)
  for (const loc of NIGERIA_LOCATIONS) {
    if (loc.name.toLowerCase() === raw.toLowerCase()) {
      return {
        state: loc.state,
        city: loc.name,
        area: loc.areas[0] || loc.name,
        isCustomArea: false,
      };
    }
    const areaMatch = loc.areas.find((a) => a.toLowerCase() === raw.toLowerCase());
    if (areaMatch) {
      return {
        state: loc.state,
        city: loc.name,
        area: areaMatch,
        isCustomArea: false,
      };
    }
  }

  return {
    state: fallbackCity.state,
    city: fallbackCity.name,
    area: raw,
    isCustomArea: true,
  };
}

export function resolveLocationCoords(
  cityOrArea: string,
  state?: string,
): { lat: number; lng: number; matchedLocation?: NigeriaLocation } {
  const q = cityOrArea.trim().toLowerCase();
  const byCity = NIGERIA_LOCATIONS.find(
    (loc) =>
      loc.name.toLowerCase() === q ||
      loc.areas.some((a) => a.toLowerCase() === q) ||
      loc.name.toLowerCase().includes(q),
  );
  if (byCity) {
    return { lat: byCity.lat, lng: byCity.lng, matchedLocation: byCity };
  }

  if (state) {
    const stateLocs = getLocationsForState(state);
    if (stateLocs.length > 0) {
      return { lat: stateLocs[0].lat, lng: stateLocs[0].lng, matchedLocation: stateLocs[0] };
    }
  }

  return { lat: NIGERIA_LOCATIONS[0].lat, lng: NIGERIA_LOCATIONS[0].lng };
}

export function getSkillLabel(skillId: string, lang: 'en' | 'pcm'): string {
  const normalized = skillId.trim().toLowerCase();
  const found = SKILLS_TAXONOMY.find((s) => s.id === normalized);
  if (!found) return skillId;
  return lang === 'pcm' ? found.namePcm : found.nameEn;
}
