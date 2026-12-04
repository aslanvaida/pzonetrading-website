import { asset } from './asset';

export type Lang = 'en' | 'ar';
export type PillarId = 'motors' | 'vfd' | 'lv' | 'mpt' | 'cm';
/** What the RFQ form can be pre-set to: a product line or an engineering solution. */
export type QuoteCategory = PillarId | 'replacement';

export interface Pillar {
  id: PillarId;
  title: string;
  summary: string;
  brands?: string;
  specs: string[];
  services?: string[];
  applications: string[];
}

export interface ProductDivision {
  id: PillarId;
  /** e.g. DIV-01 // ROTATING MACHINES */
  tag: string;
  title: string;
  /** Optional subhead under the title (DIV-02). */
  subtitle?: string;
  body: string;
  /** Three key spec pills (legacy cards; the showcase cards don't show them). */
  specs?: [string, string, string];
  /** Ratings strip under the body. */
  range?: string;
  /** Callouts drawn on the blueprint. */
  callouts?: [string, string, string];
  /** Short note under the 3D stage (DIV-03). */
  note?: string;
}

export interface Content {
  nav: {
    home: string;
    about: string;
    products: string;
    solutions: string;
    brands: string;
    contact: string;
    cta: string;
    menu: string;
    close: string;
    langLabel: string;
    skip: string;
  };
  hero: {
    eyebrow: string;
    /** Controlled line break: one array per line; `accent` segments are set in cyan. */
    title: { text: string; accent?: boolean }[][];
    /** Segments, so key phrases can be set slightly brighter. */
    support: { text: string; strong?: boolean }[];
    primary: string;
    secondary: string;
    address: string;
    localTime: string;
    scroll: string;
    replay: string;
    proof: string;
    hint: string;
    load: { label: string; nominal: string; peak: string };
  };
  plant: { label: string };
  intro: {
    skip: string;
    sequence: string;
  };
  about: { label: string; title: string; body: string; nationalAddress: string };
  partners: {
    label: string;
    note: string;
    title: string;
    viewMarquee: string;
    viewAll: string;
  };
  solutions: {
    label: string;
    title: string;
    intro: string;
    specsLabel: string;
    servicesLabel: string;
    applicationsLabel: string;
    brandsLabel: string;
    scopeLabel: string;
    viewScope: string;
    wheelEyebrow: string;
    wheelHint: string;
    wheelKicker: string;
    /** The three showcased offerings, in order, with the original site's copy. */
    showcase: { id: PillarId; description: string }[];
    requestFor: string;
    close: string;
    pillars: Pillar[];
  };
  /** Sticky stacking showcase of the five supply divisions (#products). */
  products: {
    eyebrow: string;
    title: string;
    sub: string;
    cta: string;
    scope: string;
    /** OEM badge strip on DIV-01. */
    distributor: string;
    divisions: ProductDivision[];
  };
  /** #solutions: Solution 01, cross-brand motor replacement. */
  solution01: {
    eyebrow: string;
    title: string;
    body: string;
    /** Manufacturer names stay in Latin script; the closing phrase is translated. */
    brands: string[];
    brandsMore: string;
    cta: string;
    /** RFQ form option, also used as the category title in the request. */
    rfqLabel: string;
    caption: string;
    /** HUD titles, e.g. "01 // EXISTING MOTOR". */
    stages: [string, string, string, string, string, string];
    /** Short labels on the timeline strip. */
    stagesShort: [string, string, string, string, string, string];
    hotspots: { housing: string; feet: string; shaft: string; coupling: string; terminal: string };
    play: string;
    pause: string;
    stageNav: string;
  };
  lifecycle: {
    label: string;
    title: string;
    phase: string;
    steps: { title: string; body: string }[];
  };
  contact: {
    label: string;
    title: string;
    intro: string;
    addressLabel: string;
    address: string[];
    phoneLabel: string;
    emailLabel: string;
    coordsLabel: string;
    profile: string;
    form: {
      title: string;
      name: string;
      company: string;
      email: string;
      category: string;
      categoryPlaceholder: string;
      requirements: string;
      requirementsPlaceholder: string;
      submit: string;
      sending: string;
      required: string;
      invalidEmail: string;
      successTitle: string;
      successBody: string;
      reference: string;
      emailInstead: string;
      another: string;
      errorTitle: string;
      errorBody: string;
      retry: string;
      mailtoTitle: string;
      mailtoBody: string;
    };
  };
  footer: {
    statement: string;
    quickLinks: string;
    home: string;
    distributorships: string;
    profile: string;
    contactUs: string;
    direct: string;
    hq: string;
    rights: string;
    backToTop: string;
  };
}

