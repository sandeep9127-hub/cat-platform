/**
 * Official CAT Landscape Profiles — content sourced from
 * https://agroecologyindia.org/wp-content/uploads/2026/03/CAT-Landscape-Profiles-February_2026.pdf
 *
 * Each profile records the canonical attribution (district, region) so we can
 * remove any earlier placeholder language. Investment plan status is from CAT's own page.
 */

export type LandscapePhoto = {
  /** Path relative to /public, e.g. /images/landscapes/patratu/02.jpg */
  src: string;
  /** Short editorial caption. Plain language, no marketing. */
  caption: string;
  /** Photographer or team credit. */
  credit: string;
  /** ISO yyyy-mm-dd. Optional — omitted when the capture date is unknown. */
  date?: string;
  /** Source image pixel dimensions, for next/image and aspect math. */
  width: number;
  height: number;
  /** Optional alt text override. Defaults to caption. */
  alt?: string;
};

export type LandscapeProfile = {
  slug: string;
  name: string;
  district: string;
  region: string;
  stateCode: string;
  /** One-sentence gloss for the index card. */
  gloss: string;
  /** 2-3 sentence editorial context for the detail page hero. */
  context: string;
  /** Multi-paragraph context for the body. */
  bodyContext: string;
  agroclimaticZone: string;
  area: string;
  population: string;
  households: string;
  villages: string;
  keyChallenges: string[];
  /** "published" → investment plan is published; "in_preparation" → in progress per CAT site. */
  lipStatus: "published" | "in_preparation";
  /**
   * Documentary photographs from the landscape, used in the hero anchor strip
   * and the "Field record" gallery. Editorial only, never stock.
   */
  photos?: LandscapePhoto[];
};

