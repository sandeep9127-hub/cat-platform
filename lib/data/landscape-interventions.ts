/**
 * Landscape interventions — verbatim from the CAT "Landscape Transformation
 * Profiles: Agroecological Pathways from Eleven Landscapes" booklet (May 2026),
 * the "Important Landscape Interventions" section of each landscape's spread.
 *
 * For all landscapes except Pangi the lists now come from the CAT landscape factsheets of
 * December 2026 (domain, intervention and description as printed; Khasi and
 * Rajnagar list interventions without domains, shown as one list).
 *
 * Editorial truth: do not paraphrase. Category names are kept as printed; the
 * UI maps each to the nearest CAT intervention category for its icon + colour.
 */

export type Intervention = { title: string; body: string };
export type InterventionGroup = { category: string; items: Intervention[] };

export const LANDSCAPE_INTERVENTIONS: Record<string, InterventionGroup[]> = {
  ahwa: [
    {
      category: "Agriculture, horticulture and agroforestry",
      items: [
        { title: "Vegetable clusters with kachha trellis", body: "900 farmers growing okra, chilli and tomato on low-cost trellises on 5 gunthas each." },
        { title: "Vegetable clusters with semi-permanent trellis", body: "600 farmers growing bitter gourd, ridge gourd and spiny gourd on durable trellis nets." },
        { title: "Custom Hiring Centres", body: "Five centres run by the FPO or SHG federations renting small farm machinery." },
        { title: "FPO-led seed system", body: "Two hubs processing, grading and storing indigenous paddy, pulse and vegetable seed." },
        { title: "Community seed champions", body: "35 village seed champions conserving, multiplying and exchanging indigenous seed." },
        { title: "Millet seed system", body: "An FPO-run system to multiply, clean and distribute ragi, kodo and little millet seed." },
        { title: "Crop diversity blocks", body: "Ten two-acre blocks, one per Gram Panchayat, conserving local landraces of rice, millets, pulses and oilseeds." },
        { title: "Cluster-level Bio-input Resource Centres", body: "Two commercial centres, run by women or entrepreneurs, producing bio-inputs at scale." },
        { title: "GP-level Bio-input Resource Centres", body: "Ten small centres, one per Gram Panchayat, supplying bio-inputs to farmers." },
        { title: "Soil rejuvenation", body: "Green manure, compost and bio-decomposers on 3,000 ha to restore soil organic carbon." },
        { title: "Modified wadi horticulture", body: "2,000 wadis of fruit and multipurpose trees on 0.2 ha each, with intercrops." },
        { title: "Women-run nurseries", body: "Three SHG nurseries raising grafted fruit and forest saplings." },
        { title: "Processing and value-addition hubs", body: "Two hubs for cleaning, de-hulling, drying and milling millets, pulses and vegetables." },
      ],
    },
    {
      category: "Forestry and NTFP",
      items: [
        { title: "Community forest nurseries", body: "Two nurseries supplying native saplings for plantation in all 10 Gram Panchayats." },
        { title: "Native-species plantation", body: "200 ha of native, NTFP-yielding species on common and forest-edge land." },
        { title: "NTFP value-chain hub", body: "A hub to grade, process and sell honey, amla, bamboo, mahua and tamarind collected by women." },
      ],
    },
    {
      category: "Livestock",
      items: [
        { title: "Livestock purchase fairs", body: "Five block-level fairs to buy quality milch animals and goats with veterinary screening." },
        { title: "Poultry mother units", body: "Ten brooding units run by Pashu Sakhis and SHG entrepreneurs supplying chicks." },
        { title: "Vaccine storage and Pashu Sakhi services", body: "A block-level vaccine and medicine store and village animal health care by Pashu Sakhis." },
        { title: "Two-animal dairy units", body: "400 units linked to Vasudhara Dairy milk-collection routes." },
        { title: "50-bird poultry units", body: "800 backyard units for marginal households." },
        { title: "100-bird poultry units", body: "200 units for women-led enterprises." },
        { title: "5+1 goat units", body: "180 units for landless and marginal women." },
        { title: "10+1 goat units", body: "140 units for households with access to fodder." },
      ],
    },
    {
      category: "Natural resource management",
      items: [
        { title: "Village water budgeting", body: "Seasonal water budgets in all 35 villages to match crops to available water." },
        { title: "Electric lift irrigation", body: "25 group schemes, each commanding 4 to 6 ha of private land." },
        { title: "Drip irrigation", body: "Drip systems for 1,000 vegetable and orchard farmers through GGRC." },
        { title: "Small-plot drip irrigation", body: "400 micro-irrigation sets for plots of 5 to 10 gunthas." },
        { title: "Soil conservation on private land", body: "Farm bunds and contour trenches on 2,400 ha of private cropland." },
        { title: "Farm ponds", body: "180 lined farm ponds storing monsoon runoff for a second crop." },
        { title: "Diversion-based irrigation", body: "Five gravity-fed systems on perennial streams, run by water user associations." },
        { title: "Community well renovation", body: "70 community wells renovated for irrigation." },
        { title: "Check dam renovation and desilting", body: "30 check dams and earthen dams desilted to improve recharge." },
      ],
    },
    {
      category: "Biodiversity",
      items: [
        { title: "People's Biodiversity Registers", body: "Registers and Biodiversity Management Committees in all 35 villages." },
      ],
    },
    {
      category: "Energy",
      items: [
        { title: "Household biogas", body: "400 biogas units for livestock-owning households, cutting fuelwood use." },
        { title: "Community solar lift irrigation", body: "15 solar lift systems, each commanding 8 to 10 ha." },
      ],
    },
    {
      category: "Nutrition",
      items: [
        { title: "Nutrition in schools and anganwadis", body: "Nutrition gardens, millet recipes and food education in 60 schools and anganwadis." },
        { title: "Community nutrition campaigns", body: "Women-led campaigns covering all 10 Gram Panchayats three times over seven years." },
        { title: "Food and farming models in schools", body: "Integrated food and farming models in eight Ashram Shalas and residential schools." },
      ],
    },
    {
      category: "Common services",
      items: [
        { title: "FFS learning materials", body: "Learning materials for 35 village Farmer Field Schools." },
        { title: "Print materials", body: "Gujarati and Dangi guides and flipbooks for schools, staff, Sakhis and officials." },
        { title: "Audio-visual outreach", body: "Six video and audio modules for WhatsApp, screenings and radio." },
        { title: "Soil testing laboratory", body: "A block-level laboratory issuing soil health cards on a fee-for-service basis." },
        { title: "Weather and soil-moisture stations", body: "Five stations providing village-level agro-advisories." },
      ],
    },
    {
      category: "Markets and finance",
      items: [
        { title: "PGS certification", body: "Low-cost group certification for 3,000 natural and agroecological farmers." },
        { title: "Dang Naturals brand", body: "Packaging, branding and market development for millets, pulses and vegetables." },
        { title: "Working capital for the FPO", body: "Working capital for the block-level FPO to buy members’ produce." },
        { title: "Revolving fund for dairy units", body: "A fund at the FPO that advances the subsidy share for dairy units." },
        { title: "Revolving fund for goat units", body: "A fund at the FPO that advances the cost of goat units until the subsidy arrives." },
        { title: "Women's thrift and credit cooperative", body: "Seed capital for a women-led cooperative lending for inputs, livestock and enterprise." },
      ],
    },
    {
      category: "Institutions and technical assistance",
      items: [
        { title: "Village records (e-PRA)", body: "Participatory village profiles and maps for all 35 villages." },
        { title: "Village INRM plans", body: "Ridge-to-valley natural resource plans in all 35 villages, feeding the GPDP." },
        { title: "FFS demonstration farms", body: "35 village demonstration farms, 15 of them developed into model farms." },
        { title: "FFS soil testing kits", body: "Basic soil testing kits for every Farmer Field School." },
        { title: "FFS moisture meters", body: "Hand-held moisture meters for every Farmer Field School." },
        { title: "Training of SHG entrepreneurs", body: "14 training and exposure batches for SHG members running centres and enterprises." },
        { title: "SHG nursery training", body: "Training for eight SHGs in raising fruit-tree nurseries." },
        { title: "Animal husbandry demonstrations", body: "Ten demonstrations on housing, fodder, health and breeding by Pashu Sakhis." },
        { title: "Women leaders programme", body: "Seven batches of capacity building and exposure for women leaders of SHGs and the FPO." },
        { title: "Cluster marketing events", body: "Seven cluster events on marketing for farmers, SHGs and the FPO." },
        { title: "Krushi Sakhi training", body: "Training of 35 Krushi Sakhis in agroecological farming." },
        { title: "Krushi Sakhi monthly meetings", body: "Monthly meetings for Krushi Sakhis to share and learn." },
        { title: "Krushi Sakhi exposure visits", body: "Annual exposure visits for all 35 Krushi Sakhis." },
        { title: "Krushi Sakhi honorarium", body: "Honorarium for 35 Krushi Sakhis in Phase 1; they earn from their services thereafter." },
        { title: "Pashu Sakhi training", body: "Training of 20 Pashu Sakhis in livestock care and ethno-veterinary practice." },
        { title: "Pashu Sakhi monthly meetings", body: "Monthly meetings for Pashu Sakhis to share and learn." },
        { title: "Pashu Sakhi exposure visits", body: "Annual exposure visits for all 20 Pashu Sakhis." },
        { title: "Pashu Sakhi honorarium", body: "Honorarium for 20 Pashu Sakhis in Phase 1; they earn from their services thereafter." },
        { title: "Training of NRM volunteers", body: "Training for NREGA mates and Rojgar Sewaks in INRM planning and mapping." },
        { title: "INRM plan incentive", body: "An incentive to volunteers for each completed village INRM plan." },
        { title: "Biodiversity volunteers", body: "Honorarium for 35 biodiversity volunteers in Phase 1." },
        { title: "Gram Sabha and GP training", body: "12 cluster trainings on the GPDP, convergence and VB-G RAM G planning." },
        { title: "Training of government functionaries", body: "Seven trainings for line-department staff on agroecology and convergence." },
        { title: "Multi-Actor Platform", body: "A landscape platform linking Gram Sabhas, GPs, the FPO, SHGs and government departments." },
        { title: "Block-level FPO", body: "A farmer-producer company with collection, grading, packaging and cold storage." },
        { title: "Community Leadership Programme", body: "Three cohorts of 20 women and youth leaders for FPO, GP and cadre roles." },
        { title: "Entrepreneurship development", body: "150 micro-enterprises owned by women and youth." },
        { title: "Awards and innovation fund", body: "Awards for local champions and seed funding for community-led innovations." },
      ],
    },
  ],

  chitrakonda: [
    {
      category: "Agriculture, Horticulture & Agroforestry",
      items: [
        { title: "Crop Intensification", body: "Millets, Pulses and Oilseeds: Poly-cropping of pulses, little millet and oilseeds on 1,865 ha in place of single-crop uplands." },
        { title: "Rice-Fallow Cultivation", body: "Green Gram and Bengal Gram: Short-duration rabi pulses on 531 ha of rice fallows, using residual soil moisture." },
        { title: "Turmeric Intensification through Poly-cropping", body: "Turmeric-based poly-cropping on 460 ha." },
        { title: "Breeder Seed Model and Indigenous Seed System", body: "A 25-acre seed production and processing unit, run through the FPO, to conserve and multiply indigenous landraces." },
        { title: "Soil Health", body: "Pre-Monsoon Dry Sowing and Green Manuring: 2,325 ha covered to build soil organic matter." },
        { title: "Bio-Manure Centres (Enterprise Model)", body: "10 entrepreneur-run centres, two in each Gram Panchayat, for local bio-input supply." },
        { title: "Household Vermicompost Units", body: "1,997 households." },
        { title: "Organic Certification through PGS", body: "2,325 ha under Participatory Guarantee System certification for premium markets." },
        { title: "Organic Vegetable Clusters", body: "300 ha of cluster-based organic vegetable cultivation." },
        { title: "Nutrition Gardens", body: "1,597 households, with women as the target group, for household dietary diversity." },
      ],
    },
    {
      category: "Forestry & NTFP",
      items: [
        { title: "Silvicultural Agroforestry", body: "Nurseries and Plantation: 500 ha of fruit and multipurpose trees on uplands, supplied by 3 nurseries of quality planting material." },
      ],
    },
    {
      category: "Natural Resource Management",
      items: [
        { title: "Pipe-Based Diversion Irrigation and Micro-Irrigation", body: "125 units of solar lift and stream-based diversion irrigation from springs and streams." },
        { title: "Solar Energy Water Carts", body: "19 mobile solar carts for water access." },
        { title: "Community Micro-River Lift Projects", body: "100 community lift irrigation projects with 5 HP electric or solar pumps." },
      ],
    },
    {
      category: "Livestock Management",
      items: [
        { title: "Multi-Layer Integrated Backyard Farms", body: "2,068 household farms combining poultry, small ruminants, vegetables and fodder." },
        { title: "Goat Shelter Development and Feed Management", body: "2,567 low-cost goat shelters." },
        { title: "Decentralised Vaccination System", body: "A community animal health cadre with vaccine storage units, carriers and clinical kits." },
        { title: "Indigenous Poultry Brooding Unit", body: "2 brooding units to supply healthy chicks to backyard rearers." },
      ],
    },
    {
      category: "Fisheries",
      items: [
        { title: "Integrated Farm Ponds", body: "100 farm ponds combining fish with fruit plants, vermicompost and low-cost irrigation." },
      ],
    },
    {
      category: "Post-Harvest, Markets & Technology",
      items: [
        { title: "Centralised Custom Hiring Centres and Farm Mechanisation", body: "5 centres, one in each Gram Panchayat." },
        { title: "IoT Soil-Moisture and Hyperlocal Weather Advisory Network", body: "One landscape-wide network of soil-moisture and weather devices." },
        { title: "Primary Processing", body: "Movable Units: 42 movable units for primary processing at the doorstep." },
        { title: "Central Aggregation and Storage Infrastructure", body: "5 Gram Panchayat-level godowns managed by the FPO." },
        { title: "Functional Pack Houses", body: "30 pack houses with collection and storage, six in each Gram Panchayat." },
        { title: "Battery-Operated Electric Vending Carts", body: "30 carts supplied to Water User Associations for local selling." },
        { title: "FPO Working Capital Fund", body: "Rs 120 lakh, provided as debt." },
      ],
    },
    {
      category: "Institutions & Capacity Building",
      items: [
        { title: "Capacity Building, Exposure, IEC and Community Cadres", body: "Training and exposure for farmers, lead and master farmers, Pashu Sakhis and Krishi Sakhis." },
        { title: "Multi-Actor Platform (MAP) and Community Leadership Programme", body: "One programme across the five Gram Panchayats." },
        { title: "Entrepreneurship Development Programme", body: "Rs 100 lakh for youth, women and local entrepreneurs." },
        { title: "Landscape Innovation and Recognition Fund", body: "Rs 242.50 lakh for innovations, awards and recognition." },
      ],
    },
  ],

  dantewada: [
    {
      category: "Agriculture, Horticulture & Agroforestry",
      items: [
        { title: "Seed Systems and Vegetable Clusters", body: "Strengthen local seed and sapling systems and develop vegetable clusters to improve access to indigenous varieties, nutrition and household incomes." },
        { title: "Bio-inputs and Shared Machinery", body: "Set up bio-input resource centres and custom hiring centres so that farmers, especially women, have low-cost organic inputs and suitable farm equipment." },
        { title: "Tree Integration", body: "Promote fruit and multipurpose trees on uplands and private forest rights land to build long-term household assets and income." },
        { title: "Soil Building", body: "Support green manuring with soil testing and lime/organic amendments, and NADEP compost tanks, to rebuild soil organic matter and reduce external inputs." },
      ],
    },
    {
      category: "Nutrition & Fisheries",
      items: [
        { title: "Nutrition Gardens and Fish Production", body: "Promote homestead nutrition gardens, local processing of indigenous foods and community nutrition promotion, and support farm pond and community tank fish production, to improve diets and incomes." },
      ],
    },
    {
      category: "Livestock management",
      items: [
        { title: "Cattle Sheds and Small Ruminant Support", body: "Support households with improved cattle sheds, with urine collection for bio-inputs, and with goat management to strengthen livestock incomes." },
        { title: "Poultry, Breed Improvement and Animal Health", body: "Promote backyard poultry and breed improvement units, and strengthen animal health services through Pashu Sakhis, vaccine storage and kits." },
      ],
    },
    {
      category: "Natural resource management",
      items: [
        { title: "Irrigation on Private Land", body: "Support efficient irrigation through lift, drip and sprinkler systems to enable a second crop." },
        { title: "Soil and Water Conservation on Commons", body: "Treat common lands with soil and water conservation works and build community irrigation sources to control erosion and recharge groundwater." },
      ],
    },
    {
      category: "Forestry, NTFP & Biodiversity",
      items: [
        { title: "Forest Regeneration and NTFP Plantation", body: "Support community-led forest regeneration and households with mahua and other NTFP plantations, backed by sustainable management practices." },
        { title: "NTFP Harvesting and Value Addition", body: "Improve income from mahua and other NTFPs through better harvesting tools, drying and storage, solar dryers and simple household processing." },
        { title: "Biodiversity Documentation", body: "Document local varieties, breeds and habitats, and set up a crop diversity block to guide conservation and planting choices." },
      ],
    },
    {
      category: "Post-harvest, Processing, Markets & Ecotourism",
      items: [
        { title: "Aggregation, Storage and Processing", body: "Strengthen Bhoomgaadi FPC through value addition and warehousing facilities to reduce post-harvest losses and improve price realisation." },
        { title: "Certification and Market Linkages", body: "Support group certification, a weekly haat for organic produce, and market research and buyer linkages to improve value capture." },
        { title: "Community Homestay", body: "Pilot one community-owned agri/eco-tourism homestay linked to local food, agroecological farms and tribal culture." },
      ],
    },
    {
      category: "Energy",
      items: [
        { title: "Household Biogas", body: "Install biogas units in livestock-owning households for clean cooking fuel, less drudgery for women, and slurry for soil enrichment." },
      ],
    },
    {
      category: "Institutional strengthening",
      items: [
        { title: "Producer Institutions and Working Capital", body: "Strengthen Bhoomgaadi FPC and women-led SHGs through market research, business development and a working-capital credit line for aggregation and enterprise." },
        { title: "Multi-Actor Platform", body: "Bring community leaders and stakeholders together to adapt the plan and take priorities forward." },
        { title: "Innovation and Recognition Fund", body: "Support emerging innovations, awards and recognition, and learning events identified during implementation." },
      ],
    },
    {
      category: "Knowledge Building",
      items: [
        { title: "Community Cadres and Capacity Building", body: "Train a cadre of Krishi Sakhis, Pashu Sakhis and biodiversity volunteers, supported by exposure visits, to provide last-mile advice." },
        { title: "Climate Information and Advisory", body: "Provide weather and crop advisories to farmers and run awareness campaigns to support agroecological practices and climate risk management." },
      ],
    },
    {
      category: "Rural Enterprise Incubation",
      items: [
        { title: "Entrepreneurship Programme", body: "Support women, youth and community-based businesses through training, mentoring and market linkages." },
      ],
    },
  ],

  dharashiv: [
    {
      category: "Agriculture, Horticulture & Agroforestry",
      items: [
        { title: "Climate-Resilient Cropping", body: "Promote millet and pulse-based intercropping and regenerative practices on major crops to reduce input dependence, mitigate weather risks, and stabilise yields." },
        { title: "Seed Systems", body: "Improve access to drought-tolerant and indigenous varieties through seed kits and community seed banks, reducing dependence on external markets." },
        { title: "Bio-inputs and Shared Machinery", body: "Make local bio-inputs and farm machinery available through community-managed centres to lower costs and drudgery." },
        { title: "Tree Integration", body: "Promote fruit and multipurpose trees on private land to build long-term livelihood assets and biomass." },
      ],
    },
    {
      category: "Nutrition",
      items: [
        { title: "Homestead Nutrition Gardens", body: "Support households, especially women and landless families, to grow fruit and vegetables for better nutrition." },
      ],
    },
    {
      category: "Livestock management",
      items: [
        { title: "Small Ruminant & Poultry Systems", body: "Enhance cash incomes through Pashu Sakhi-led health services, breed improvement, and goat and backyard poultry units." },
        { title: "Fodder & Housing", body: "Address fodder scarcity through fodder development and community fodder banks, and upgrade animal housing." },
      ],
    },
    {
      category: "Natural resource management",
      items: [
        { title: "Soil Organic Carbon (SOC) Restoration", body: "Rebuild soil structure and moisture-holding capacity through composting, residue retention and green manuring, replacing chemical inputs with on-farm bio-inputs." },
        { title: "Water Security & Budgeting", body: "Treat common lands, adopt micro-irrigation and implement village water budgeting to align crop plans with water availability." },
      ],
    },
    {
      category: "Biodiversity",
      items: [
        { title: "People's Biodiversity Register", body: "Document local varieties, breeds and habitats through village committees to guide conservation and planting choices." },
      ],
    },
    {
      category: "Post-harvest, Processing & Markets",
      items: [
        { title: "Aggregation, Storage and Processing", body: "Establish FPO and women's group-led facilities for aggregation, storage and small-scale processing to reduce losses and improve price realisation." },
        { title: "Certification and Market Linkages", body: "Support group certification and buyer linkages to improve value capture for agroecological produce." },
      ],
    },
    {
      category: "Energy",
      items: [
        { title: "Clean Energy & Biogas", body: "Introduce biogas units, village slurry pits and small-scale solar for farm and household use to reduce drudgery, fuelwood use and energy costs." },
        { title: "Technology and Equipment Centres", body: "Set up a bio-input resource centre and a custom hiring centre to give farmers access to bio-inputs and farm and livestock machinery." },
        { title: "Processing and Cold Chain", body: "Support FPO and women-led cooling, processing and value addition of crop and livestock produce, and equipment for community animal health services." },
      ],
    },
    {
      category: "Institutional strengthening",
      items: [
        { title: "Producer Groups and Local Governance", body: "Strengthen women-led SHGs, producer groups and FPOs, and Gram Panchayats and village NRM committees, to link plans with schemes and credit." },
        { title: "Multi-Actor Platform", body: "Bring community leaders and stakeholders together to adapt the plan and take priorities forward." },
      ],
    },
    {
      category: "Knowledge Building",
      items: [
        { title: "Capacity Building and Extension", body: "Build farmer field schools and a cadre of Krishi Sakhis and Pashu Sakhis, backed by a landscape service centre for decentralised support." },
        { title: "Climate Information and e-PRA", body: "Use village mapping and weather information to support advisories and Gram Panchayat planning." },
      ],
    },
    {
      category: "Rural Enterprise Incubation",
      items: [
        { title: "Entrepreneurship Programme", body: "Support women and youth to start and run agroecology-based enterprises through training and handholding." },
      ],
    },
  ],

  "khatarshnong-laitkroh": [
    {
      category: "Interventions",
      items: [
        { title: "Agroecological demonstration plots", body: "240 farmer-hosted plots of one acre to test and spread low-input practices in bun, jhum and home gardens." },
        { title: "Bio-Resource Centres", body: "20 village centres producing and selling bio-inputs and advising farmers." },
        { title: "Soil testing kits", body: "20 portable kits at the BRCs for plot-specific advice on acidity and nutrients." },
        { title: "Custom Hiring Centres", body: "20 community-run centres renting machinery suited to small hill plots, reducing drudgery." },
        { title: "Seed entrepreneurs", body: "40 seed keepers, mostly women, conserving and supplying indigenous varieties, including millets." },
        { title: "Solar water pumps", body: "40 pumps for dry-season irrigation without diesel or grid power." },
        { title: "Village storage centres", body: "40 village stores so that farmers need not sell at harvest prices." },
        { title: "Agro-processing units", body: "Two units for millet flour, dried fruit and honey, run by producer cooperatives." },
        { title: "Vegetable clusters with trellises", body: "250 farmers growing chayote, beans and gourds on semi-permanent trellises." },
        { title: "Soil rejuvenation", body: "Lime, compost and green manure on 300 ha to correct acidity and rebuild fertility." },
        { title: "Community nurseries", body: "Five nurseries supplying native planting material for restoration, fodder and pollinator gardens." },
        { title: "Community-led forest regeneration", body: "400 ha of native planting on community land, led by BMCs and village councils." },
        { title: "NTFP hubs", body: "Three cooperative hubs to clean, dry, grade and pack honey, bay leaf and wild pepper." },
        { title: "Fodder development", body: "Fodder grasses, shrubs and trees in all 40 villages to cut feed costs." },
        { title: "Pigsty retrofits", body: "160 improved pigsties for hygiene, lower disease and better manure use." },
        { title: "Vaccine storage and Pashu Sakhis", body: "A cold store and 40 trained Pashu Sakhis providing village-level animal health care." },
        { title: "Backyard poultry", body: "450 household units of 20 birds, mainly for women-headed and poorer households." },
        { title: "Poultry mother units", body: "Four women-run brooding centres supplying vaccinated chicks." },
        { title: "Community fish sanctuaries", body: "17 sanctuaries along the Umiew and other rivers and streams to protect native fish." },
        { title: "Community homestays", body: "30 homestays offering farm visits, village walks and local food, with youth as guides." },
        { title: "Spring protection and rejuvenation", body: "40 springs with treated recharge areas for more water in the dry season." },
        { title: "Community farm ponds", body: "60 ponds storing monsoon runoff for dry-season irrigation." },
        { title: "Soil conservation on private land", body: "Bunds, terraces and hedgerows on 150 ha of farmers' sloping fields." },
        { title: "Pollinator gardens and beekeeping", body: "15 gardens of native flowering plants with community beekeeping." },
        { title: "School meal programme with local foods", body: "Local and underused foods in meals for about 2,000 children in 40 schools." },
        { title: "School kitchen gardens", body: "40 gardens supplying school meals and teaching children how food is grown." },
        { title: "Micro-weather stations", body: "Six stations providing local weather data and agro-advisories." },
        { title: "IEC and digital advisory", body: "Field guides, videos and WhatsApp advisories in Khasi." },
        { title: "Working capital for cooperatives", body: "Bank-financed working capital for six agroecology cooperatives to buy members' produce at harvest." },
        { title: "Revolving funds for SHG federations", body: "Revolving funds in four women's SHG federations for small enterprise loans." },
        { title: "Weekly haat upgrades", body: "Three existing haats upgraded for direct sales of agroecological produce." },
        { title: "Market research", body: "A study of demand, prices and channels for local products." },
        { title: "Community café marketing", body: "Digital marketing for three community cafés serving local food." },
        { title: "PGS-India group certification", body: "Low-cost group certification for 1,500 farmers." },
        { title: "Multi-Actor Platform", body: "A landscape platform linking Dorbars, BMCs, CBOs and government departments for convergence." },
        { title: "Agroecology Learning Circles", body: "Four cluster circles with 280 farmers co-creating and testing solutions." },
        { title: "Youth Dorbars", body: "40 village youth forums on agroecology, biodiversity and food." },
        { title: "Enterprise incubation", body: "Two cohorts of 25 entrepreneurs, with seed funding for the strongest ten." },
        { title: "Village resource profiles and INRM plans", body: "Participatory resource maps and natural resource plans in all 40 villages." },
        { title: "Training of individuals", body: "557 sessions for farmers, Pashu Sakhis, seed keepers, beekeepers, artisans and youth." },
        { title: "Training of CBOs and cooperatives", body: "237 sessions on enterprise management, bookkeeping, marketing and governance." },
        { title: "Awards, recognition and innovation", body: "Annual awards for local champions and pilots of promising innovations." },
      ],
    },
  ],

  mau: [
    {
      category: "Agriculture, Horticulture & Agroforestry",
      items: [
        { title: "Floriculture and Net Shade", body: "Marigold and rose growing for the Chitrakoot temple market and protective net-shade structures for high-value, off-season vegetables." },
      ],
    },
    {
      category: "Biodiversity",
      items: [
        { title: "Tapovan Native Tree Orchards", body: "Community native tree orchards that supply bio-input material, store carbon and restore habitat." },
      ],
    },
    {
      category: "Common services for all value chains",
      items: [
        { title: "Community Mobilisation and Extension", body: "Annual Kisan Sammelan, audio-visual extension van and learning materials to spread agroecological practices." },
        { title: "Knowledge Hubs", body: "Community Resource and Learning Centres as permanent venues for training, information and documentation." },
        { title: "Weather Monitoring and E-PRA", body: "Village rain gauges and electronic participatory rural appraisal with GIS mapping for climate-informed planning." },
        { title: "FPO Working Capital", body: "Lump-sum working capital to strengthen the business activities of the farmer producer organisation." },
      ],
    },
    {
      category: "Energy",
      items: [
        { title: "Solar-Powered Systems and Custom Hiring Centres", body: "Solar drinking water, cold-press oil extraction, irrigation pumps and flour milling, and affordable farm mechanisation services, budgeted as one technology and clean energy line." },
      ],
    },
    {
      category: "Forestry & NTFP",
      items: [
        { title: "NTFP Value Chain", body: "Community drying, grading and marketing of amla, mahua and gudmar to raise income, reduce losses and reward conservation." },
        { title: "Bund Plantation", body: "Native trees on field bunds and boundaries for soil protection, fodder, fuelwood and carbon storage." },
      ],
    },
    {
      category: "Livestock Management",
      items: [
        { title: "Animal Health Camps", body: "Vaccination, deworming and screening camps for disease prevention and higher productivity." },
        { title: "Goat Housing", body: "Climate-resilient, low-cost sheds to reduce kid mortality and heat stress." },
        { title: "Goatry Support", body: "Starter goat flocks for ultra-poor households for livelihood generation." },
        { title: "Goat Resource Centre", body: "Cluster-level hub for vaccine storage, breeding support, training and market information." },
        { title: "Pasture Restoration", body: "Restoration of village pasture with native grasses and fodder trees for fodder security and soil protection." },
      ],
    },
    {
      category: "Market",
      items: [
        { title: "Buyer-Seller Meets", body: "Seasonal meets linking producer groups with institutional buyers for price certainty." },
        { title: "Organic Haat", body: "Organic and agroecological produce sections in weekly markets run by women producer groups." },
        { title: "Collection Centres and Market Study", body: "Village-level collection centres and a scoping study for better price realisation." },
      ],
    },
    {
      category: "NRM Community",
      items: [
        { title: "Check Dams", body: "Masonry and earthen check dams to slow runoff and recharge groundwater." },
        { title: "Dohas", body: "Sunken ponds in drainage lines to capture runoff, recharge groundwater and support multi-season cropping." },
        { title: "Restoration of Water Structures", body: "Rejuvenation of traditional tanks, check dams and gabions to recover lost storage and community water security." },
        { title: "Field Bunding", body: "Contour field bunding to hold soil and moisture on sloping farmland." },
        { title: "Community and Injection Wells", body: "New community wells for shared irrigation and injection wells to recharge groundwater." },
        { title: "Participatory Groundwater Monitoring", body: "Observation wells that let communities track groundwater and agree extraction limits." },
      ],
    },
    {
      category: "NRM Private",
      items: [
        { title: "Micro-Irrigation", body: "Sprinkler systems on private farmland to raise water-use efficiency and enable extra crops." },
      ],
    },
    {
      category: "Nutrition",
      items: [
        { title: "Climate-Smart Crop Demonstration", body: "Natural farming demonstration plots with millet, pulse and vegetable diversification, managed by lead farmers, to improve soil health, nutrition and farm profitability." },
        { title: "Prakritik Krishi Kendra cum Seed Bank", body: "Women-led bio-input and community seed centre to reduce input costs, restore soil biology and strengthen local seed security." },
        { title: "Nano-Orchards", body: "Compact guava, amla and lemon orchards for small and marginal households, for nutrition and a second income stream." },
        { title: "Climate-Resilient Vegetables", body: "Drought-tolerant gourds, beans and tubers with preservation, for year-round dietary diversity and household income." },
        { title: "Institutional Nutrition Gardens", body: "Gardens in schools and anganwadis for experiential learning and dietary supplementation." },
      ],
    },
    {
      category: "Technical Assistance-1",
      items: [
        { title: "Pashu Sakhi Cadre", body: "Trained community livestock first-responders for last-mile animal care and income from services." },
        { title: "Training of Trainers and Cadre Training", body: "Capacity building of field staff and community cadres, including training in climate-smart crop practices." },
      ],
    },
    {
      category: "Technical Assistance-2",
      items: [
        { title: "Women Producer Groups", body: "Women producer groups for collective production, finance and market access." },
        { title: "Village Development Committees", body: "Strengthening of village committees for participatory planning and management of common resources." },
        { title: "Multi-Actor Platform and Community Leadership", body: "Landscape-level platform and leadership programme that links villages, departments, markets and knowledge." },
        { title: "Leadership Training", body: "Business and governance training for FPO board members and collection centre in-charges." },
        { title: "Exposure Visits", body: "Study tours to successful agroecological models for farmers and community leaders." },
        { title: "Enterprise Development", body: "Dedicated support to set up viable, environmentally friendly enterprises led by women and youth." },
        { title: "Project Overheads and Staff", body: "Project management, administration and staffing across the project period." },
        { title: "Innovation and Recognition Fund", body: "Landscape fund to back and recognise local innovations." },
      ],
    },
  ],

  pangi: [
    {
      category: "Agriculture, Horticulture & Agroforestry",
      items: [
        { title: "Dissemination of Integrated Scientific Horticulture Approaches", body: "To improve orchard productivity, optimise input use, reduce costs, and strengthen climate-resilient and environmentally sustainable incomes." },
        { title: "Promotion of Cultivation of Traditional Crops", body: "Strengthened farming practices and community seed banks to enhance seed security, improve productivity, strengthen household food self-reliance, and generate income from climate-adapted crops." },
        { title: "Promoting the cultivation of medicinal plants", body: "Farmer capacity building, nursery development, and collective aggregation to enhance productivity, diversify incomes, and support sustainable use of local biodiversity." },
      ],
    },
    {
      category: "Natural Resource Management",
      items: [
        { title: "Reviving traditional Kuhls", body: "Community-led restoration to enhance irrigation efficiency, strengthen agro-biodiversity management, and build climate-resilient agriculture." },
      ],
    },
    {
      category: "Forestry & NTFP",
      items: [
        { title: "Promoting sustainable harvesting, cultivation, and aggregation of NTFPs through FPOs", body: "To improve price realisation, strengthen forest-based livelihoods, and ensure conservation of high-value medicinal and aromatic species." },
        { title: "Forest Area Regeneration through Plantation of Native NTFPs and high-value tree species", body: "To restore biodiversity, strengthen ecological resilience, and support sustainable forest-based livelihoods." },
      ],
    },
    {
      category: "Livestock Management",
      items: [
        { title: "Strengthening the traditional Adhwari livestock system", body: "Local extension facilitators and predator-proof shelters to improve animal health, milk quality, livestock survival, and the resilience and safety of high-altitude pastoral livelihoods." },
        { title: "Pasture development", body: "Regeneration of degraded alpine pastures to enhance fodder availability, improve livestock productivity, and strengthen ecological resilience." },
        { title: "Strengthening wool- and dairy-based value addition", body: "To increase incomes and sustain traditional pastoral livelihoods." },
      ],
    },
    {
      category: "Biodiversity",
      items: [
        { title: "Strengthening community-led management of Biodiversity Heritage Sites and identifying OECM hotspots", body: "To conserve high-altitude biodiversity while sustaining traditional livelihoods." },
      ],
    },
    {
      category: "Nutrition",
      items: [
        { title: "Introducing nutrient-rich, high-altitude-adapted crops in kitchen gardens with improved greenhouse integration", body: "To enable year-round vegetable cultivation, enhance household nutrition, reduce dependence on distant markets, and strengthen food self-sufficiency." },
      ],
    },
    {
      category: "Energy & Infrastructure",
      items: [
        { title: "Upgrading traditional water mills (Gharats) with improved technologies", body: "To enhance milling efficiency, reduce drudgery, strengthen local food security, and sustain renewable, community-managed energy systems." },
      ],
    },
    {
      category: "Other Livelihood Sources",
      items: [
        { title: "Promoting rural and eco-tourism", body: "Capacity building of homestay owners to create alternative livelihoods and ensure sustainable tourism development." },
      ],
    },
  ],

  patharpratima: [
    {
      category: "Agriculture, Horticulture & Agroforestry",
      items: [
        { title: "Agroecological Transition", body: "Support households in small patches to move from chemical paddy to natural, diversified farming with indigenous seed kits and bio-inputs, guided by Krishi sakhi-led soil testing." },
        { title: "Integrated Farming (Paddy–Fish–Duck)", body: "Convert waterlogged paddy plots through land shaping into climate-resilient integrated plots." },
        { title: "Custom Hiring Centres", body: "Give farmers shared access to electric, solar-chargeable mini power tillers, reapers and threshers." },
      ],
    },
    {
      category: "Nutrition",
      items: [
        { title: "Homestead Nutrition Gardens and Fruit Trees", body: "Support households, especially women, with nutrition gardens, fruit saplings and vegetables on farm-pond bunds for year-round nutrition." },
        { title: "Community and Group Seed Banks", body: "Strengthen seed banks in each GP and village to keep climate-resilient indigenous seed in local hands." },
        { title: "School Gardens", body: "Set up school gardens with rainwater harvesting and student Climate Cadres in schools." },
      ],
    },
    {
      category: "Livestock management",
      items: [
        { title: "Goat, Garole Sheep and Poultry", body: "Provide goats to landless and marginal households, improved goat sheds and vaccination, Garole sheep units, Desi and Kuroiler poultry, parent stock units and improved goat breed centres." },
        { title: "Cattle Sheds and Fodder", body: "Improve cattle sheds with dung and urine collection, along with household fodder plots." },
      ],
    },
    {
      category: "Fisheries",
      items: [
        { title: "Pond Polyculture", body: "Promote Indian Major Carp and small indigenous species in homestead ponds, with nursery ponds supplying fingerlings locally." },
        { title: "Crab Fattening and Hatchery", body: "Introduce cage-based crab fattening and rejuvenate the existing G-Plot catfish hatchery." },
      ],
    },
    {
      category: "Natural resource management",
      items: [
        { title: "Vermicompost and Farm Ponds", body: "Set up household vermicompost units and farm ponds to replace chemical fertiliser and store rainwater." },
        { title: "Embankment Protection", body: "Plant mangroves and multipurpose trees along coastal and riverine embankments through women-led mangrove protection groups." },
      ],
    },
    {
      category: "Biodiversity",
      items: [
        { title: "People’s Biodiversity Register", body: "Prepare a register for the landscape, with biodiversity planning and monitoring." },
      ],
    },
    {
      category: "Post-harvest, Processing & Markets",
      items: [
        { title: "Alor Thikana FPC", body: "Upgrade the women-led FPC’s warehouse, support a sales team and provide working capital." },
        { title: "Weekly Haats", body: "Prepare a haat development plan and upgrade a haat in each GP." },
      ],
    },
    {
      category: "Energy",
      items: [
        { title: "Clean Energy", body: "Install household biogas plants, solar irrigation pumps for farmers, and solar-integrated grain cleaning, packaging and colour sorting machinery for the Alor Thikana FPC." },
        { title: "Vaccine Cold Chain", body: "Set up a solar-powered vaccine cold chain with portable carriers for Pashu sakhis." },
      ],
    },
    {
      category: "Institutional strengthening",
      items: [
        { title: "Multi-Actor Platform", body: "Bring communities, government and other stakeholders together to anchor convergence and take the plan forward." },
        { title: "Innovation and Recognition Fund", body: "Back emerging ideas and recognise farmers, women’s groups and community institutions." },
      ],
    },
    {
      category: "Knowledge Building",
      items: [
        { title: "Community Cadre and Farmer Field Schools", body: "Place a Krishi sakhi, Pashu sakhi and Matsya mitra in each village, plus haat CRPs, and run farmer field schools and exposure visits." },
        { title: "Climate Advisories and IEC", body: "Provide weather and crop advisories, GP climate contingency plans, village advisory boards and IEC material in Bengali and English." },
      ],
    },
    {
      category: "Rural Enterprise Incubation",
      items: [
        { title: "Entrepreneurship Programme", body: "Support women, youth and community enterprises to start and run agroecology-based enterprises." },
      ],
    },
  ],

  patratu: [
    {
      category: "Agriculture, Horticulture & Agroforestry",
      items: [
        { title: "Improved Rice (SRI, DSR or Line Transplanting)", body: "Young-seedling transplanting, direct seeding or line transplanting with alternate wetting and drying to raise yields, save water and seed, and cut methane." },
        { title: "Vegetable Clusters", body: "Organised off-season vegetable production with collective marketing for diversified income, improved nutrition, and climate-resilient livelihoods." },
      ],
    },
    {
      category: "Forestry & NTFP",
      items: [
        { title: "NTFP Value Addition", body: "Community processing of forest produces to increase tribal incomes and promotes sustainable forest management." },
        { title: "WADI Orchard Expansion", body: "Diversified orchards with intercropping for stable incomes, degraded land restoration, and carbon sequestration." },
      ],
    },
    {
      category: "Livestock",
      items: [
        { title: "Piggery Promotion", body: "Improved pig rearing systems for high-return livelihoods and enhanced protein nutrition." },
        { title: "Goat Rearing", body: "Scientific goat management to reduce mortality and strengthen household financial security." },
      ],
    },
    {
      category: "Fisheries",
      items: [
        { title: "Fisheries Development", body: "Sustainable aquaculture in ponds and mine pits for income generation and protein access." },
      ],
    },
    {
      category: "NRM - Private",
      items: [
        { title: "Bio-Resource Production", body: "Women-led bio-input production to restore soil fertility and reduce chemical dependency." },
        { title: "Soil Reclamation", body: "Liming, bunding and organic amendments on 1,500 acres (about 600 ha; 300 acres in Phase 1, 1,200 in Phase 2) of acidic, degraded upland to restore soil and yields." },
      ],
    },
    {
      category: "NRM - Community",
      items: [
        { title: "Rainwater Harvesting", body: "Community water budgeting and harvesting structures for groundwater recharge and climate-resilient agriculture." },
      ],
    },
    {
      category: "Biodiversity",
      items: [
        { title: "Biodiversity Registers", body: "Community documentation of agrobiodiversity to conserve traditional varieties and strengthen stewardship." },
      ],
    },
    {
      category: "Market",
      items: [
        { title: "FPO Strengthening", body: "Strengthening farmer collectives for aggregation, improved price realisation, and better market access." },
        { title: "Mango Processing", body: "Women-led fruit processing enterprises for value addition and year-round income generation." },
      ],
    },
    {
      category: "Institutional",
      items: [
        { title: "Community Resource Persons", body: "Training local agroecology facilitators for last-mile advisory and climate-resilient farming support." },
      ],
    },
    {
      category: "Agritech",
      items: [
        { title: "Weather Monitoring", body: "Automated weather stations to enable climate-informed farming decisions and reduce crop risks." },
      ],
    },
  ],

  rajnagar: [
    {
      category: "Interventions",
      items: [
        { title: "Agriculture Extension, training and capacity building support to households", body: "All 2,029 targeted households are supported through training and extension support" },
        { title: "Vegetable cluster development", body: "Multi-layer (trellis) vegetable farming with 400 farmers, two vegetable nurseries and drip irrigation for 500 farmers." },
        { title: "Wheat, mustard, groundnut and black gram value chains", body: "Organic and agroecological production clusters, PGS certification on 300 ha and clean-energy processing units." },
        { title: "Bio-input Resource Centre, village units and tool banks", body: "A landscape-level BRC, bio-input production units and tool banks in all 6 villages, run by women, youth and SHGs." },
        { title: "Agroecological extension through Krishi Sakhis and FFS", body: "A cadre of 20 Krishi Sakhis and 6 Farmer Field Schools for last-mile advisory on agroecological practices." },
        { title: "Cluster-level seed production", body: "Women- and youth-led seed production of wheat (including Kathiya and C306), mustard, groundnut and black gram, with two community seed banks." },
        { title: "Agro-horti orchards and bund/backyard plantation", body: "100 agro-horti units of 0.20 ha (50 project-funded, 50 through convergence) and tree planting with 500 households." },
        { title: "Soil health rejuvenation and soil testing", body: "A soil rejuvenation package for 1,400 farmers (700 per phase) and portable soil testing units in all 6 villages." },
        { title: "Millet-based food systems pilot", body: "Revival of kodo, kutki and other millets with 200 households across the 4 Gram Panchayats." },
        { title: "Women-led integrated one-acre model", body: "Integrated agri-horti-livestock farming for 1,500 women farmers (750 per phase), with exposure visits for 1,000 farmers." },
        { title: "Community forest regeneration", body: "About 10,000 saplings in each of the 4 GPs (40,000 in all) on common lands and forest fringes." },
        { title: "Livestock extension through Pashu Sakhis", body: "15 Pashu Sakhis and 4 Livestock Rearers Field Schools reaching about 1,250 livestock-rearing households." },
        { title: "Goat farming", body: "Improved goat sheds and feed support for 250 small and marginal households (120 in Phase 1, 130 in Phase 2)." },
        { title: "Farm ponds", body: "100 earthen farm ponds (50 per phase) for water harvesting on private land." },
        { title: "Community water harvesting and SWC on commons", body: "Rainwater harvesting and village water budgets in all 6 villages; desilting and repair of check-dams and ponds." },
        { title: "BMCs and People’s Biodiversity Registers", body: "Strengthening Biodiversity Management Committees and preparing registers in 2 Gram Panchayats." },
        { title: "Crop diversity blocks", body: "10 crop diversity blocks to conserve and propagate traditional varieties." },
        { title: "Solar irrigation pumps", body: "200 solar pumps replacing diesel pumps, with training for 50 youth technicians." },
        { title: "Community nutrition education", body: "Nutrition gardens, nutrition champions, Anganwadi worker training and a nutrition toolkit, reaching about 800 households." },
        { title: "Community Leadership Programme", body: "Building village institutions and community leaders to own and carry forward the agroecological transition." },
        { title: "FPC strengthening and working capital", body: "FPC personnel, business planning and marketing support, and working capital for aggregation and input supply." },
        { title: "Entrepreneurship Development Programme", body: "Business plans, access to finance and FPC linkages for entrepreneurs from SHGs and rural youth." },
        { title: "Landscape Innovation and Recognition Fund", body: "About 5% of project cost for innovations, awards and recognition for farmers, women’s groups and institutions." },
      ],
    },
  ],

  vempalli: [
    {
      category: "Agriculture, Horticulture & Agroforestry",
      items: [
        { title: "Climate-Resilient Cropping", body: "Promote diversified cropping through seed kits for intercropping and border crops, ecological pest management, green manuring and crop rotation to regenerate soil and stabilise yields." },
        { title: "Climate-Smart Paddy", body: "Promote Alternate Wetting and Drying and the System of Rice Intensification to reduce groundwater use and methane emissions." },
        { title: "Seed Systems and Bio-inputs", body: "Set up a seed bank for traditional vegetable seed and community-managed bio-input centres to lower input costs." },
        { title: "Tree Integration", body: "Promote fruit and multipurpose trees on private land to build long-term livelihood assets." },
      ],
    },
    {
      category: "Nutrition",
      items: [
        { title: "Homestead Nutrition Gardens", body: "Support households, especially women, with garden kits and awareness on nutrition and indigenous foods." },
      ],
    },
    {
      category: "Livestock management",
      items: [
        { title: "Small Ruminant & Poultry Systems", body: "Support landless and poorest households with small ruminant and backyard poultry units, backed by community animal healthcare through Pashu Sakhis." },
        { title: "Fodder & Housing", body: "Improve fodder availability and cattle sheds to close the nutrient loop between livestock and crops." },
      ],
    },
    {
      category: "Natural resource management",
      items: [
        { title: "Soil and Water Conservation", body: "Treat commons and slopes and recharge groundwater near borewells to improve water security and control erosion." },
        { title: "Commons and Forest Regeneration", body: "Regenerate degraded commons and forest fringes with native fruit and fodder species to support biodiversity and ease human-wildlife conflict." },
      ],
    },
    {
      category: "Biodiversity",
      items: [
        { title: "People's Biodiversity Register", body: "Document local varieties, breeds and habitats through village committees to guide conservation and planting choices." },
      ],
    },
    {
      category: "Post-harvest, Processing & Markets",
      items: [
        { title: "Aggregation, Drying and Processing", body: "Establish FPO-managed drying, aggregation and processing facilities to reduce post-harvest losses and prevent distress sales." },
        { title: "Certification and Market Linkages", body: "Support group certification, a weekly haat, buyer linkages and working capital for FPOs to improve value capture." },
      ],
    },
    {
      category: "Energy",
      items: [
        { title: "Household Biogas", body: "Install biogas units in livestock-owning households for clean cooking fuel, less drudgery for women, and slurry for soil enrichment." },
        { title: "Clean Energy for Community Services", body: "Provide clean energy and basic equipment to support community animal healthcare through Pashu Sakhis." },
      ],
    },
    {
      category: "Institutional strengthening",
      items: [
        { title: "Producer Groups and Local Governance", body: "Strengthen producer groups and FPOs, Gram Panchayats and village NRM committees to link plans with schemes and credit." },
        { title: "Multi-Actor Platform", body: "Bring community leaders and stakeholders together to adapt the plan and take priorities forward." },
      ],
    },
    {
      category: "Knowledge Building",
      items: [
        { title: "Capacity Building and Extension", body: "Build a cadre of Krishi Sakhis and Pashu Sakhis, backed by a soil testing laboratory and a landscape service centre for decentralised advice." },
        { title: "Climate Information and e-PRA", body: "Use village mapping, advisory boards and weather information to support crop advisories and Gram Panchayat planning." },
      ],
    },
    {
      category: "Rural Enterprise Incubation",
      items: [
        { title: "Entrepreneurship Programme", body: "Support women and youth to start and run agri-allied enterprises through training and handholding." },
      ],
    },
  ],
};