export const COMPANY = {
  legalName: 'Power Zone Trading Establishment',
  phoneDisplay: '+966 (13) 312-5749',
  phoneHref: 'tel:+966133125749',
  email: 'info@pzonetradingksa.com',
  emailHref: 'mailto:info@pzonetradingksa.com',
  profileUrl: 'https://www.pzonetradingksa.com/odoo/documents/6Ox6Y7LGSVO6kvlnS5Xhywob7f',
  nationalAddress: 'ENAB4386',
  coords: '27.0112° N, 49.6583° E',
} as const;

/** Product photos from the original site, for the three showcased solutions. */
export const SHOWCASE_IMAGES: Partial<Record<PillarId, { src: string; position?: string }>> = {
  // Anchored so the 16:10 crop only removes empty backdrop, never the product.
  motors: { src: asset('images/solutions/motors.webp'), position: '50% 100%' },
  lv: { src: asset('images/solutions/LV.webp') },
  vfd: { src: asset('images/solutions/MPT.webp'), position: '50% 0%' },
};

/** OEM logos in public/images/brands, in sheet order (8 rows × 5). */
export const OEM_BRANDS = [
  ['asco', 'ASCO'], ['auma', 'AUMA'], ['bently-nevada', 'Bently Nevada'], ['danfoss', 'Danfoss'], ['endress-hauser', 'Endress+Hauser'],
  ['eaton', 'Eaton'], ['ebara', 'EBARA'], ['parker', 'Parker'], ['mitsubishi-electric', 'Mitsubishi Electric'], ['fluke', 'Fluke'],
  ['siemens', 'Siemens'], ['abb', 'ABB'], ['grundfos', 'Grundfos'], ['hach', 'HACH'], ['schneider-electric', 'Schneider Electric'],
  ['krohne', 'KROHNE'], ['rosemount', 'Rosemount'], ['moog', 'Moog'], ['emerson', 'Emerson'], ['skf', 'SKF'],
  ['allen-bradley', 'Allen-Bradley'], ['yokogawa', 'Yokogawa'], ['honeywell', 'Honeywell'], ['notifier', 'Notifier'], ['weg', 'WEG'],
  ['megger', 'Megger'], ['sick', 'SICK'], ['norgren', 'Norgren'], ['prominent', 'ProMinent'], ['jaquet', 'Jaquet'],
  ['omron', 'Omron'], ['rexroth', 'Rexroth'], ['ge', 'General Electric'], ['swagelok', 'Swagelok'], ['hydac', 'HYDAC'],
  ['pepperl-fuchs', 'Pepperl+Fuchs'], ['lapp', 'LAPP'], ['dodge', 'Dodge'], ['hy-lok', 'Hy-Lok'], ['wika', 'WIKA'],
].map(([slug, name]) => ({ slug, name, src: asset(`images/brands/${slug}.png`) }));

