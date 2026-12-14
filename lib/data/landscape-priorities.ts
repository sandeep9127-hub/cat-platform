/**
 * Landscape Transformational Priorities — the high-level strategic priorities for
 * each landscape, transcribed verbatim from the CAT Fact Sheet Booklet
 * ("Agroecological Pathways from Eleven Landscapes", May 2026), and for every
 * landscape except Pangi from the CAT landscape factsheets of December 2026. These sit above
 * the concrete interventions: the "what we're aiming for" before the "how".
 *
 * Code-driven (like the rest of the landscape profile) — the closed set of 11
 * landscapes on stable 7-year plans. Keyed by the same slugs as LANDSCAPES.
 */
export const LANDSCAPE_PRIORITIES: Record<string, string[]> = {
  ahwa: [
    "Restore soil health and slopes through soil rejuvenation, bio-input centres, farm bunding, contour trenching and agroforestry.",
    "Hold monsoon water for a second crop with farm ponds, renovated wells and check dams, diversion-based and solar lift irrigation, drip systems and village water budgets.",
    "Rebuild indigenous seed and millet systems through seed champions, crop diversity blocks and an FPO-led seed and millet seed system.",
    "Raise farm incomes through vegetables, wadi orchards and livestock: trellised vegetable clusters, fruit-tree wadis, dairy, goat and poultry units with Pashu Sakhi services.",
    "Build fair markets and local value addition through a block-level FPO, processing hubs, the Dang Naturals brand, PGS certification, working capital and revolving funds.",
    "Improve nutrition through millets, nutrition education in schools and anganwadis, food-and-farming models in Ashram Shalas and community campaigns.",
    "Empower women, youth and village institutions through Krushi and Pashu Sakhis, women leaders, youth leadership cohorts, enterprise support, village INRM plans and a Multi-Actor Platform.",
  ],
  chitrakonda: [
    "Water security: Develop water resources and micro-irrigation (diversion structures, solar lifts, farm ponds) to expand rabi cultivation in a water-rich but irrigation-poor landscape.",
    "Seed sovereignty: Conserve, produce and distribute indigenous seed through breeder models and community seed banks.",
    "Crop intensification and diversification: Raise productivity and diversity in turmeric, millets, pulses, oilseeds and vegetables through intercropping and natural farming.",
    "Upland restoration: Restore degraded uplands and wastelands through agroforestry, orchards and soil and water conservation, creating perennial income.",
    "Livestock resilience: Strengthen livestock through integrated farm models, improved shelters and decentralised animal health services.",
    "Post-harvest value capture: Set up primary processing, pack houses, storage and aggregation to end distress sales and keep value in the landscape.",
    "Institutions and cadres: Build and reactivate FPOs, SHG federations, stewardship committees and community resource person cadres for community-led change.",
    "Certification and markets: Use PGS organic certification and market connectivity to turn the chemical-free base into premium income.",
  ],
  dantewada: [
    "Shift Dantewada from a rainfed, single-season agricultural system dominated by paddy to a climate-resilient, diversified tribal agroecological system centred on local consumption and nutrition.",
    "Control erosion on undulating terrain, restore soil fertility and enhance productivity through watershed works, green manuring, bio-input production and use, and adoption of agroecological techniques.",
    "Improve household nutrition and incomes to arrest migration from the landscape, by strengthening a basket of agroecological activities such as vegetable cultivation, agroforestry, horticulture, backyard poultry, goatery and fisheries.",
    "Strengthen community forest lands and NTFP value chains to reduce climate risk and diversify livelihoods and household incomes.",
    "Improve value chains of organic produce by investing in post-harvest infrastructure, aggregation capacity, organic certification, stronger FPOs and collective marketing.",
  ],
  dharashiv: [
    "Restore soil and water first through composting, moisture conservation, contour bunding and village water budgets, before pushing market-facing work.",
    "Diversify and stabilise livelihoods by changing how soybean and sugarcane are grown, through low-input intercropped millet, pulse and oilseed systems supported by fodder, goats, poultry and nutrition gardens.",
    "Strengthen local institutions and scheme convergence through SHGs, FPOs, Krishi and Pashu Sakhis, Gram Panchayats and village NRM committees, so that schemes align to soil and water work.",
    "Improve market access and value capture in sequence, through FPO-led aggregation, storage and small-scale processing once production is stable.",
    "Place women, landless households and youth at the centre, with paid ecological services, agroecology enterprises and better access to credit and insurance.",
  ],
  "khatarshnong-laitkroh": [
    "Safeguard and revitalise Indigenous Khasi food systems and biodiversity by strengthening bun, jhum and bri, restoring soil health and correcting acidity, and protecting forests, springs, rivers and pollinators.",
    "Close nutrient loops through bio-inputs, composting, green manures, agroforestry and livestock–crop integration, reducing dependence on chemical inputs.",
    "Secure water through the dry season with spring rejuvenation, farm ponds, solar pumps and soil and water conservation on community and private land.",
    "Promote diverse, nutrition-rich production of millets, tubers, vegetables, fruits and wild foods, and bring local foods into school meals.",
    "Build fair markets and local value addition through storage, processing units, NTFP hubs, PGS-India certification, haats, community cafés, working capital for cooperatives and revolving funds for SHG federations.",
    "Empower women, youth and customary institutions through Agroecology Learning Circles, Youth Dorbars, Pashu Sakhis, enterprise incubation and village INRM plans.",
    "Link agroecology with community-based tourism through homestays and community cafés that showcase Khasi food and culture.",
  ],
  mau: [
    "Prioritise household nutrition first (\"Eat First, Sell Surplus\" model) using diversified millets, pulses, vegetables, and livestock before selling surplus.",
    "Transition to diversified, climate-resilient agroecological systems using decentralised bio-input centres and community seed banks to cut costs and boost net farm income.",
    "Regenerate soil and recharge water through organic matter enhancement, recharge structures, and efficient irrigation to stabilise yields and strengthen long-term farm productivity.",
    "Develop women-led, landless-friendly livestock enterprises for household nutrition and reliable, low-risk cash flow.",
    "Build aggregation and enterprise systems to convert surplus into scalable, market-linked income growth.",
    "To foster self-esteem and dignity among the poor and marginalized by significantly reducing migration and enhancing the productivity of natural resources.",
  ],
  pangi: [
    "Strengthen climate-resilient, food-secure, and livelihood-sustaining systems that are rooted in traditional agroecological practices and adapted to extreme high-altitude conditions.",
    "Revival of climate-adapted, integrated crop–livestock–forest systems and promote indigenous high-value crops and trees to diversify livelihoods and reduce dependence on external food supplies, climate-vulnerable cash crops, and extractive resource use.",
    "Reduce climate risk while protecting fragile alpine ecosystems through community-led traditional natural resource management and the adoption of clean energy.",
    "Conserve Pangi's unique trans-Himalayan biodiversity by protecting critical habitats and species, while anchoring ecosystem stability, climate resilience, and climate-responsible sustainable tourism.",
    "Strong local institutions and community stewardship will anchor this transformation, ensuring that development pathways enhance food security, ecological integrity, and long-term resilience amid accelerating climate change.",
  ],
  patharpratima: [
    "Build a climate-resilient, self-sustaining food and livelihood system that ensures nutrition security and wellbeing of marginal households, especially women, within the ecological limits of a highly climate-vulnerable delta.",
    "Focus on sustainable food production for self-consumption rather than market-driven intensification.",
    "Restore soil health and manage soil salinity by transitioning towards agroecological practices, reducing chemical inputs, improving water harvesting and managing freshwater.",
    "Diversify livelihoods and reduce climate risk through integrated farming systems combining agriculture, livestock, fisheries and homestead production.",
    "Conserve unique local biodiversity, including mangroves and wetlands, as central to building resilience against climate risks.",
    "Place women and smallholders at the centre as primary agents of change, through strengthened institutions and access to knowledge and resources.",
  ],
  patratu: [
    "Shift to diversified, high-value agroecological production for higher per-acre returns, increased marketable surplus, and sustainable income growth.",
    "Convert rain-fed, degraded land into productive assets by harvesting rainwater, implementing precision irrigation, and regenerating soil to boost long-term yield stability and climate resilience.",
    "Scale livestock and fisheries as high-cash-flow portfolios for women, landless, and tribal households.",
    "Strengthen NTFP, orchard, and horticulture value chains through local processing and aggregation to increase value capture, margins, and rural job creation.",
    "Build FPO-led aggregation and post-harvest systems, including collection centres and grading points, to improve price realisation, reduce leakage, and enable scalable market integration.",
  ],
  rajnagar: [
    "Enable small and marginal farmers to move to self-reliant, sustainable livelihood systems adapted to local agroecological conditions, through diversified farming, risk-reducing crop and livelihood portfolios and nutrition-sensitive food production that stabilise household consumption and reduce vulnerability to climate and market shocks.",
    "Make agriculture an economically viable livelihood rather than a subsistence activity, through diversified agriculture, regenerative practices, improved water management and stronger market linkages that raise productivity, value addition and farm incomes.",
    "Build a self-reinforcing system where ecological restoration supports economic advancement: restoring soil health and moisture with bio-inputs, water harvesting and micro-irrigation, and integrating crops, trees and livestock for nutrient recycling.",
    "Enhance the well-being of women farmers and smallholders by strengthening community institutions (SHGs, the FPC, Krishi Sakhis and Pashu Sakhis) and positioning women as key drivers of the landscape transformation.",
    "Engage rural youth as service providers and entrepreneurs in solar maintenance, aggregation, logistics and other agri-based enterprises, creating local employment.",
  ],
  vempalli: [
    "Improve the quality and resilience of natural resources, with a focus on soil health, water management, biodiversity, and restoration of commons.",
    "Reduce dependence on external inputs and diversify farming systems through bio-inputs, intercropping, crop rotation, water-saving paddy practices and crop-livestock integration.",
    "Strengthen community-led governance of soil, water, common lands and forests through village NRM committees, Gram Panchayats and the Multi-Actor Platform.",
    "Improve farm incomes and make agriculture viable for youth through drying, storage, processing, stronger FPOs and collective marketing.",
    "Improve the well-being of smallholders, women and landless households through nutrition, small livestock, paid Krishi and Pashu Sakhi roles and local agroecology services.",
  ],
};