export const LANDSCAPES: Record<string, LandscapeProfile> = {
  ahwa: {
    slug: "ahwa",
    name: "Ahwa",
    district: "The Dangs district",
    region: "Western Ghats, Gujarat",
    stateCode: "GJ",
    gloss: "Tribal block in Gujarat's The Dangs district, at the northern end of the Western Ghats. Rainfed, forest-fringe, monsoon-driven.",
    context:
      "Ahwa block lies in The Dangs, a hilly, forested district of south Gujarat at the northern end of the Sahyadri (Western Ghats) range.",
    bodyContext:
      "The landscape is one of steep Deccan Trap hills, narrow valleys and teak and bamboo forest, drained by the Purna, Ambika, Khapri and Gira rivers. It receives over 2,000 mm of rain in a short monsoon, yet most farms grow a single rainfed kharif crop of paddy, finger millet (nagli) and pulses, and lose much of the rain as runoff. Almost all residents belong to Scheduled Tribes and most speak Dangi. The Landscape Investment Plan covers 35 villages in 10 Gram Panchayats of Ahwa block and follows an agroecological pathway that builds climate resilience, strengthens adaptation and supports mitigation, led by the Aga Khan Rural Support Programme (India) (AKRSP(I)) under the Consortium for Agroecological Transformations (CAT).",
    agroclimaticZone:
      "South Gujarat heavy-rainfall zone",
    area: "17,243 Ha",
    population: "19,568",
    households: "3,684",
    villages: "35",
    keyChallenges: [
      "Heavy, short monsoon on steep basalt hills with thin lateritic soils causes high runoff and erosion, and little water is held for the dry season.",
      "Mostly single-cropped, rainfed farming: gross cropped area is barely above net sown area, and few farmers can irrigate a rabi or summer crop.",
      "Declining soil fertility and erosion on sloping fields lower yields and raise the cost of cultivation.",
      "Loss of indigenous seed and millets as farmers shift to bought seed; local seed systems need rebuilding.",
      "Weak market access: produce is sold raw to traders, with no local aggregation, processing or brand.",
      "Low livestock productivity from limited veterinary services, poor-quality animals and delays in subsidy payments.",
      "Nutrition: The Dangs is among the Gujarat districts where more than 40% of children under five are wasted (NFHS-5, 2019-21).",
      "Seasonal migration for wage work after the monsoon reduces the labour and interest available for farming.",
    ],
    lipStatus: "published",
    photos: [
      {
        src: "/images/landscapes/ahwa/01.jpg",
        caption: "Ahwa · Western Ghats, Gujarat",
        credit: "CAT field team",
        width: 1800,
        height: 1350,
      },
      {
        src: "/images/landscapes/ahwa/02.jpg",
        caption: "Ahwa · Field documentation",
        credit: "CAT field team",
        width: 1800,
        height: 1200,
      },
    ],
  },

  chitrakonda: {
    slug: "chitrakonda",
    name: "Chitrakonda",
    district: "Malkangiri district",
    region: "Eastern Ghats, Odisha",
    stateCode: "OD",
    gloss: "Tribal block in southern Odisha. Once cut off by the Balimela Reservoir; transitioning from Podu to settled farming.",
    context:
      "Characterised by steep hills, dense forests, and rich biodiversity, the area features a unique terrain drained by the Sileru river and its tributaries.",
    bodyContext:
      "Land use here is heavily skewed toward natural cover, with forests and water bodies accounting for a large share of the area. Historically known as the \"Cut-off Area\" due to its severe isolation by the Balimela Reservoir, the region is currently undergoing significant transformation. The Odisha government is placing strong emphasis on development following the completion of the Gurupriya Bridge in 2018, which reconnected the area. The agroecological pathway for Chitrakonda is rooted in building climate resilience, enhancing adaptation and enabling mitigation across the landscape.",
    agroclimaticZone:
      "Southern Eastern Ghat Highland Zone (Zone VII). Hot and humid tropical climate at 600 to 1,200 m elevation. Annual rainfall is 1,200 to 1,600 mm, mostly from the southwest monsoon (June to September).",
    area: "56,894 Ha (block)",
    population: "17,398",
    households: "3,993",
    villages: "83",
    keyChallenges: [
      "Steep slopes and erratic rainfall cause severe erosion, limiting agriculture to a single rainfed season.",
      "Decades of geographic isolation by the Balimela Reservoir continue to hinder market access despite recent improvements in connectivity.",
      "Over 95% of surveyed households in Malkangiri district live below the poverty line (2019 study), trapped in subsistence cycles with no financial capacity to invest in farm improvements.",
      "About 78% of farm families are marginal or small, and the landscape has no large storage, cold chain or processing units. The nearest veterinary service is 30 to 50 km away.",
    ],
    lipStatus: "published",
    photos: [
      {
        src: "/images/landscapes/chitrakonda/01.jpg",
        caption: "Chitrakonda · Eastern Ghats, Odisha",
        credit: "CAT field team",
        width: 1800,
        height: 1350,
      },
      {
        src: "/images/landscapes/chitrakonda/02.jpg",
        caption: "Chitrakonda · Field documentation",
        credit: "CAT field team",
        width: 1800,
        height: 1350,
      },
    ],
  },

  dantewada: {
    slug: "dantewada",
    name: "Dantewada",
    district: "Dantewada district",
    region: "Bastar Plateau, Chhattisgarh",
    stateCode: "CG",
    gloss: "Tribal block in Chhattisgarh's Bastar Plateau. National leader in organic farming with 110 villages under Large Area Certification.",
    context:
      "The Dantewada block in Chhattisgarh’s Bastar Plateau features highly undulating terrain (elevation of about 50–1,025 m) with hills, valleys, plateaus, forests, and rivers.",
    bodyContext:
      "It is predominantly rural and tribal, home to Gondi, Madiya, Muriya and Halba communities. Farming is mostly rainfed on lateritic, yellow clay, sandy loam and black soils. Dantewada is a national leader in organic farming, with 110 villages under Large Area Certification, and supports rich NTFP-based livelihoods from mahua, tamarind, tendu leaves and diverse indigenous crops. The agroecological pathway for Dantewada is rooted in building climate resilience, enhancing adaptation and enabling mitigation across the landscape.",
    agroclimaticZone:
      "Bastar Plateau agroclimatic zone, part of the Eastern Plateau & Hills region. Sub-humid to semi-humid climate with hot summers and moderate rainfall.",
    area: "13,732.64 Ha",
    population: "18,898",
    households: "4,557",
    villages: "13",
    keyChallenges: [
      "Water scarcity, minimal irrigation (only 2.33% of the kharif cropped area is irrigated) and open grazing keep agriculture highly monsoon-dependent, limiting diversification and year-round cultivation.",
      "Climate variability, with erratic, delayed and heavy rains and prolonged dry spells, disrupts sowing, damages crops and affects the quantity and quality of NTFPs.",
      "Undulating terrain, intense monsoons and light soils cause severe erosion, nutrient loss and declining crop productivity.",
      "Anaemia and malnutrition are high among women and children, which points to limited availability of diverse and nutritious food through the year and gaps in consumption practices.",
      "A Multi-Dimensional Poverty Index (MPI) of 0.135, nearly double the rural state average, signals deep socio-economic vulnerability.",
      "Weak post-harvest facilities and limited market linkages make it difficult for farmers to realise fair prices for their organic produce.",
    ],
    lipStatus: "published",
    photos: [
      {
        src: "/images/landscapes/dantewada/01.jpg",
        caption: "Dantewada · Bastar Plateau, Chhattisgarh",
        credit: "CAT field team",
        width: 1800,
        height: 829,
      },
      {
        src: "/images/landscapes/dantewada/02.jpg",
        caption: "Dantewada · Field documentation",
        credit: "CAT field team",
        width: 1800,
        height: 1201,
      },
    ],
  },

  dharashiv: {
    slug: "dharashiv",
    name: "Dharashiv",
    district: "Dharashiv district (formerly Osmanabad)",
    region: "Marathwada, Maharashtra",
    stateCode: "MH",
    gloss: "Drought-prone rural block in Marathwada. Black cotton soils, semi-arid, in the rain-shadow of the Western Ghats.",
    context:
      "The landscape comprises seven villages, each a Gram Panchayat (Khamaswadi, Dharur, Bamani, Wadibamani, Keshegaon, Mahadeowadi and Vitthalwadi), in Dharashiv block, Marathwada.",
    bodyContext:
      "It lies in the hot semi-arid Deccan Plateau, with gently undulating basaltic terrain, black cotton soils and a highly variable southwest monsoon. Agriculture is largely rainfed and centred on soybean and sugarcane. The agroecological pathway for Dharashiv is rooted in building climate resilience, enhancing adaptation and enabling mitigation across the landscape.",
    agroclimaticZone:
      "Deccan Plateau, Hot Semi-Arid Eco-Region, located in the rain-shadow of the Western Ghats; characterised by a hot semi-arid climate with gently undulating basaltic terrain, black cotton soils, and highly variable monsoon rainfall",
    area: "6,744.85 Ha",
    population: "15,562",
    households: "3,365",
    villages: "7",
    keyChallenges: [
      "Erratic monsoons and intense rainfall cause runoff instead of recharge. Hard basalt, low tree cover and soil organic carbon of only 0.3 to 0.4 per cent limit absorption, and borewells in several villages now go beyond 800 to 1,000 feet.",
      "Input-intensive soybean and sugarcane monocropping is losing returns, with falling yields and prices, degraded soils and rising groundwater pressure. About 70 per cent of landholders in the block migrate seasonally for work.",
      "Fodder shortage for 5 to 6 months a year, shrinking grazing land, and weak crop, livestock and manure linkages. Village-level composting and biogas are largely absent.",
      "Weak market connectivity and limited convergence. Connectivity is the lowest-scoring agroecological principle (1.3 out of 4), and public schemes run in parallel with little coordination.",
      "Small holdings, poverty and nutrition insecurity. Marginal holdings account for 54 per cent of landholding households in the block, and about 20 per cent of households in the landscape are landless. Women have limited control over income and access to extension.",
    ],
    lipStatus: "published",
    photos: [
      {
        src: "/images/landscapes/dharashiv/01.jpg",
        caption: "Dharashiv · Marathwada, Maharashtra",
        credit: "CAT field team",
        width: 1800,
        height: 1200,
      },
      {
        src: "/images/landscapes/dharashiv/02.jpg",
        caption: "Dharashiv · Field documentation",
        credit: "CAT field team",
        width: 1800,
        height: 1350,
      },
    ],
  },

  "khatarshnong-laitkroh": {
    slug: "khatarshnong-laitkroh",
    name: "Khatarshnong–Laitkroh",
    district: "East Khasi Hills district",
    region: "Meghalaya Plateau",
    stateCode: "ML",
    gloss: "High-rainfall block in Meghalaya's Khasi Hills, part of the Sohra (Cherrapunjee) region. Indigenous bun, jhum, and bri cultivation.",
    context:
      "The Khatarshnong Laitkroh Community Development Block lies on the high-rainfall southern slopes of the Meghalaya Plateau, within the Sohra (Cherrapunjee) region, one of Meghalaya's best-known tourist destinations.",
    bodyContext:
      "The landscape is governed under the Sixth Schedule through Hima Sohra and the village Dorbar Shnong, and is shaped by extremely high rainfall, dissected plateaus and valleys, and Indigenous Khasi food systems based on bun, jhum and bri cultivation. The Landscape Investment Plan covers 40 villages of the block and follows an agroecological pathway that builds climate resilience, strengthens adaptation and supports mitigation, led by the North East Society for Agroecology Support (NESFAS) under the Consortium for Agroecological Transformations (CAT).",
    agroclimaticZone:
      "Eastern Himalayan Region, sub-region IV: humid and warm, with high rainfall of 400 to 1,000 cm",
    area: "32,400 Ha (block)",
    population: "13,595",
    households: "2,815",
    villages: "40",
    keyChallenges: [
      "Extremely high rainfall, steep slopes (above 50 degrees) and shallow, acidic soils cause high runoff (about 80%) and low groundwater recharge.",
      "Entirely rainfed farming with short monsoon-tied cropping windows; field cultivation stops from November to April.",
      "Shortening jhum and bun fallows, declining soil fertility and erosion are weakening Indigenous farming systems.",
      "Rising use of hybrid seed, synthetic fertilisers and pesticides, particularly in bun systems.",
      "Poor road access and headloading raise drudgery and costs, while middlemen set prices and there is no storage.",
      "High livestock mortality from disease, a lack of chicks and limited veterinary services.",
      "Nutrition and poverty: in East Khasi Hills, 44.6% of children are stunted, 48.2% of women are anaemic and 24.1% of people are multidimensionally poor; whole-grain intake in the landscape is only 14.4%.",
      "Youth out-migration is reducing the labour and interest available for farming.",
    ],
    lipStatus: "published",
    photos: [
      {
        src: "/images/landscapes/khatarshnong-laitkroh/01.jpg",
        caption: "Khatarshnong–Laitkroh · Meghalaya Plateau",
        credit: "CAT field team",
        width: 1800,
        height: 1008,
      },
      {
        src: "/images/landscapes/khatarshnong-laitkroh/02.jpg",
        caption: "Khatarshnong–Laitkroh · Field documentation",
        credit: "CAT field team",
        width: 1800,
        height: 1200,
      },
    ],
  },

  mau: {
    slug: "mau",
    name: "Mau",
    district: "Chitrakoot district",
    region: "Bundelkhand, Uttar Pradesh",
    stateCode: "UP",
    gloss: "Semi-arid Bundelkhand block in UP. Rolling undulations, rocky patches, extreme moisture stress along the Yamuna.",
    context:
      "Located in the Bundelkhand plateau , Mau Block is a semi-arid landscape characterised by rolling undulations, rocky land patches and extreme moisture stress.",
    bodyContext:
      "The Yamuna River and seasonal streams define its hydrology. Agriculture is dominated by fragmented smallholdings, while forests face degradation from overgrazing. High poverty and reliance on low-value wage labour intensify local vulnerability. The region remains ecologically sensitive, necessitating a transition toward climate-resilient agroecological systems. The agroecological pathway for Mau is rooted in building climate resilience, enhancing adaptation and enabling mitigation across the landscape.",
    agroclimaticZone:
      "Central Plateau and Hills Region, hot semi-arid climate (dry sub-humid to dry-arid) with monsoonal rainfall pattern. Elevation ranges from 87.5-213m with mean elevation around 127m. Rolling undulations are typical of the transitional landscapes of Bundelkhand.",
    area: "8,086 Ha",
    population: "24,701",
    households: "4,130",
    villages: "13",
    keyChallenges: [
      "Erratic rainfall and prolonged dry spells cause crop failures despite irrigation, creating acute climatic stress.",
      "Lateritic soils have low fertility, declining organic carbon and severe erosion.",
      "More than half of children are malnourished and anaemic, with similar deficiencies among women.",
      "Grazing pressure and degraded forests limit fodder, undermining livestock productivity.",
      "High poverty, fragmented landholdings, divided society, migration and reliance on low-value wage labour intensify vulnerability and limit diversification.",
    ],
    lipStatus: "published",
    photos: [
      {
        src: "/images/landscapes/mau/01.jpg",
        caption: "Mau · Bundelkhand, Uttar Pradesh",
        credit: "CAT field team",
        width: 1800,
        height: 1350,
      },
      {
        src: "/images/landscapes/mau/02.jpg",
        caption: "Mau · Field documentation",
        credit: "CAT field team",
        width: 1800,
        height: 1350,
      },
    ],
  },

  pangi: {
    slug: "pangi",
    name: "Pangi",
    district: "Chamba district",
    region: "Pir Panjal-Zanskar, Himachal Pradesh",
    stateCode: "HP",
    gloss: "High-altitude Himalayan block, isolated six months a year. HP's first natural farming sub-division (April 2025).",
    context:
      "The Pangi landscape is a high-altitude Himalayan region in the upper reaches of Chamba district, Himachal Pradesh, between the Pir Panjal and Zanskar ranges.",
    bodyContext:
      "Marked by rugged terrain, alpine ecosystems, and extreme climate, the region remains isolated for nearly six months each year due to heavy snowfall. A short growing season, traditional farming, and dependence on indigenous livestock systems and forest resources shape livelihoods. In April 2025, Pangi was declared Himachal Pradesh's first natural farming sub-division following sustained advocacy by local traditional governing institutions, the Praja Mandal. The agroecological pathway for Pangi is rooted in building climate resilience, enhancing adaptation, and enabling mitigation across the landscape.",
    agroclimaticZone:
      "Agro-Climatic Zone IV, cold temperate to alpine Himalayan (Cold Dry) zone. Cool summers, low rainfall, severe and prolonged winters, snow-fed hydrology. Elevations from ~3,000 to over 4,000 m with skeletal soils in upper reaches and sub-mountain soils in lower valleys.",
    area: "1,60,000 Ha",
    population: "24,400",
    households: "6,100",
    villages: "60",
    keyChallenges: [
      "Long, severe winters and six months of isolation restrict farming to a short growing season and limit access to markets, services, and inputs.",
      "Small and marginal farms face high climate risk; recent crop failures from unusual weather events reduce productivity, incomes, and reliability.",
      "The shift to commercial crops has reduced traditional grain cultivation, increased dependence on government rations, and weakened food security.",
      "Declining herd sizes and rising losses from predators (snow leopards, wolves, bears) stress livestock-based livelihoods.",
      "Poor energy, transport, and digital connectivity constrain extension services, enterprise development, and market access; fuelwood dependence persists.",
      "Climate change heightens risks to snow-fed water systems.",
    ],
    lipStatus: "in_preparation",
    photos: [
      {
        src: "/images/landscapes/pangi/01.jpg",
        caption: "Pangi · Pir Panjal-Zanskar, Himachal Pradesh",
        credit: "CAT field team",
        width: 1800,
        height: 1347,
      },
      {
        src: "/images/landscapes/pangi/02.jpg",
        caption: "Pangi · Field documentation",
        credit: "CAT field team",
        width: 1800,
        height: 1192,
      },
    ],
  },

  patharpratima: {
    slug: "patharpratima",
    name: "Patharpratima",
    district: "Kakdwip subdivision, South 24 Parganas",
    region: "Sundarbans delta, West Bengal",
    stateCode: "WB",
    gloss: "Sundarbans delta block at West Bengal's southern tip. Defined by tidal channels, cyclones, and embankment vulnerability.",
    context:
      "The landscape comprises two Gram Panchayats, Digambarpur and G-Plot, with 17 inhabited villages, in Patharpratima block at the southernmost tip of West Bengal, part of the Sundarbans delta.",
    bodyContext:
      "It is a flat, low-lying alluvial deltaic plain about 4 metres above mean sea level, dissected by tidal channels, creeks and distributaries of the Ganga, with a unique mangrove-dominated ecosystem that is highly vulnerable to cyclones, tidal surges and embankment breaches. Agriculture is largely rainfed and centred on kharif paddy, while homestead vegetables, ponds, goats, poultry and cattle support household food needs. The agroecological pathway for Patharpratima is rooted in building climate resilience, enhancing adaptation and enabling mitigation across the landscape.",
    agroclimaticZone:
      "Lower Gangetic Plain Region (Agro-Climatic Zone III) and Coastal Saline Zone (WB-6); sub-tropical, hot subhumid to semi-arid eastern coastal plain, with a flat alluvial deltaic landscape of tidal creeks, estuarine channels and reclaimed embanked land",
    area: "8,300 Ha",
    population: "56,000",
    households: "11,700",
    villages: "17",
    keyChallenges: [
      "Chronic ecological vulnerability. Recurrent cyclones, tidal flooding and saline water ingress damage agriculture, settlements and natural ecosystems, and the low-lying areas depend on fragile earthen embankments.",
      "Chemical-input-led agriculture. Heavy use of synthetic fertilisers and pesticides, largely on input dealers’ advice, has degraded soil health and lowered crop yields. Soil testing is rarely done and most land stays bare after the kharif paddy harvest.",
      "Climate-sensitive, poorly diversified livelihoods result in low productivity, seasonal unemployment and distress migration.",
      "Weak physical connectivity, fragile embankments, small marketable surpluses and limited storage and processing infrastructure restrict market access and income potential.",
      "Persistent poverty, marginal landholdings and gendered vulnerabilities. Holdings below 0.5 ha make up 47 per cent of operated area in the block, and a family’s land is usually split into small separate plots, which constrains households’ capacity to adapt and invest.",
    ],
    lipStatus: "published",
    photos: [
      {
        src: "/images/landscapes/patharpratima/01.jpg",
        caption: "Patharpratima · Sundarbans delta, West Bengal",
        credit: "CAT field team",
        width: 1800,
        height: 1350,
      },
      {
        src: "/images/landscapes/patharpratima/02.jpg",
        caption: "Patharpratima · Field documentation",
        credit: "CAT field team",
        width: 1800,
        height: 1350,
      },
    ],
  },

  patratu: {
    slug: "patratu",
    name: "Patratu",
    district: "Ramgarh district",
    region: "Chotanagpur Plateau, Jharkhand",
    stateCode: "JH",
    gloss: "Humid subtropical block on Jharkhand's Chotanagpur plateau. NABARD JIVA project being scaled as a CAT landscape.",
    context:
      "Situated on Jharkhand's Chotanagpur plateau, Patratu is a humid subtropical landscape defined by the Damodar and Nalkari river systems. Despite high rainfall, the region faces seasonal water scarcity due to rapid runoff across sloping, coarse-soiled terrain.",
    bodyContext:
      "Agriculture is predominantly rainfed and smallholder-based, often limited to mono-crop paddy. Mining-related fragmentation and soil acidity further constrain productivity, while proximity to urban markets offers significant potential for high-value agro-ecological diversification. Patratu stands out as one of NABARD's most successful JIVA projects, with plans for scaling up as a CAT’s landscape. The agroecological pathway for Patratu is rooted in building climate resilience, enhancing adaptation and enabling mitigation across the landscape.",
    agroclimaticZone:
      "Eastern Plateau and Hills Region (Zone VII),A humid subtropical climate with pronounced summer and winter seasons characterises the Eastern Plateau and Hills Region (Zone VII). /  Elevation ranges from 322-988m with a mean elevation of around 430m.",
    area: "10,368 Ha",
    population: "35,700",
    households: "6,660",
    villages: "29",
    keyChallenges: [
      "Coarse soils and sloping terrain lead to rapid runoff, limiting water retention even during high rainfall.",
      "Dependence on single-crop paddy leads to seasonal unemployment and distress migration among tribal households",
      "Acidic soils with low organic carbon reduce productivity and increase erosion.",
      "Poor market access allows for middleman exploitation, and inadequate housing and disease management lead to high livestock mortality.",
      "Limited diversification and inadequate post-harvest infrastructure constrain income realisation.",
    ],
    lipStatus: "published",
    photos: [
      {
        src: "/images/landscapes/patratu/02.jpg",
        caption: "Patratu · Chotanagpur Plateau, Jharkhand",
        alt: "Patratu landscape on a monsoon morning, Ramgarh district",
        credit: "CAT field team",
        date: "2024-08-09",
        width: 1800,
        height: 1350,
      },
      {
        src: "/images/landscapes/patratu/03.jpg",
        caption: "Patratu landscape · Late monsoon · Field documentation",
        credit: "CAT field team",
        date: "2024-09-21",
        width: 1800,
        height: 1350,
      },
      {
        src: "/images/landscapes/patratu/01.jpg",
        caption: "Patratu landscape · Winter season · Field documentation",
        credit: "CAT field team",
        date: "2023-02-17",
        width: 1350,
        height: 1800,
      },
    ],
  },

  rajnagar: {
    slug: "rajnagar",
    name: "Rajnagar",
    district: "Chhatarpur district",
    region: "Bundelkhand, Madhya Pradesh",
    stateCode: "MP",
    gloss: "Rural Bundelkhand block in MP, transition zone between Central Plateau and Northern Plains. Semi-arid, Ken-river drained.",
    context:
      "Rajnagar Block is a predominantly rural block in northern Madhya Pradesh, situated in the Bundelkhand region and forming a transition zone between the Central Plateau and the Northern Plains of Chhatarpur district.",
    bodyContext:
      "The gently undulating landscape, under semi-arid conditions, is shaped by seasonal streams that drain into the Ken River system, with production dominated by rainfed agriculture and a high dependence on smallholder cultivation and wage labour. The agroecological pathway for Rajnagar is rooted in building climate resilience, enhancing adaptation and enabling mitigation across the landscape. The project landscape is a sub-area of the block: 6 villages across 4 Gram Panchayats (Bedari, Kheri, Onta Purwa and Pahadi Hiraju), covering about 3,987 ha, with 2,029 targeted households.",
    agroclimaticZone:
      "Bundelkhand Agro-Climatic Zone (Zone V) within the Central Plateau and Hills Region (Region VIII); Agro-Ecological Sub-Region 10.1 – Northern Madhya Pradesh, Bundelkhand Plateau.",
    area: "3,987 Ha",
    population: "9,043",
    households: "2,029",
    villages: "6",
    keyChallenges: [
      "A semi-arid climate, erratic monsoon, shallow, erosion-prone soils, and patchy irrigation drive chronic production and climate risks.",
      "Agriculture-dominated livelihoods with few non-farm options lead to low, volatile incomes and seasonal underemployment.",
      "Soil degradation, moisture stress, and fragmented smallholdings limit the use of inputs and investment in risk-reducing technologies.",
      "Poverty, malnutrition, gendered literacy gaps and low sex ratio deepen household-level vulnerability.",
      "Uneven access to health services, credit and markets constrains livelihood upgrading and enterprise growth.",
    ],
    lipStatus: "published",
    photos: [
      {
        src: "/images/landscapes/rajnagar/01.jpg",
        caption: "Rajnagar · Bundelkhand, Madhya Pradesh",
        credit: "CAT field team",
        width: 1800,
        height: 1350,
      },
      {
        src: "/images/landscapes/rajnagar/02.jpg",
        caption: "Rajnagar · Field documentation",
        credit: "CAT field team",
        width: 1800,
        height: 1200,
      },
    ],
  },

  vempalli: {
    slug: "vempalli",
    name: "Vempalli",
    district: "YSR Kadapa district",
    region: "Rayalaseema, Andhra Pradesh",
    stateCode: "AP",
    gloss: 'Semi-arid Deccan Plateau block in Rayalaseema. Known as the "Second Bangalore" for high-quality lemon production.',
    context:
      "The landscape comprises 16 habitations in 8 Gram Panchayats of Vempalli block, YSR Kadapa district, in the hot, semi-arid Deccan Plateau of Andhra Pradesh.",
    bodyContext:
      "Six canal-irrigated habitations grow paddy alongside lemon, sweet lime and mango, while ten borewell-irrigated habitations grow banana, lemon, cotton, and vegetables. The block was historically known as the “Second Bangalore” for its high-quality lemons. Vempalli's agroecological pathway is rooted in building climate resilience, enhancing adaptation, and enabling mitigation across the landscape.",
    agroclimaticZone:
      "Deccan Plateau (hot, semi-arid/arid) agro-climatic zone. The climate type is semi-arid tropical, characterised by hot summers and low to moderate rainfall.",
    area: "8,969 Ha",
    population: "61,344 (mandal)",
    households: "8,885",
    villages: "16 habitations",
    keyChallenges: [
      "Erratic rainfall and waterlogging in canal-irrigated areas, combined with heavy dependence on borewells, are putting pressure on groundwater. Borewells in some areas now go down 800 to 1,500 feet, and fluoride contamination is reported in some locations beyond 250 feet.",
      "Soil health is declining under input-intensive commercial cropping. Soil organic carbon is only about 0.24 per cent, fields are left bare after harvest, and intercropping and crop rotation are rare. Farmers depend largely on purchased seed, fertilisers and pesticides.",
      "Communities have no institutions to govern soil, water, common lands, or forests. Commons are degraded, and fodder and grazing have declined, which weakens livestock keeping, especially for landless and marginal households.",
      "Villages lack drying, storage, and processing facilities, so farmers have little bargaining power and depend on traders for prices and payments.",
    ],
    lipStatus: "published",
    photos: [
      {
        src: "/images/landscapes/vempalli/01.jpg",
        caption: "Vempalli · Rayalaseema, Andhra Pradesh",
        alt: "Paddy fields below the red sandstone hills of YSR Kadapa, Vempalli",
        credit: "CAT field team",
        width: 1600,
        height: 1200,
      },
      {
        src: "/images/landscapes/vempalli/02.jpg",
        caption: "Vempalli · A field walk with farmers and the landscape team",
        credit: "CAT field team",
        width: 1200,
        height: 1600,
      },
    ],
  },
};