const en: Content = {
  nav: {
    home: 'Home',
    about: 'About Us',
    products: 'Products',
    solutions: 'Solutions',
    brands: 'Brands & Partnerships',
    contact: 'Contact',
    cta: 'Request a Quote',
    menu: 'Menu',
    close: 'Close',
    langLabel: 'Language',
    skip: 'Skip to content',
  },
  hero: {
    eyebrow: 'Industrial Electrical & Mechanical Supply',
    title: [[{ text: 'Concept' }], [{ text: 'to ' }, { text: 'Commissioning.', accent: true }]],
    support: [
      { text: 'Direct OEM equipment', strong: true },
      { text: ', ' },
      { text: 'retrofits', strong: true },
      { text: ', and ' },
      { text: 'obsolete part replacements', strong: true },
      { text: '.' },
    ],
    primary: 'Explore Distributorships',
    secondary: 'Contact us',
    address: `Al-Jubail, KSA | National Address: ${COMPANY.nationalAddress}`,
    localTime: 'Local · AST',
    scroll: 'Scroll',
    replay: 'Replay intro',
    proof: '40+ OEM brands',
    hint: '// Hover any unit to inspect',
    load: { label: 'Plant load', nominal: 'Nominal', peak: 'Peak surge' },
  },
  plant: { label: 'Plant schematic' },
  intro: {
    skip: 'Skip intro',
    sequence: 'Opening sequence',
  },
  about: {
    label: 'About Us',
    title: 'Industrial power and motion, from concept to commissioning.',
    body: 'We are a comprehensive solution provider for Industrial Electric Motors, Variable Frequency Drives, Mech. Power Transmission, Low Voltage Products, and Condition Monitoring.',
    nationalAddress: 'National Address',
  },
  partners: {
    label: 'Authorized partners & OEM supply',
    title: 'Forty OEM lines. One engineering desk.',
    note: 'Direct OEM procurement across motors, drives, switchgear, instrumentation and motion control.',
    viewMarquee: 'Marquee',
    viewAll: 'View all 40',
  },
  products: {
    eyebrow: 'CORE PRODUCT PORTFOLIO // IEC · NEMA · ATEX',
    title: 'Engineered systems for critical plant operations.',
    sub: 'Scroll to inspect our three core industrial electrical and mechanical supply divisions.',
    cta: 'Request for Quotation',
    scope: 'Supply scope',
    distributor: 'Authorized distributor',
    divisions: [
      {
        id: 'motors',
        tag: 'DIV-01 // INDUSTRIAL ELECTRIC MOTORS',
        title: 'Industrial Electric Motors',
        body: 'Industrial electric motors engineered for demanding applications. As an authorized distributor of ABB, PZT provides motor solutions backed by expertise in replacement and retrofit.',
        specs: ['LV & MV induction', 'Ex d / Ex e (ATEX · IECEx)', 'Horizontal & vertical frames'],
        range: '0.75 kW – 5,000+ kW · 380 V – 13.8 kV',
        callouts: ['IEC 60034', 'NEMA MG1', 'IP55 / IP66'],
      },
      {
        id: 'vfd',
        tag: 'DIV-02 // MOTOR CONTROL & AUTOMATION',
        title: 'ABB LOW VOLTAGE DRIVES',
        subtitle: 'Variable Frequency Drive Solutions',
        body: 'As an authorized distributor of ABB, PZT supplies low voltage drives designed for precise motor control, energy efficiency and reliable industrial operation, supported by application expertise and replacement solutions.',
        specs: ['Regenerative & low-harmonic', 'Soft starters', 'Retrofit drive panels'],
        range: '380 V – 13.8 kV · IP21 – IP55',
        callouts: ['IEC 61800', 'THDi < 5%', 'IP21 – IP55'],
      },
      {
        id: 'mpt',
        tag: 'DIV-03 // MECHANICAL POWER TRANSMISSION',
        title: 'Dodge Sleevoil Bearing Liner',
        subtitle: 'Hydrodynamic Sleeve Bearings & Mechanical Power Transmission',
        body: 'Precision-engineered hydrodynamic bearing liners and mounted mechanical power transmission solutions. As an authorized distributor of Dodge Industrial, PZT supports critical rotating assets with genuine replacement components and engineering expertise.',
        note: 'One of the many products available through PZT’s Dodge Industrial portfolio.',
      },
    ],
  },
  solutions: {
    label: 'Products',
    title: 'Three core lines of industrial power & motion.',
    intro:
      'From a single contactor to a plant-wide drive retrofit — sized, sourced, installed and supported by one engineering team in Jubail.',
    specsLabel: 'Specifications',
    servicesLabel: 'Services',
    applicationsLabel: 'Typical applications',
    brandsLabel: 'Brands',
    scopeLabel: 'Technical scope',
    viewScope: 'View Technical Scope',
    wheelEyebrow: '03 // Core lines',
    wheelHint: 'Scroll to rotate',
    wheelKicker: 'Product',
    showcase: [
      {
        id: 'motors',
        description:
          'ABB IEC Motors, Baldor - Reliance NEMA Motors, Medium Voltage Motors, ABB Ability Smart Sensor, Motor Services (Installation, Commissioning, Retrofit & Repair).',
      },
      {
        id: 'lv',
        description:
          'ABB, Schneider, Siemens, Eaton: Circuit Breakers, Contactors, Pilot Devices, Switch Disconnectors, Soft Starters.',
      },
      {
        id: 'vfd',
        description:
          'ABB Drives: General Purpose, Industrial, Micro and Machinery Drives. Drive Services (Installation, Commissioning, Troubleshooting, Retrofit & Repair).',
      },
    ],
    requestFor: 'Request a quote for this category',
    close: 'Close',
    pillars: [
      {
        id: 'motors',
        title: 'Industrial Electric Motors',
        brands: 'ABB · Baldor-Reliance',
        summary: 'IEC and NEMA low- and medium-voltage motors, with smart sensing and full motor services.',
        specs: ['ABB IEC Motors', 'Baldor-Reliance NEMA Motors', 'Medium Voltage Motors', 'ABB Ability Smart Sensor'],
        services: ['Installation', 'Commissioning', 'Retrofit & Repair'],
        applications: ['Pumps & compressors', 'Fans & blowers', 'Conveyors & crushers'],
      },
      {
        id: 'vfd',
        title: 'ABB Low Voltage Drives',
        brands: 'ABB Drives',
        summary: 'ABB drives from micro to industrial, parameterized and commissioned on site.',
        specs: ['ABB General Purpose Drives', 'ABB Industrial Drives', 'ABB Micro Drives', 'ABB Machinery Drives'],
        services: ['Installation', 'Commissioning', 'Troubleshooting', 'Retrofit & Repair'],
        applications: ['Energy-saving pump & fan control', 'Process speed control', 'Controlled motor acceleration'],
      },
      {
        id: 'lv',
        title: 'Low Voltage Products',
        summary: 'Switching and protection devices from four leading OEMs.',
        brands: 'ABB · Schneider · Siemens · Eaton',
        specs: ['Circuit Breakers', 'Contactors', 'Pilot Devices', 'Switch Disconnectors', 'Soft Starters'],
        applications: ['Motor control centres', 'Distribution panels', 'Machine control'],
      },
      {
        id: 'mpt',
        title: 'Mechanical Power Transmission (Dodge Industrial)',
        summary:
          'Industrial couplings, bearings, gearboxes, belts, and drivetrain components engineered for heavy continuous-duty plants.',
        specs: ['Industrial couplings', 'Bearings', 'Gearboxes', 'Belts', 'Drivetrain components'],
        applications: ['Continuous-duty process lines', 'Material handling', 'Heavy rotating equipment'],
      },
      {
        id: 'cm',
        title: 'Condition Monitoring',
        brands: 'ABB Ability',
        summary:
          'ABB Ability Smart Sensors, predictive vibration & thermal diagnostics, and asset health lifecycle analytics.',
        specs: [
          'ABB Ability Smart Sensors',
          'Predictive vibration diagnostics',
          'Thermal diagnostics',
          'Asset health lifecycle analytics',
        ],
        applications: ['Predictive maintenance', 'Reducing unplanned downtime', 'Plant-wide asset visibility'],
      },
    ],
  },
  solution01: {
    eyebrow: 'SOLUTION 01 // ENGINEERING & RETROFIT',
    title: 'CROSS-BRAND MOTOR REPLACEMENT',
    body: 'Replacing obsolete, damaged or discontinued motors with suitable alternatives across leading manufacturers. PZT supports motor identification, technical matching and replacement solutions to help maintain equipment compatibility and operational reliability.',
    brands: ['ABB', 'BALDOR', 'INNOMOTICS', 'SIEMENS', 'GE', 'WEG'],
    brandsMore: 'AND OTHER MAJOR MANUFACTURERS',
    cta: 'Request for Quotation',
    rfqLabel: 'Solution 01 — Cross-Brand Motor Replacement',
    caption: 'An existing motor is uncoupled and lifted off its base, and an ABB replacement motor is lowered onto the same mounting pads and coupled to the driven equipment.',
    stages: ['01 // EXISTING MOTOR', '02 // REMOVAL', '03 // ALIGNMENT', '04 // ABB REPLACEMENT', '05 // INSTALLATION', '06 // OPERATIONAL'],
    stagesShort: ['Existing', 'Removal', 'Alignment', 'ABB match', 'Install', 'Operational'],
    hotspots: { housing: 'Motor Housing', feet: 'Mounting Feet', shaft: 'Drive Shaft', coupling: 'Shaft Coupling', terminal: 'Terminal Box' },
    play: 'Play sequence',
    pause: 'Pause sequence',
    stageNav: 'Replacement sequence stages',
  },
  lifecycle: {
    label: 'Concept to Commissioning',
    title: 'One accountable path from load study to lifecycle support.',
    phase: 'Phase',
    steps: [
      {
        title: 'Consultation & Sizing',
        body: 'Matching IEC/NEMA motors, drives, and LV switchgear to plant load specs.',
      },
      {
        title: 'Sourcing & Supply',
        body: 'Direct OEM procurement across ABB, Siemens, Schneider, Eaton, and Baldor-Reliance.',
      },
      {
        title: 'Installation & Commissioning',
        body: 'On-site integration, VFD parameterization, and safety testing.',
      },
      {
        title: 'Retrofit, Monitoring & Repair',
        body: 'ABB Ability condition monitoring, troubleshooting, and lifecycle maintenance.',
      },
    ],
  },
  contact: {
    label: 'Get in touch',
    title: 'Talk to an applications engineer.',
    intro:
      'Share load data, nameplate details or a bill of materials and our team will come back with a sized proposal.',
    addressLabel: 'Address',
    address: ['Office 13, 4th Floor, BISCO Tower', 'Madinnah Al Munnawarah Road', 'Jubail 31951', 'Kingdom of Saudi Arabia'],
    phoneLabel: 'Phone',
    emailLabel: 'Email',
    coordsLabel: 'Coordinates',
    profile: 'Company Profile (PDF)',
    form: {
      title: 'Request for Quote',
      name: 'Full name',
      company: 'Company',
      email: 'Work email',
      category: 'Product category',
      categoryPlaceholder: 'Select a category',
      requirements: 'Technical requirements',
      requirementsPlaceholder: 'e.g. 2 × 75 kW IE3 motors, 400 V / 50 Hz, with matching drives',
      submit: 'Submit RFQ',
      sending: 'Transmitting…',
      required: 'Required',
      invalidEmail: 'Enter a valid email address',
      successTitle: 'Request received.',
      successBody: 'An engineer will review the scope and get back to you.',
      reference: 'Reference',
      emailInstead: 'Also send by email',
      another: 'New request',
      errorTitle: 'Your request could not be sent.',
      errorBody: 'Check your connection and try again, or email it to us directly.',
      retry: 'Try again',
      mailtoTitle: 'Almost done.',
      mailtoBody: 'Your email app should have opened with the request filled in — press send there to deliver it.',
    },
  },
  footer: {
    statement:
      'Comprehensive solution provider for industrial electric motors, drives, power transmission, low voltage products and condition monitoring — from concept to commissioning.',
    quickLinks: 'Quick links',
    home: 'Home',
    distributorships: 'Distributorships',
    profile: 'Company Profile',
    contactUs: 'Contact Us',
    direct: 'Direct contact',
    hq: 'Jubail HQ',
    rights: 'All rights reserved.',
    backToTop: 'Back to top',
  },
};

const ar: Content = {
  nav: {
    home: 'الرئيسية',
    about: 'من نحن',
    products: 'المنتجات',
    solutions: 'الحلول',
    brands: 'العلامات والشراكات',
    contact: 'تواصل معنا',
    cta: 'اطلب عرض سعر',
    menu: 'القائمة',
    close: 'إغلاق',
    langLabel: 'اللغة',
    skip: 'تخطَّ إلى المحتوى',
  },
  hero: {
    eyebrow: 'توريد المعدات الكهربائية والميكانيكية الصناعية',
    title: [[{ text: 'الفكرة' }], [{ text: 'إلى ' }, { text: 'التشغيل.', accent: true }]],
    support: [
      { text: 'معدات أصلية مباشرة من المصنّعين', strong: true },
      { text: '، ' },
      { text: 'وتحديث الأنظمة', strong: true },
      { text: '، ' },
      { text: 'وبدائل القطع المتقادمة', strong: true },
      { text: '.' },
    ],
    primary: 'استكشف الوكالات',
    secondary: 'تواصل معنا',
    address: `الجبيل، السعودية | العنوان الوطني: ${COMPANY.nationalAddress}`,
    localTime: 'التوقيت المحلي',
    scroll: 'مرّر',
    replay: 'إعادة المقدمة',
    proof: '+٤٠ علامة عالمية',
    hint: '// مرّر فوق أي وحدة لفحصها',
    load: { label: 'حمل المحطة', nominal: 'اعتيادي', peak: 'ذروة قصوى' },
  },
  plant: { label: 'مخطط المحطة الصناعية' },
  intro: {
    skip: 'تخطَّ المقدمة',
    sequence: 'المقدمة الافتتاحية',
  },
  about: {
    label: 'من نحن',
    title: 'القدرة والحركة الصناعية، من الفكرة إلى التشغيل.',
    body: 'نحن مزوّد حلول متكامل للمحركات الكهربائية الصناعية، ومغيّرات السرعة، ونقل القدرة الميكانيكية، ومنتجات الجهد المنخفض، ومراقبة الحالة.',
    nationalAddress: 'العنوان الوطني',
  },
  partners: {
    label: 'الشركاء وتوريد المصنّعين',
    title: 'أربعون علامة مصنّعة. مكتب هندسي واحد.',
    note: 'توريد مباشر من المصنّعين للمحركات ومغيّرات السرعة والمفاتيح الكهربائية والأجهزة الدقيقة والتحكم في الحركة.',
    viewMarquee: 'شريط متحرك',
    viewAll: 'عرض الـ 40',
  },
  products: {
    eyebrow: 'محفظة المنتجات الأساسية // IEC · NEMA · ATEX',
    title: 'أنظمة هندسية لعمليات المصانع الحرجة.',
    sub: 'مرّر لاستعراض أقسام التوريد الثلاثة للمعدات الكهربائية والميكانيكية الصناعية.',
    cta: 'طلب عرض سعر',
    scope: 'نطاق التوريد',
    distributor: 'موزع معتمد',
    divisions: [
      {
        id: 'motors',
        tag: 'DIV-01 // المحركات الكهربائية الصناعية',
        title: 'المحركات الكهربائية الصناعية',
        body: 'محركات كهربائية صناعية مصمَّمة للتطبيقات الشاقة. بصفتها موزّعًا معتمدًا لـ ABB، تقدّم PZT حلول محركات مدعومة بخبرة في الاستبدال والتحديث.',
        specs: ['حثّية للجهد المنخفض والمتوسط', 'مقاومة للانفجار (ATEX · IECEx)', 'هياكل أفقية ورأسية'],
        range: '0.75 kW – 5,000+ kW · 380 V – 13.8 kV',
        callouts: ['IEC 60034', 'NEMA MG1', 'IP55 / IP66'],
      },
      {
        id: 'vfd',
        tag: 'DIV-02 // التحكم في المحركات والأتمتة',
        title: 'مغيّرات السرعة منخفضة الجهد من ABB',
        subtitle: 'حلول مغيّرات التردد المتغيّر',
        body: 'بصفتها موزّعًا معتمدًا لـ ABB، توفّر PZT مغيّرات سرعة منخفضة الجهد مصمَّمة للتحكم الدقيق في المحركات وكفاءة الطاقة والتشغيل الصناعي الموثوق، مدعومة بخبرة في التطبيقات وحلول الاستبدال.',
        specs: ['استرجاعية ومنخفضة التوافقيات', 'بادئات التشغيل الناعم', 'لوحات التحديث'],
        range: '380 V – 13.8 kV · IP21 – IP55',
        callouts: ['IEC 61800', 'THDi < 5%', 'IP21 – IP55'],
      },
      {
        id: 'mpt',
        tag: 'DIV-03 // نقل القدرة الميكانيكية',
        title: 'بطانة محمل Dodge Sleevoil',
        subtitle: 'محامل جلبية هيدروديناميكية ونقل القدرة الميكانيكية',
        body: 'بطانات محامل هيدروديناميكية مصمَّمة بدقة وحلول مركّبة لنقل القدرة الميكانيكية. بصفتها موزّعًا معتمدًا لـ Dodge Industrial، تدعم PZT المعدات الدوّارة الحرجة بقطع غيار أصلية وخبرة هندسية.',
        note: 'أحد المنتجات العديدة المتوفرة ضمن محفظة Dodge Industrial لدى PZT.',
      },
    ],
  },
  solutions: {
    label: 'المنتجات',
    title: 'ثلاثة خطوط أساسية للقدرة والحركة الصناعية.',
    intro:
      'من قاطع واحد إلى تحديث شامل لمغيّرات السرعة في المصنع — نحدد المقاسات ونورّد ونركّب وندعم عبر فريق هندسي واحد في الجبيل.',
    specsLabel: 'المواصفات',
    servicesLabel: 'الخدمات',
    applicationsLabel: 'التطبيقات النموذجية',
    brandsLabel: 'العلامات',
    scopeLabel: 'النطاق الفني',
    viewScope: 'عرض النطاق الفني',
    wheelEyebrow: '03 // خطوط أساسية',
    wheelHint: 'مرّر للتدوير',
    wheelKicker: 'المنتج',
    showcase: [
      {
        id: 'motors',
        description:
          'محركات ABB وفق IEC، ومحركات Baldor - Reliance وفق NEMA، ومحركات الجهد المتوسط، ومستشعر ABB Ability الذكي، وخدمات المحركات (التركيب والتشغيل والتحديث والإصلاح).',
      },
      {
        id: 'lv',
        description:
          'ABB وSchneider وSiemens وEaton: القواطع الكهربائية، والكونتاكتورات، وأجهزة التحكم والإشارة، ومفاتيح الفصل، وبادئات التشغيل الناعم.',
      },
      {
        id: 'vfd',
        description:
          'مغيّرات سرعة ABB: للأغراض العامة والصناعية والصغيرة وللآلات. خدمات مغيّرات السرعة (التركيب والتشغيل وتحرّي الأعطال والتحديث والإصلاح).',
      },
    ],
    requestFor: 'اطلب عرض سعر لهذه الفئة',
    close: 'إغلاق',
    pillars: [
      {
        id: 'motors',
        title: 'المحركات الكهربائية الصناعية',
        brands: 'ABB · Baldor-Reliance',
        summary: 'محركات IEC وNEMA للجهد المنخفض والمتوسط، مع الاستشعار الذكي وخدمات المحركات الكاملة.',
        specs: ['محركات ABB وفق IEC', 'محركات Baldor-Reliance وفق NEMA', 'محركات الجهد المتوسط', 'مستشعر ABB Ability الذكي'],
        services: ['التركيب', 'التشغيل', 'التحديث والإصلاح'],
        applications: ['المضخات والضواغط', 'المراوح والنوافخ', 'السيور الناقلة والكسارات'],
      },
      {
        id: 'vfd',
        title: 'مغيّرات السرعة منخفضة الجهد من ABB',
        brands: 'ABB Drives',
        summary: 'مغيّرات سرعة ABB من الصغيرة إلى الصناعية، تُضبط معاملاتها وتُشغَّل في الموقع.',
        specs: ['مغيّرات ABB للأغراض العامة', 'مغيّرات ABB الصناعية', 'مغيّرات ABB الصغيرة', 'مغيّرات ABB للآلات'],
        services: ['التركيب', 'التشغيل', 'تحرّي الأعطال', 'التحديث والإصلاح'],
        applications: ['تحكم موفّر للطاقة في المضخات والمراوح', 'التحكم في سرعة العمليات', 'تسارع متحكَّم به للمحركات'],
      },
      {
        id: 'lv',
        title: 'منتجات الجهد المنخفض',
        summary: 'معدات الفصل والحماية من أربعة مصنّعين رائدين.',
        brands: 'ABB · Schneider · Siemens · Eaton',
        specs: ['القواطع الكهربائية', 'الكونتاكتورات', 'أجهزة التحكم والإشارة', 'مفاتيح الفصل', 'بادئات التشغيل الناعم'],
        applications: ['مراكز التحكم في المحركات', 'لوحات التوزيع', 'التحكم في الآلات'],
      },
      {
        id: 'mpt',
        title: 'نقل القدرة الميكانيكية (Dodge Industrial)',
        summary: 'وصلات ومحامل وصناديق تروس وسيور ومكوّنات نقل حركة صناعية، مصممة للمصانع الثقيلة ذات التشغيل المستمر.',
        specs: ['الوصلات الصناعية', 'المحامل', 'صناديق التروس', 'السيور', 'مكوّنات نقل الحركة'],
        applications: ['خطوط المعالجة المستمرة', 'مناولة المواد', 'المعدات الدوّارة الثقيلة'],
      },
      {
        id: 'cm',
        title: 'مراقبة الحالة',
        brands: 'ABB Ability',
        summary: 'مستشعرات ABB Ability الذكية، وتشخيص تنبؤي للاهتزاز والحرارة، وتحليلات صحة الأصول طوال دورة حياتها.',
        specs: ['مستشعرات ABB Ability الذكية', 'التشخيص التنبؤي للاهتزاز', 'التشخيص الحراري', 'تحليلات صحة الأصول'],
        applications: ['الصيانة التنبؤية', 'تقليل التوقف غير المخطط', 'رؤية شاملة لأصول المصنع'],
      },
    ],
  },
  solution01: {
    eyebrow: 'الحل 01 // الهندسة والتحديث',
    title: 'استبدال المحركات عبر مختلف العلامات التجارية',
    body: 'استبدال المحركات المتقادمة أو التالفة أو المتوقفة عن الإنتاج ببدائل مناسبة من كبار المصنّعين. تدعم PZT تحديد المحرك والمطابقة الفنية وحلول الاستبدال، للمحافظة على توافق المعدات وموثوقية التشغيل.',
    brands: ['ABB', 'BALDOR', 'INNOMOTICS', 'SIEMENS', 'GE', 'WEG'],
    brandsMore: 'وغيرها من كبار المصنّعين',
    cta: 'طلب عرض سعر',
    rfqLabel: 'الحل 01 — استبدال المحركات عبر مختلف العلامات التجارية',
    caption: 'يُفصل المحرك الحالي ويُرفع عن قاعدته، ثم يُنزل محرك ABB البديل على وسائد التثبيت نفسها ويُوصل بالمعدة المُدارة.',
    stages: ['01 // المحرك الحالي', '02 // الإزالة', '03 // المحاذاة', '04 // بديل ABB', '05 // التركيب', '06 // التشغيل'],
    stagesShort: ['الحالي', 'الإزالة', 'المحاذاة', 'مطابقة ABB', 'التركيب', 'التشغيل'],
    hotspots: { housing: 'هيكل المحرك', feet: 'قواعد التثبيت', shaft: 'عمود الإدارة', coupling: 'وصلة العمود', terminal: 'صندوق التوصيل' },
    play: 'تشغيل التسلسل',
    pause: 'إيقاف التسلسل مؤقتًا',
    stageNav: 'مراحل تسلسل الاستبدال',
  },
  lifecycle: {
    label: 'من الفكرة إلى التشغيل',
    title: 'مسار واحد مسؤول من دراسة الأحمال إلى دعم دورة الحياة.',
    phase: 'المرحلة',
    steps: [
      {
        title: 'الاستشارة وتحديد المقاسات',
        body: 'مطابقة محركات IEC/NEMA ومغيّرات السرعة ومعدات الجهد المنخفض مع مواصفات أحمال المصنع.',
      },
      {
        title: 'التوريد والإمداد',
        body: 'شراء مباشر من المصنّعين: ABB وSiemens وSchneider وEaton وBaldor-Reliance.',
      },
      {
        title: 'التركيب والتشغيل',
        body: 'التكامل في الموقع، وضبط معاملات مغيّرات السرعة، واختبارات السلامة.',
      },
      {
        title: 'التحديث والمراقبة والإصلاح',
        body: 'مراقبة الحالة عبر ABB Ability، وتحرّي الأعطال، وصيانة دورة الحياة.',
      },
    ],
  },
  contact: {
    label: 'تواصل معنا',
    title: 'تحدّث مع مهندس تطبيقات.',
    intro: 'شاركنا بيانات الأحمال أو بيانات لوحة المحرك أو قائمة المواد، وسيعود إليك فريقنا بعرض محدد المقاسات.',
    addressLabel: 'العنوان',
    address: ['مكتب 13، الطابق الرابع، برج بيسكو', 'طريق المدينة المنورة', 'الجبيل 31951', 'المملكة العربية السعودية'],
    phoneLabel: 'الهاتف',
    emailLabel: 'البريد الإلكتروني',
    coordsLabel: 'الإحداثيات',
    profile: 'ملف الشركة (PDF)',
    form: {
      title: 'طلب عرض سعر',
      name: 'الاسم الكامل',
      company: 'الشركة',
      email: 'البريد الإلكتروني للعمل',
      category: 'فئة المنتج',
      categoryPlaceholder: 'اختر الفئة',
      requirements: 'المتطلبات الفنية',
      requirementsPlaceholder: 'مثال: محركان 75 كيلوواط IE3، ‏400 فولت / 50 هرتز، مع مغيّرات سرعة مطابقة',
      submit: 'إرسال الطلب',
      sending: 'جارٍ الإرسال…',
      required: 'حقل مطلوب',
      invalidEmail: 'أدخل بريدًا إلكترونيًا صحيحًا',
      successTitle: 'تم استلام طلبك.',
      successBody: 'سيراجع أحد مهندسينا النطاق ويتواصل معك.',
      reference: 'المرجع',
      emailInstead: 'أرسل نسخة عبر البريد',
      another: 'طلب جديد',
      errorTitle: 'تعذّر إرسال طلبك.',
      errorBody: 'تحقّق من الاتصال وحاول مرة أخرى، أو أرسله إلينا مباشرة عبر البريد.',
      retry: 'حاول مرة أخرى',
      mailtoTitle: 'خطوة أخيرة.',
      mailtoBody: 'يُفترض أن يكون تطبيق البريد قد فُتح والطلب معبّأ — اضغط إرسال هناك لإيصاله.',
    },
  },
  footer: {
    statement:
      'مزوّد حلول متكامل للمحركات الكهربائية الصناعية ومغيّرات السرعة ونقل القدرة ومنتجات الجهد المنخفض ومراقبة الحالة — من الفكرة إلى التشغيل.',
    quickLinks: 'روابط سريعة',
    home: 'الرئيسية',
    distributorships: 'الوكالات',
    profile: 'ملف الشركة',
    contactUs: 'اتصل بنا',
    direct: 'تواصل مباشر',
    hq: 'المقر — الجبيل',
    rights: 'جميع الحقوق محفوظة.',
    backToTop: 'العودة للأعلى',
  },
};

export const CONTENT: Record<Lang, Content> = { en, ar };

/** Title of an RFQ category, as shown in the form and sent with the request. */
export function quoteCategoryTitle(t: Content, id: QuoteCategory | ''): string {
  if (id === 'replacement') return t.solution01.rfqLabel;
  return t.solutions.pillars.find((p) => p.id === id)?.title ?? '';
}
