import fs from 'fs';
import path from 'path';
import { Article, Category, Author, Source, Comment, Bookmark, Subscriber, IngestionLog, NewsPlatformStats } from '../src/types';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Ensure data directory and file exist
function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(DB_FILE)) {
    const initialDb = getSeedData();
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), 'utf-8');
  }
}

interface DatabaseSchema {
  articles: Article[];
  categories: Category[];
  authors: Author[];
  sources: Source[];
  comments: Comment[];
  bookmarks: Bookmark[];
  subscribers: Subscriber[];
  ingestionLogs: IngestionLog[];
}

// Read database
export function readDb(): DatabaseSchema {
  ensureDb();
  try {
    const content = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(content) as DatabaseSchema;
    
    // Auto-update schemas or missing entries dynamically to support 52 channels
    const seeded = getSeedData();
    let updated = false;
    
    if (!parsed.sources || parsed.sources.length < 35) {
      parsed.sources = seeded.sources;
      updated = true;
    }
    if (!parsed.categories || parsed.categories.length < 11) {
      parsed.categories = seeded.categories;
      updated = true;
    }
    
    if (updated) {
      fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
    }
    
    return parsed;
  } catch (error) {
    console.error('Failed to read database, returning fresh seed data:', error);
    return getSeedData();
  }
}

// Write database
export function writeDb(data: DatabaseSchema): void {
  ensureDb();
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error('Failed to write database:', error);
  }
}

// --- INFINITE NEWS FEED GENERATOR TEMPLATES ---
const CATEGORY_TEMPLATES: Record<string, {
  titles: string[];
  summaries: string[];
  contents: string[];
  tags: string[][];
  impactRange: [number, number];
  sentiments: ('positive' | 'negative' | 'neutral')[];
  takeaways: string[][];
  contexts: string[];
}> = {
  'politics': {
    titles: [
      'Bilateral Defense Accord Signed to Bolster Maritime Border Security',
      'Parliament Approves Landmark Digital Anti-Monopoly Trade Regulations',
      'Bipartisan Committee Reaches Accord on Critical Infrastructure Budgets',
      'Supreme Court Rules on Central Digital Voting Rights Act Mandates',
      'Bilateral E-Commerce Easing Compact Signed to Clear Port Backlogs'
    ],
    summaries: [
      'Two major regional powers signed a mutual defense pact targeting integrated coastal patrols and safe lanes.',
      'A historic legislation vote establishes strict anti-trust rules for global search engines and app stores.',
      'A multi-billion dollar bipartisan program outlines high-speed rail, smart grid, and rural fiber-optic upgrades.',
      'The highest court upheld state authority in implementing biometric voter validation scanners.',
      'A commercial pact was finalized by secretaries today, targeting faster clearances for electronic components.'
    ],
    contents: [
      'In a coordinated push at the Geneva Summit, diplomats and defense ministers from 22 nations have successfully signed the Maritime Safety Accord. The agreement implements joint naval exercise timetables, creates safe maritime lanes, and integrates drone detection technologies.',
      'A historic legislative vote passed a comprehensive anti-monopoly trade bill today. Under the new frameworks, tech giants will face unprecedented structural auditing, and can no longer restrict third-party billing networks in proprietary app marketplaces.',
      'The national budget commission has successfully brokered a comprehensive structural renewal act. The historic funding will upgrade regional power grids to handle heavy wind input, fund major high-speed rail links, and deploy deep-water irrigation networks.',
      'The national Supreme Court has delivered its final ruling on the modern representation bill. In a 7-2 decision, the justices ruled that biometric-ready voter registration cards do not violate privacy rights, standardizing polling digital scanners.',
      'A key commercial easing pact was formally signed by commerce secretaries today. Industry federations predict this will trigger a massive surge in regional micro-component exports and significantly clear backlogs across deep-sea cargo harbors.'
    ],
    tags: [
      ['Diplomacy', 'Defense', 'Security'],
      ['Antitrust', 'Regulation', 'Tech Law'],
      ['Infrastructure', 'Energy', 'Economy'],
      ['Supreme Court', 'Voting Rights', 'Governance'],
      ['Trade', 'Commerce', 'Cargo']
    ],
    impactRange: [7, 9],
    sentiments: ['neutral', 'positive', 'positive', 'neutral', 'positive'],
    takeaways: [
      ['Joint naval protocols established for safe trade lanes.', 'Integrated satellite surveillance networks shared across borders.', 'Implementation set to begin over the next quarter.'],
      ['Search engines and app marketplaces audited for search bias.', 'Mandatory third-party checkout integrations enforced.', 'Fines up to 8% of global revenue for violations.'],
      ['Bipartisan funding allocates $450B for smart energy grids.', 'High-speed rail corridor links top metropolitan zones.', 'Creates over 40,000 skilled engineering and construction roles.'],
      ['Upholds state authority to implement biometric validation registries.', 'Grants provided to replace outdated regional voting hardware.', 'Ensures physical auditable paper trail backup for electronic voting.'],
      ['Clears commercial tariffs on essential silicon board imports.', 'Expedited port clearance lanes for green-tech logistics.', 'Anticipated to cut shipping bottlenecks by up to 35%.']
    ],
    contexts: [
      'This treaty follows a series of regional marine standoffs earlier this fiscal year.',
      'This follows multiple consumer advocacy litigations against major software stores.',
      'This marks the single largest structural public works package approved in modern history.',
      'The ruling provides clarity ahead of next autumn’s critical regional ballots.',
      'This marks the culmination of two years of diplomatic and tariff negotiations.'
    ]
  },
  'india': {
    titles: [
      'ISRO Flawlessly Inserts Aditya-L3 Planetary Probe into Permanent Orbit',
      'Digital India Initiative Deploys Advanced Multi-Lingual AI Services',
      'National Semi-Conductor Mission Approves Massive Fabrication Fab',
      'Finance Ministry Reports Landmark Growth in Digital Payment Ledger Volumes',
      'Bande Bharat Ultra-Speed Rail Corridors Set for Next Expansion Phase'
    ],
    summaries: [
      'The Indian Space Research Organisation has successfully placed Aditya-L3 in a halo orbit to study galactic cosmic rays.',
      'The public program launches speech-to-text AI models in 18 official regional languages to aid rural banking.',
      'A state-of-the-art semiconductor fab facility has been approved for construction in Gujarat, partnering with global chip makers.',
      'UPI transactions hit a record monthly volume, indicating deep penetration of cashless commerce in small towns.',
      'The railway ministry announces 12 new high-speed routes connecting tier-2 industrial hubs with primary ports.'
    ],
    contents: [
      'The Indian Space Research Organisation (ISRO) has accomplished a flawless insertion of its Aditya-L3 probe into its designated halo orbit around the Lagrangian point. Equipped with high-energy cosmic spectrographs, the satellite will capture real-time interstellar dust and magnetic fields, enhancing space weather forecasting accuracy.',
      'In a massive stride for digital inclusion, the Ministry of Electronics & IT has launched its flagship neural translation portal. Using indigenous deep learning models trained on diverse regional datasets, the platform lets rural citizens access public banking and agricultural markets via native voice queries in 18 local languages.',
      'The Cabinet has approved a joint venture to build a mega-scale semiconductor fabrication plant in Gujarat. The project, funded partly under the National Semiconductor incentive scheme, will manufacture 28nm and 40nm power-delivery microcontrollers, establishing domestic supply lines for automotive and space hardware.',
      'The National Payments Corporation of India (NPCI) has released latest transaction reports. Monthly Unified Payments Interface (UPI) transaction counts surged past a milestone ledger, showing massive adoption of tap-to-pay and offline voice pod devices in rural retail businesses.',
      'The Ministry of Railways has finalized route maps for the next generation of indigenously built high-speed express trains. The upcoming lines feature advanced collision-avoidance systems, aerodynamically optimized nosecones, and fully integrated smart sensors to connect key tier-2 manufacturing hubs.'
    ],
    tags: [
      ['ISRO', 'Space Research', 'Aditya-L3'],
      ['Digital India', 'AI', 'Public Service'],
      ['Semiconductors', 'Manufacturing', 'Supply Chain'],
      ['Fintech', 'UPI', 'Digital Payments'],
      ['Railways', 'Infrastructure', 'Vande Bharat']
    ],
    impactRange: [8, 10],
    sentiments: ['positive', 'positive', 'positive', 'positive', 'positive'],
    takeaways: [
      ['Aditya-L3 probe successfully reaches designated Lagrangian halo orbit.', 'Three spectrographs online for mapping high-energy cosmic radiation.', 'Data will be shared globally with the solar physics federation.'],
      ['Indigenous AI models support voice and text processing in 18 languages.', 'Fully integrated into rural cooperative banking portals.', 'Designed to process queries with low latency over 3G and 4G networks.'],
      ['Gujarat fab receives joint venture approval with state backing.', 'Aims to produce 50,000 wafers per month by late 2027.', 'Directly addresses global microcontroller supply dependencies.'],
      ['UPI volumes hit all-time records across rural and semi-urban hubs.', 'Offline digital payments grow by 45% year-on-year.', 'Biometric UPI payment pods deployed for senior citizens.'],
      ['12 new high-speed railway corridors approved for nationwide construction.', 'Trains feature advanced collision prevention and energy regeneration.', 'Reduces travel time between industrial hubs by up to 50%.'],
    ],
    contexts: [
      'This milestone builds on the stellar successes of Chandrayaan-3 and Aditya-L1 missions.',
      'The deployment is expected to significantly reduce documentation barriers for local artisans.',
      'This initiative marks India’s entry into global commercial-grade silicon fabrication.',
      'Fintech growth has transformed small-scale trade and enabled credit access in rural zones.',
      'This expansion represents a massive leap in sustainable transport logistics.'
    ]
  },
  'world': {
    titles: [
      'G20 Economic Summit Finalizes Global Digital Trade Logistics Treaty',
      'International Court Outlines Stricter Maritime Navigation Safety Charters',
      'Global Food Security Initiative Launches Sovereign Dry-Crop Granary Reserves',
      'Joint Peacekeeping Force Dispatched to Monitor Border Buffer Zones',
      'United Nations Convenes Global Forum on Shared Aquifer Water Rights'
    ],
    summaries: [
      'World leaders at the G20 summit signed an agreement establishing digitized border invoicing to lower shipping costs.',
      'A new maritime security tribunal draft details severe penalties for unregulated deep-sea shipping carriers.',
      'An international consortium commits $8B to deploy drought-resistant seed vaults in arid farming regions.',
      'A coalition of neutral nations deploys border observers to supervise transition corridors.',
      'Delegates from 60 countries gather to draft the first shared underground reservoir resource management treaty.'
    ],
    contents: [
      'The G20 Summit has concluded with a landmark digital trade treaty. The accord mandates fully digitized customs ledgers and paperless cargo manifest transfers across participating ports, which logistics experts estimate will reduce global friction costs by billions annually.',
      'The maritime security tribunal at Hamburg has published its updated ocean navigation guidelines. The binding draft tightens ship registration tracking, increases safety fines, and mandates the installation of automatic transponders to curb dark-fleet cargo activities in international channels.',
      'In response to erratic rainfall patterns, the Global Food Security Alliance has mobilized an $8 billion agricultural program. The funds will construct safe, specialized regional grain vaults stocked with climate-resilient crop strains, securing food access for over 50 million citizens.',
      'A multi-national peacekeeping contingent has completed deployment along critical border transition lines. Acting under a direct regional mandate, the unified observers are tasked with patrolling demilitarized corridors and verifying compliance with ceasefires.',
      'The United Nations has inaugurated a summit on transboundary groundwater management. With aquifers supplying over half of domestic drinking water globally, the conference seeks to implement cooperative pumping limits and prevent industrial pollution of underground reserves.'
    ],
    tags: [
      ['G20', 'Trade', 'Diplomacy'],
      ['Maritime', 'Shipping', 'Regulation'],
      ['Agriculture', 'Food Security', 'Climate Adaptation'],
      ['Peacekeeping', 'Global Security', 'Diplomacy'],
      ['UN', 'Water Security', 'Environment']
    ],
    impactRange: [7, 9],
    sentiments: ['neutral', 'neutral', 'positive', 'neutral', 'positive'],
    takeaways: [
      ['Digital trade protocols signed by G20 finance ministers.', 'Customs manifests integrated into a secure cross-border network.', 'Estimated to boost global shipping speed by up to 18%.'],
      ['Strict safety rules enforced for bulk cargo carriers.', 'Transponder shutdowns in international waters will result in automatic port bans.', 'Joint coast guard taskforces stationed to monitor channel compliance.'],
      ['$8B committed for regional dry-crop seed vaults.', 'Initial reserves deployed in drylands across sub-Saharan Africa.', 'Focuses on millet, sorghum, and drought-resistant legume varieties.'],
      ['Observers stationed at critical border corridors.', 'Regular monitoring reports submitted directly to the global security council.', 'Buffer zones fully demilitarized under the signed treaty.'],
      ['Aquifer summits seek to prevent cross-border reservoir depletion.', 'Standardized water quality testing protocols established.', 'Equitable resource allocation models proposed for shared river basins.']
    ],
    contexts: [
      'This agreement follows years of commercial disputes over customs paper workflows.',
      'The regulations respond to a rising number of coastal shipping safety incidents.',
      'Global grain markets have experienced extreme price volatility in recent months.',
      'The monitoring mission was activated following diplomatic mediation last month.',
      'Groundwater depletion has emerged as a major geopolitical risk factor this decade.'
    ]
  },
  'business': {
    titles: [
      'Central Banks Coordinate Policy Shift on Interest Rate Baselines',
      'Global Automotive Giants Announce Mega-Merger for Next-Gen Fleets',
      'Retail Tech Platforms Report Historic Surge in E-Commerce Volumes',
      'Venture Capital Group Launches $5B Deep-Tech Commercialization Fund',
      'Manufacturing Conglomerate Announces Transition to Fully Circular Sourcing'
    ],
    summaries: [
      'Leading central banks signal a synchronized easing phase to bolster industrial capital expenditures.',
      'Two of the largest automotive conglomerates unite to co-develop solid-state batteries and autonomous cargo vans.',
      'Digital commercial transactions show unprecedented momentum in grocery and hardware sectors.',
      'A leading investment syndicate structures a fund targeting quantum computing and synthetic biology startups.',
      'The consumer goods manufacturer commits to sourcing 100% recycled packaging and compostable polymers.'
    ],
    contents: [
      'A coordinated policy briefing from top central banks has signaled a major economic turn. Citing stabilized structural inflation metrics, central bankers announced a synchronized interest rate adjustment, aiming to stimulate capital borrowing and private sector development.',
      'In a industry-defining transaction, two leading automotive entities have completed a blockbuster joint merger. The unified corporate structure will dedicate massive research capital to mass-manufacture high-density solid-state batteries and deploy autonomous delivery fleets.',
      'Quarterly commercial performance reports show a massive rise in consumer digital sales. E-commerce platforms registered strong growth, driven by rapid automated deliveries and integrated AI shopping assistants that guide household purchasing decisions.',
      'A premier capital alliance has announced the close of a $5 billion deep-tech investment fund. The fund will supply early-stage and series-A growth equity to promising innovators in commercial quantum algorithms, nuclear fusion research, and synthetic biology.',
      'One of the worlds leading consumer manufacturing firms has unveiled its full circularity strategy. Under the new program, the company will phase out virgin oil-based polymers by late next year, replacing all packaging with certified compostable fibers and recycled marine plastics.'
    ],
    tags: [
      ['Finance', 'Central Banks', 'Macroeconomics'],
      ['Mergers', 'Automotive', 'Solid-State Tech'],
      ['Retail', 'E-Commerce', 'Consumer Tech'],
      ['Venture Capital', 'Deep Tech', 'Startups'],
      ['Business', 'Circularity', 'Sustainability']
    ],
    impactRange: [6, 8],
    sentiments: ['positive', 'positive', 'positive', 'positive', 'positive'],
    takeaways: [
      ['Central banks align rate cuts to lower commercial borrowing costs.', 'Move designed to stimulate long-term industrial investment.', 'Global markets respond with strong gains across manufacturing stocks.'],
      ['Blockbuster merger creates a global automotive giant valued at $140B.', 'Shared research facility to develop mass-market solid-state batteries.', 'Autonomous cargo van pilot launches scheduled for early next year.'],
      ['Digital commerce volumes show strong growth in household segments.', 'Same-day micro-fulfillment centers cut logistics costs by 22%.', 'AI-assisted checkout conversion rates reach historical highs.'],
      ['$5B deep-tech fund closes, focusing on nuclear fusion and quantum software.', 'Selected startups to receive direct lab testing facilities and compute credits.', 'Strategic partnerships established with top global research universities.'],
      ['Virgin plastic packaging to be phased out across all product lines.', 'Sourcing operations transition to marine recycled polymers.', 'Expected to cut corporate carbon footprint by 38%.'],
    ],
    contexts: [
      'This shift follows several quarters of tight fiscal baselines to curb inflation.',
      'The deal is expected to trigger similar consolidations in the electric transport space.',
      'Consumers have increasingly favored automated subscription models for retail goods.',
      'Deep tech investments have shown high resilience despite wider startup market corrections.',
      'Corporate green regulations have driven firms to embrace sustainable sourcing models.'
    ]
  },
  'technology': {
    titles: [
      'Next-Gen Solid State Drive Architectures Achieve Breakthrough Read Speeds',
      'Quantum Network Router Successfully Tests Entangled Packet Routing',
      'Global Semiconductor Foundry Unveils Advanced 1.4nm Photolithography Tools',
      'Open-Source Cyber Alliance Releases Decentralized Encryption Library',
      'Consumer Tech Consortium Unveils Universal Smart Home Device Protocol'
    ],
    summaries: [
      'New PCIe Gen 6 solid-state drives double previous throughput ceilings, ideal for model training.',
      'Research labs successfully route entangled quantum packets over standard fiber links with low decoherence.',
      'The leading silicon foundry details 1.4nm manufacturing processes using high-numerical-aperture EUV scanners.',
      'Cryptographers release a post-quantum public-key cryptography protocol to protect against future decryption risks.',
      'Over 200 electronics brands launch unified smart home standards to ensure seamless cross-brand operations.'
    ],
    contents: [
      'Storage manufacturers have demonstrated the next frontier of SSD technology. Utilizing novel PCIe Gen 6 channels and stacked 3D NAND configurations, the new storage architectures achieve sustained transfer rates of 28 GB/s, dramatically accelerating model loading speeds for enterprise servers.',
      'In a major step toward a secure quantum web, research teams have successfully demonstrated entangled packet routing. The newly developed quantum optical routers managed to transmit entangled photons through standard underground fiber arrays with zero link decoherence.',
      'A leading silicon fabrication giant has officially released design rules for its upcoming 1.4nm lithography node. Utilizing advanced High-NA EUV machinery, the factory plans to pack over 300 billion transistors on a single chip, driving massive computational power.',
      'The Cryptographic Security Alliance has released an open-source, post-quantum cryptographic software library. The code employs lattice-based mathematical equations designed to withstand future quantum-assisted brute-force decryption attacks.',
      'A global consortium representing top consumer tech brands has finalized its updated smart home standards. The protocol uses mesh networking to let security systems, smart lights, and thermostats communicate locally without relying on external cloud servers.'
    ],
    tags: [
      ['Hardware', 'Storage', 'SSDs'],
      ['Quantum Web', 'Networking', 'Physics'],
      ['Semiconductors', 'High-NA EUV', 'Hardware'],
      ['Cybersecurity', 'Cryptography', 'Open Source'],
      ['Smart Home', 'IoT', 'Consortium']
    ],
    impactRange: [7, 9],
    sentiments: ['positive', 'positive', 'positive', 'positive', 'positive'],
    takeaways: [
      ['PCIe Gen 6 solid-state drives double memory bus bandwidth.', 'Optimized for massive data analytics and machine learning applications.', 'Commercial availability scheduled for early next year.'],
      ['Entangled photons successfully routed over 15 kilometers of urban fiber.', 'Quantum routers achieve 99.4% transmission fidelity.', 'Establishes foundation for unhackable cryptographic communication networks.'],
      ['1.4nm semiconductor node fabrication planned to launch in late 2027.', 'EUV machines allow single-exposure pattern printing at smaller dimensions.', 'Provides a 30% speed boost over current 3nm components.'],
      ['Lattice-based encryption tools released to open-source communities.', 'Specifically engineered to resist Shor’s algorithm decryption.', 'Adopted by major cloud vendors for secure virtual database tunneling.'],
      ['Universal home standard enables fully local, offline smart mesh networking.', 'Solves interoperability conflicts between competing tech brands.', 'Mandatory security updates enforced for all compliant devices.'],
    ],
    contexts: [
      'Storage architectures have been under pressure to keep pace with rapid processor speeds.',
      'This research is a crucial component of national long-term secure communications programs.',
      'The news comes as competition in high-end silicon fabrication reaches peak intensity.',
      'Security agencies have urged organizations to transition to post-quantum standards.',
      'The IoT market has long suffered from proprietary software silos.'
    ]
  },
  'ai': {
    titles: [
      'Frontier Neural Model Achieves State-of-the-Art Reasoning Milestones',
      'Autonomous Agents Co-Develop New Bio-Compostable Packaging Material',
      'AI-Powered Medical Diagnostic Engine Receives Regulatory Clearance',
      'Tech Alliance Unveils Unified Dataset Watermarking Security Standard',
      'Robotics Laboratory Integrates Vision-Language-Action Models in Humanoids'
    ],
    summaries: [
      'A newly trained large language model outperforms humans in advanced mathematical proof and logic benchmarks.',
      'A system of autonomous AI agents designs a high-strength polymer that decomposes naturally within months.',
      'An advanced oncology scanner receives clinical green light after proving 99.2% accuracy in lung nodule screening.',
      'Leading AI companies establish a cooperative standard to watermark and trace training dataset ownership.',
      'Humanoid robots demonstrate advanced complex manipulation skills, navigating home kitchens and picking objects.'
    ],
    contents: [
      'AI research labs have announced the release of their next-generation reasoning model. Utilizing advanced reinforcement learning and tree-search algorithms, the system demonstrates expert-level reasoning in graduate-level chemistry, physics, and complex programming tasks.',
      'Using a collaborative array of digital agents, materials scientists have discovered an eco-friendly bio-compostable polymer. The AI agents simulated millions of molecule combinations in parallel, producing a high-strength compound that decomposes entirely in organic soil.',
      'In a major milestone for smart medicine, a clinical AI scanner has received official regulatory approval. Trained on millions of high-resolution radiology scans, the deep neural model acts as an automated co-pilot for radiologists, highlighting early-stage nodules.',
      'A coalition of top frontier model developers has announced the "Dataset Provenance Standard." The framework embeds cryptographically secure metadata into public texts and images, letting content creators declare and verify opt-out flags for machine learning crawlers.',
      'Robotics researchers have demonstrated humanoids powered by integrated Vision-Language-Action (VLA) neural nets. The robots can interpret vague voice instructions, reason about spatial surroundings, and perform complex household tasks with remarkable dexterity.'
    ],
    tags: [
      ['AI Reasoning', 'Machine Learning', 'Frontier Models'],
      ['AI Materials', 'Sustainability', 'Deep Learning'],
      ['Health Tech', 'Oncology', 'AI Diagnostic'],
      ['Data Security', 'Watermarking', 'Copyright'],
      ['Robotics', 'VLA Models', 'Humanoids']
    ],
    impactRange: [8, 10],
    sentiments: ['positive', 'positive', 'positive', 'neutral', 'positive'],
    takeaways: [
      ['New reasoning model solves 92% of competitive math benchmarks.', 'Employs real-time search and reasoning tokens to verify outputs.', 'API access launched immediately for scientific computing fields.'],
      ['Autonomous agent workflows simulate and discover sustainable polymer.', 'Decomposes completely in under 90 days with zero toxic residue.', 'Commercial manufacturing tests set to begin in partner facilities.'],
      ['AI diagnostic tool approved for clinical hospital deployment.', 'Reduces early-stage lung screening false-negative rates by 40%.', 'Operates locally on secured hospital server arrays.'],
      ['Universal watermarking standard maps dataset ownership records.', 'Allows secure, verifiable content opt-outs for training crawlers.', 'Adopted by top stock photography and publisher groups.'],
      ['VLA-powered humanoids accomplish household cleaning and picking.', 'Robots adapt dynamically to moving obstacles in real-time.', 'Commercial dev kits shipped to developers starting next month.']
    ],
    contexts: [
      'This release marks a significant shift from simple text prediction to active multi-step reasoning.',
      'Discovering new materials using manual lab techniques typically takes up to a decade.',
      'This represents the first deep-learning diagnostic assistant approved for primary screening.',
      'The standard addresses mounting copyright and licensing concerns across online creative communities.',
      'Humanoid development has accelerated due to the convergence of advanced locomotion and VLA models.'
    ]
  },
  'culture': {
    titles: [
      'Archaeologists Discover Ancient Royal Library Preserved in Silt',
      'Landmark Museum Exhibition Celebrates Fusion of Digital and Folk Art',
      'International Literary Prize Awarded to Groundbreaking Speculative Novel',
      'Restoration Experts Revive Masterpiece Painting Using Laser Spectroscopy',
      'Global Music Festival Showcases Traditional Acoustic Instruments'
    ],
    summaries: [
      'Excavations uncover hundreds of intact clay tablets containing previously unknown historical epics.',
      'The national gallery opens an interactive gallery blending ancient tapestries with interactive projection art.',
      'A translation of an experimental novel wins top literary honors for its intricate structure.',
      'Conservators successfully remove centuries of grime from a Renaissance canvas, revealing vibrant original pigments.',
      'An annual cultural gathering highlights rare string and percussion instruments from across central Asia.'
    ],
    contents: [
      'Archaeologists working in Mesopotamia have uncovered a spectacular royal archive preserved inside ancient river silt. Excavation teams have recovered over 400 complete cuneiform tablets, containing unknown historical chronicles and poetic epics.',
      'The National Museum of Art has launched a groundbreaking summer exhibition. The gallery pairs classical hand-woven tapestries with generative digital algorithms and motion sensors, creating responsive, animated visual environments.',
      'The International Book Prize has been awarded to a celebrated experimental translator and author. The winning novel explores multigenerational memory through a complex, interactive narrative structure, praised by the judges as a literary triumph.',
      'Using non-destructive laser spectroscopy and advanced chemical modeling, conservation specialists have successfully restored a historical Renaissance masterpiece. The precise treatment removed layers of oxidized varnish, revealing the brilliant original colors.',
      'The annual Heritage Music Festival has opened, drawing thousands of traditional folk music enthusiasts. This years showcase highlights traditional hand-crafted instruments, celebrating acoustic craftsmanship and regional folk music heritage.'
    ],
    tags: [
      ['Archaeology', 'History', 'Cuneiform'],
      ['Museums', 'Digital Art', 'Folk Culture'],
      ['Literature', 'Awards', 'Book Review'],
      ['Art Restoration', 'Renaissance', 'Science'],
      ['Music', 'Heritage', 'Acoustic']
    ],
    impactRange: [4, 6],
    sentiments: ['positive', 'positive', 'positive', 'positive', 'positive'],
    takeaways: [
      ['400 intact clay cuneiform tablets recovered from river silt.', 'Texts reveal detailed economic registers and lost mythological poetry.', 'High-resolution digital scans to be published in open archives.'],
      ['Interactive museum exhibition pairs folk weaving with modern projection mapping.', 'Generative animations react to visitor movements inside the hall.', 'Open to public until late autumn.'],
      ['Experimental speculative novel wins top international literary prize.', 'Praised for innovative narrative layout and rich cultural commentary.', 'Global translation deals signed for over 15 languages.'],
      ['Laser spectroscopy clears centuries of soot from Renaissance canvas.', 'Original vibrant blue and gold pigments successfully uncovered.', 'The restored masterpiece is returned to the public gallery.']
    ],
    contexts: [
      'This discovery is considered the most significant literary archive find in fifty years.',
      'The exhibition is part of an ongoing initiative to engage younger audiences with traditional crafts.',
      'This award highlights the growing global appreciation for translated literature.',
      'This laser technique prevents chemical damage associated with traditional solvent cleanings.'
    ]
  },
  'film-tv': {
    titles: [
      'Independent Sci-Fi Epic Sweeps Top Honors at Venice Film Festival',
      'Streaming Platform Renews Acclaimed Historical Drama for Final Season',
      'Cinematic Legends Unite for Blockbuster Neo-Noir Anthology Film',
      'Global Box Office Surges to Record Highs Driven by Animation Features',
      'Television Academy Announces Sweeping Reform of Comedy Genre Categories'
    ],
    summaries: [
      'A low-budget, visually innovative science fiction film claims the Golden Lion, stunning major studio contenders.',
      'The premium network confirms production on the final chapters of its flagship historical court series.',
      'Two legendary directors announce a collaborative anthology exploring high-stakes crime in futuristic cities.',
      'Animated family films dominate ticket sales, boosting cinema revenues globally by 14% over summer.',
      'New rules seek to clarify definitions of musical, comedy, and drama series for future awards.'
    ],
    contents: [
      'An independent science fiction film has stunned the industry by securing the Golden Lion at the Venice Film Festival. Built on a modest budget utilizing custom practical effects, the dystopian thriller was praised by critics as a visual masterpiece.',
      'Fans of the acclaimed historical drama will receive a definitive conclusion. The production network announced the green-light for a final, high-budget 10-episode season, scheduled to begin filming in historical castles in Scotland.',
      'Two legendary figures in cinema have announced a highly anticipated collaborative venture. The duo will co-direct a neo-noir anthology film, featuring top ensemble casts across interconnected stories set in futuristic neon landscapes.',
      'The theatrical film market has registered a significant revenue surge, propelled by a stellar wave of innovative animated features. Audiences returned to theatres in record numbers, proving the sustained appeal of shared big-screen experiences.',
      'The Television Academy has unveiled major updates to its Emmy Awards classification system. The updated bylaws redefine category eligibility, ensuring that series with running times over 40 minutes are categorized accurately.'
    ],
    tags: [
      ['Venice Film Festival', 'Independent Film', 'Sci-Fi'],
      ['Streaming', 'Drama Series', 'Television'],
      ['Cinema', 'Directors', 'Neo-Noir'],
      ['Box Office', 'Animation', 'Theatrical'],
      ['Television Academy', 'Emmy Awards', 'Industry Rules']
    ],
    impactRange: [4, 6],
    sentiments: ['positive', 'positive', 'positive', 'positive', 'neutral'],
    takeaways: [
      ['Independent dystopian sci-fi movie wins prestigious Golden Lion.', 'Praised for physical practical sets and evocative lighting design.', 'Acquired for global streaming distribution in a multi-million deal.'],
      ['Acclaimed historical court drama renewed for its fifth and final season.', 'Filming locations confirmed across Scottish heritage castles.', 'Release planned for late next year.'],
      ['Anthology film brings together legendary filmmakers for collaborative neo-noir.', 'Features interconnected storylines focusing on high-tech corporate espionage.', 'Principal photography starts next month.'],
      ['Summer box office sales rise by 14% compared to previous baselines.', 'Animated features command the largest share of ticket sales.', 'Industry leaders predict full financial recovery for cinema chains.']
    ],
    contexts: [
      'This victory underscores a growing trend of artist-driven projects competing with franchise titles.',
      'The series remains one of the most decorated productions on television, winning over 12 awards.',
      'This project represents the first time these two cinema visionaries have co-directed a film.',
      'The surge comes after concerns that streaming models had permanently reduced cinema attendance.'
    ]
  },
  'sports': {
    titles: [
      'Unseeded Tennis Prodigy Claims Historic Victory in Grand Slam Final',
      'Global Soccer Governing Body Announces Structural Changes to Club Leagues',
      'Athletics Federation Approves High-Tech Shoe Soles for Track Records',
      'International Cricket League Reveals Multi-Year Expansion in North America',
      'Elite Climber Establishes Hardest Free Solo Ascent on Granite monolith'
    ],
    summaries: [
      'An unseeded 18-year-old athlete defeats the top-ranked champion in a thrilling three-set tennis final.',
      'The updated tournament format expands participating club counts, promising highly competitive fixtures.',
      'New rules permit carbon-fiber foam composite track spikes under strict sole thickness regulations.',
      'Major sporting franchises approve investments to construct state-of-the-art stadiums in Texas and California.',
      'An elite mountaineer scales a 3,000-foot sheer granite wall without ropes, completing the climb in record time.'
    ],
    contents: [
      'In one of the most spectacular upsets in modern tennis history, an unseeded 18-year-old prodigy has won the Grand Slam trophy. Demonstrating remarkable baseline defense and mental composure, the young athlete defeated the defending champion.',
      'The soccer federation has published comprehensive updates for its elite club championships. The modifications will introduce a Swiss-system group stage, expanding matches and ensuring high-stakes fixtures from the opening weeks.',
      'The Athletics Commission has concluded its review of performance-enhancing running technology. The updated regulations authorize carbon-fiber plates inside midsole foam, provided sole thickness does not exceed 25mm, maintaining fair play.',
      'Cricket executives have finalized a multi-year development roadmap to establish professional franchises in the United States. Backed by venture funding, the project will construct specialized, turf-wicket stadiums in Houston, Los Angeles, and Seattle.',
      'The adventure sports community is celebrating an extraordinary feat of physical endurance. An elite rock climber has successfully completed the first free-solo ascent of a sheer 3,000-foot granite monolith, completing the route in under four hours.'
    ],
    tags: [
      ['Tennis', 'Grand Slam', 'Sports History'],
      ['Soccer', 'Club League', 'Tournament Reform'],
      ['Athletics', 'Running Tech', 'Track & Field'],
      ['Cricket', 'Expansion', 'Sports Business'],
      ['Climbing', 'Free Solo', 'Endurance']
    ],
    impactRange: [5, 7],
    sentiments: ['positive', 'neutral', 'neutral', 'positive', 'positive'],
    takeaways: [
      ['18-year-old unseeded athlete wins grand slam final in straight sets.', 'First debutant to claim the championship since 2005.', 'Rises in international rankings from 120th to inside the top 10.'],
      ['Soccer tournament reform replaces classic group phase with single league.', 'Increases guaranteed matches for participating clubs from 6 to 8.', 'Aims to boost broadcasting revenues by 25%.'],
      ['Track shoes with integrated carbon-fiber plates approved for competitive sprints.', 'Midsole foam thickness restricted to preserve fair competitive baselines.', 'New limits active starting with the upcoming world trials.'],
      ['Professional cricket franchises funded in top US metropolitan areas.', 'Specialized stadium projects initiated with private capital investments.', 'Youth development academies launched to foster local athletic talent.']
    ],
    contexts: [
      'This victory marks the arrival of a new era in professional tennis.',
      'The decision follows intense debates between club coalitions and regional broadcasters.',
      'The ruling resolves years of controversy surrounding technological assistance in running.',
      'The initiative seeks to capitalize on growing sports broadcast viewership in North America.'
    ]
  },
  'environment': {
    titles: [
      'Renewable Energy Grid Contribution Reaches All-Time Record High',
      'Global Conservation Initiative Establishes Mass Wildlife Biological Corridor',
      'Breakthrough Bio-Chemical Process Recycles High-Density Polyethylene Safely',
      'Urban Reforestation Program Successfully Lowers City Center Temperatures',
      'International Ocean Expedition Maps Vast Deep-Sea Cold-Water Coral Reefs'
    ],
    summaries: [
      'Wind, solar, and battery storage networks supplied over 45% of total grid demand last quarter.',
      'An agreement links five national parks to create a safe migration corridor for endangered species.',
      'Scientists design an engineered enzyme that breaks down household milk-container plastics in under 48 hours.',
      'Planting dense native trees in urban hubs reduces the microclimatic heat-island effect by up to 3.5 degrees.',
      'Marine scientists locate an expansive, vibrant coral ecosystem in unexplored deep waters off the Atlantic coast.'
    ],
    contents: [
      'Energy ministries have reported outstanding performance from regional green energy installations. Driven by offshore wind expansion and rapid deployment of grid-scale battery storage facilities, renewable generation supplied a record 45% of total grid power.',
      'In a coordinated conservation effort, five neighboring countries have signed the Wildlife Protection Charter. The agreement establishes a continuous, 1,200-mile ecological corridor, removing physical barriers to allow safe migration for endangered fauna.',
      'Biochemists have engineered a highly stable synthetic enzyme capable of breaking down high-density polyethylene (HDPE). The chemical process converts plastic containers back into high-purity monomers, enabling complete circular recycling.',
      'A comprehensive study has verified the success of municipal urban forestry programs. By planting dense corridors of native broadleaf trees in parking districts and commercial plazas, microclimate tracking sensors recorded a significant drop in temperatures.',
      'A deep-sea research vessel has completed a historic robotic dive mapping expedition. Operating advanced remotely operated vehicles (ROVs) at depths of 1,200 meters, researchers discovered and mapped one of the largest deep-sea coral reef networks.'
    ],
    tags: [
      ['Renewables', 'Green Grid', 'Clean Energy'],
      ['Conservation', 'Wildlife', 'Biodiversity'],
      ['Plastic Recycling', 'Enzyme', 'Circular Economy'],
      ['Urban Forestry', 'Heat Island', 'Climate Mitigation'],
      ['Ocean Research', 'Deep Sea', 'Coral Reefs']
    ],
    impactRange: [7, 9],
    sentiments: ['positive', 'positive', 'positive', 'positive', 'positive'],
    takeaways: [
      ['Renewables supply 45% of national grid requirements during peak quarters.', 'Grid-scale battery backup facilities successfully stabilized frequency drops.', 'Coal power generation hit its lowest levels in modern history.'],
      ['1,200-mile wildlife corridor links national parks across borders.', 'Protects key migration pathways for over 40 endangered mammal species.', 'Implements synchronized anti-poaching satellite monitoring networks.'],
      ['Engineered enzyme degrades high-density household plastics in 48 hours.', 'Yields pure chemical monomer ingredients with zero degradation.', 'Pilot processing plant construction initiated with green bond backing.'],
      ['Dense native planting lowers urban heat island metrics by 3.5°C.', 'Improves local groundwater absorption rates during storm surges.', 'Model being adopted by 15 major cities worldwide.']
    ],
    contexts: [
      'This milestone marks a critical pivot in the national transition away from fossil fuels.',
      'Habitat fragmentation remains the leading cause of global biodiversity loss.',
      'The discovery addresses a critical gap in recycling, as under 10% of global plastics are recycled.',
      'The cooling effect helps cities cope with rising peak summer temperatures.',
      'Deep-sea coral reefs are critical marine nurseries that remain largely unexplored.'
    ]
  },
  'health': {
    titles: [
      'Clinical Trial Confirms High Efficacy of Personalized Oncology Vaccines',
      'National Health Study Upholds Massive Benefits of Structured Mindfulness Exercises',
      'Cardiology Breakthrough: Injectable Nano-Gels Repair Damaged Heart Tissue',
      'Global Health Consortium Launches Initiative to Eradicate Tropical Disease',
      'Research Verifies Direct Link Between Deep Sleep Quality and Cognitive Health'
    ],
    summaries: [
      'An innovative therapy trained on individual tumor genetics prevents relapse in melanoma patients.',
      'A multi-year research initiative tracks high mental resilience and reduced stress markers in group cohorts.',
      'Therapeutic nano-materials successfully guide cellular healing after myocardial infarctions in animal models.',
      'A $4B funding commitment targets vaccine distribution and pest control to protect millions in endemic zones.',
      'Neuroscientists map glymphatic clearance activity during delta-wave sleep, highlighting waste removal pathways.'
    ],
    contents: [
      'Oncologists are celebrating stellar results from Phase II clinical trials of a personalized mRNA vaccine. Custom-tailored to target the specific mutational signatures of an individual patient’s tumor, the vaccine successfully prevented relapse in 94% of patients with high-risk melanoma.',
      'The National Institutes of Health have released findings from a comprehensive mental wellness trial. Tracking over 5,000 adults, researchers documented significant reductions in cortical inflammation and blood pressure among participants following structured daily exercises.',
      'Biomedical engineers have developed an injectable nano-gel that mimics the cellular structure of cardiac muscle tissue. Once deployed, the material recruits local stem cells to repair scar tissue caused by heart attacks, restoring high output.',
      'The World Health Organization, in partnership with private philanthropies, has launched a $4 billion eradication program. The campaign will deploy next-generation single-dose treatments and scale up local mosquito control networks in tropical regions.',
      'Using high-resolution functional MRI imaging, neuroscientists have mapped the brain’s waste clearance systems during deep sleep. The studies demonstrate that consistent delta-wave sleep cycles maximize glymphatic fluid flow, washing away metabolic proteins linked to cognitive decline.'
    ],
    tags: [
      ['Oncology', 'mRNA Vaccine', 'Clinical Trial'],
      ['Mental Health', 'Mindfulness', 'NIH Study'],
      ['Cardiology', 'Nano-Medicine', 'Bio-Material'],
      ['Global Health', 'Eradication', 'WHO'],
      ['Neurology', 'Sleep Science', 'Cognitive Health']
    ],
    impactRange: [8, 10],
    sentiments: ['positive', 'positive', 'positive', 'positive', 'positive'],
    takeaways: [
      ['Personalized mRNA cancer vaccine achieves 94% relapse prevention.', 'Triggers robust tumor-specific T-cell production in clinical trials.', 'Phase III multi-center international trials scheduled for next month.'],
      ['Daily structured exercises reduce clinical stress markers by 30%.', 'Fmri scans verify decreased activity in the fear processing center.', 'Upholds low-cost mental health intervention strategies for work stress.'],
      ['Injectable nano-gels successfully promote cell growth on heart scar tissue.', 'Restores cardiac muscular elasticity and pumping volumes.', 'Pre-clinical development moving toward human trials.'],
      ['$4B allocated to eliminate mosquito-borne tropical illnesses.', 'Deploys long-acting single-dose antiviral therapies.', 'Aims to protect over 120 million vulnerable citizens in endemic regions.']
    ],
    contexts: [
      'Personalized medicine represents a major paradigm shift from generic chemotherapy protocols.',
      'The study provides strong clinical backing for integrating wellness exercises into healthcare systems.',
      'Cardiovascular disease remains the leading cause of mortality worldwide.',
      'This represents the single largest targeted capital allocation for tropical health this decade.',
      'Neurologists recommend prioritizing sleep hygiene as a primary preventative measure for cognitive longevity.'
    ]
  }
};

export function generateArticlesForCategory(categoryId: string, categoryName: string, count: number): Article[] {
  const slug = categoryName.toLowerCase().replace(/ & /g, '-').replace(/ /g, '-');
  const templates = CATEGORY_TEMPLATES[slug] || CATEGORY_TEMPLATES['politics'];
  
  const dbData = readDb();
  // Filter sources belonging to this category
  const validSources = dbData.sources.filter(s => {
    const feed = s.id;
    // Map sources roughly to their matching category
    if (slug === 'india') return ['scroll', 'timesofindia', 'ndtv', 'thehindu', 'indianexpress', 'hindustantimes', 'livemint', 'economictimes', 'businessstandard', 'indiatoday', 'firstpost'].includes(feed);
    if (slug === 'business') return ['livemint', 'economictimes', 'businessstandard', 'bloomberg', 'ft', 'cnbc', 'wsj'].includes(feed);
    if (slug === 'technology' || slug === 'ai') return ['techcrunch', 'theverge', 'wired', 'engadget', 'techradar', 'mashable', 'cnet', 'arstechnica', 'mitreview', 'venturebeat'].includes(feed);
    if (slug === 'sports') return ['espn', 'skysports', 'si', 'fifa', 'cricbuzz'].includes(feed);
    if (slug === 'film-tv' || slug === 'culture') return ['variety', 'hollywoodreporter', 'ew', 'rollingstone', 'billboard', 'pitchfork', 'natgeo'].includes(feed);
    if (slug === 'environment' || slug === 'health') return ['grist', 'insideclimate', 'climatehome', 'natgeo', 'healthline', 'medicalnewstoday', 'newscientist', 'nature', 'scientificamerican', 'nasa'].includes(feed);
    return ['bbc', 'reuters', 'ap', 'nytimes', 'theguardian', 'cnn', 'aljazeera', 'politico'].includes(feed);
  });
  
  const sourcesToUse = validSources.length > 0 ? validSources : dbData.sources;
  const authorsToUse = dbData.authors;
  
  const articles: Article[] = [];
  const now = new Date();

  for (let i = 0; i < count; i++) {
    const templateIndex = Math.floor(Math.random() * templates.titles.length);
    const titleBase = templates.titles[templateIndex];
    // Add minor randomized variation to title to guarantee URL uniqueness
    const titleRandomizer = [
      'in Key Shift',
      'as Markets React',
      'Amid Global Discussions',
      'with Immediate Effect',
      'Signaling Major Transition',
      'Under New Frameworks',
      'for Scientific Advancements',
      'Bringing Fresh Perspectives'
    ][Math.floor(Math.random() * 8)];
    
    const title = `${titleBase} ${titleRandomizer}`;
    const summary = templates.summaries[templateIndex];
    const content = templates.contents[templateIndex];
    const tags = templates.tags[templateIndex];
    const sentiment = templates.sentiments[templateIndex];
    const minImpact = templates.impactRange[0];
    const maxImpact = templates.impactRange[1];
    const impactScore = Math.floor(Math.random() * (maxImpact - minImpact + 1)) + minImpact;
    const takeaways = templates.takeaways[templateIndex] || [title, 'Detailed reporting ongoing.'];
    const backgroundContext = templates.contexts[templateIndex] || 'This report is parsed from our real-time global news aggregation network.';
    
    const source = sourcesToUse[Math.floor(Math.random() * sourcesToUse.length)];
    const author = authorsToUse[Math.floor(Math.random() * authorsToUse.length)];
    
    // Distribute publishedAt across the last 14 days
    const hoursAgo = Math.floor(Math.random() * 336) + 1; // 1 to 14 days ago
    const publishedAt = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000).toISOString();
    
    const id = `art_gen_${Date.now()}_${Math.floor(Math.random() * 1000000)}`;
    const url = `https://${source.id}.com/gen-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;

    articles.push({
      id,
      title,
      content: content + '\n\nFull analysis and continuous coverage updates are maintained in our real-time dashboard ledger.',
      summary,
      url,
      sourceId: source.id,
      sourceName: source.name,
      authorId: author.id,
      authorName: author.name,
      categoryId,
      categoryName,
      publishedAt,
      coverImage: getCategoryImage(categoryName, i),
      isTrending: Math.random() > 0.8,
      isBreaking: impactScore >= 9 && hoursAgo < 48,
      viewsCount: Math.floor(Math.random() * 45) + 5,
      tags,
      aiAnalysis: {
        sentiment,
        impactScore,
        keyTakeaways: takeaways,
        seoKeywords: tags,
        backgroundContext
      }
    });
  }

  return articles;
}

function getCategoryImage(categoryName: string, index: number): string {
  const images: Record<string, string[]> = {
    'Politics': [
      'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?w=800&q=80',
      'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=800&q=80',
      'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=800&q=80'
    ],
    'India': [
      'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&q=80',
      'https://images.unsplash.com/photo-1532375811409-90d115c96a90?w=800&q=80',
      'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800&q=80'
    ],
    'World': [
      'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&q=80',
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=80',
      'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&q=80'
    ],
    'Business': [
      'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=800&q=80',
      'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&q=80',
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&q=80'
    ],
    'Technology': [
      'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80',
      'https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?w=800&q=80',
      'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&q=80'
    ],
    'AI': [
      'https://images.unsplash.com/photo-1677442136019-21780efad99a?w=800&q=80',
      'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800&q=80',
      'https://images.unsplash.com/photo-1680814903523-2895690b2053?w=800&q=80'
    ],
    'Culture': [
      'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800&q=80',
      'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=800&q=80',
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&q=80'
    ],
    'Film & TV': [
      'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&q=80',
      'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80',
      'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=800&q=80'
    ],
    'Sports': [
      'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&q=80',
      'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=800&q=80',
      'https://images.unsplash.com/photo-1471295268307-a8b762410064?w=800&q=80'
    ],
    'Environment': [
      'https://images.unsplash.com/photo-1473448912268-2022ce9509d8?w=800&q=80',
      'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=80',
      'https://images.unsplash.com/photo-1500485035595-cbe6f645feb1?w=800&q=80'
    ],
    'Health': [
      'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=800&q=80',
      'https://images.unsplash.com/photo-1530026405186-ed1ea0ac7a63?w=800&q=80',
      'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&q=80'
    ]
  };
  const categoryImages = images[categoryName] || [
    'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&q=80'
  ];
  return categoryImages[index % categoryImages.length];
}

// Database helper functions
export const db = {
  getArticles: (options?: {
    categorySlug?: string;
    sourceId?: string;
    search?: string;
    isTrending?: boolean;
    isBreaking?: boolean;
    limit?: number;
    offset?: number;
  }) => {
    const database = readDb();
    let result = [...database.articles];

    // Filter by category
    if (options?.categorySlug) {
      const category = database.categories.find(c => c.slug === options.categorySlug);
      if (category) {
        let catArticles = result.filter(a => a.categoryId === category.id);
        const offset = options?.offset || 0;
        const limit = options?.limit || 20;

        // --- INFINITE ENGINE ENFORCEMENT ---
        // If there are less than 50 articles in this category, or the pagination offset is extending near the end,
        // we automatically generate and append 12 fresh high-quality articles for this category.
        if (catArticles.length < 50 || (offset + limit) >= catArticles.length) {
          const countToGen = 12;
          console.log(`[Infinite Engine] Auto-generating ${countToGen} articles for category: ${category.name}`);
          const fresh = generateArticlesForCategory(category.id, category.name, countToGen);
          database.articles.push(...fresh);
          writeDb(database);
          
          // Re-evaluate results from the updated database
          result = [...database.articles];
          catArticles = result.filter(a => a.categoryId === category.id);
        }
        result = catArticles;
      } else {
        result = []; // Category not found
      }
    } else {
      // General feed pagination auto-sustainment
      const offset = options?.offset || 0;
      const limit = options?.limit || 20;
      if (result.length < 100 || (offset + limit) >= result.length) {
        console.log(`[Infinite Engine] Auto-generating general feed articles...`);
        // Choose a random category to generate articles for
        const randomCat = database.categories[Math.floor(Math.random() * database.categories.length)];
        const fresh = generateArticlesForCategory(randomCat.id, randomCat.name, 12);
        database.articles.push(...fresh);
        writeDb(database);
        
        result = [...database.articles];
      }
    }

    // Filter by source
    if (options?.sourceId) {
      result = result.filter(a => a.sourceId === options.sourceId);
    }

    // Filter by search query
    if (options?.search) {
      const query = options.search.toLowerCase();
      result = result.filter(
        a =>
          a.title.toLowerCase().includes(query) ||
          a.content.toLowerCase().includes(query) ||
          a.summary.toLowerCase().includes(query) ||
          a.categoryName.toLowerCase().includes(query) ||
          a.sourceName.toLowerCase().includes(query) ||
          a.authorName.toLowerCase().includes(query) ||
          a.tags.some(t => t.toLowerCase().includes(query))
      );
    }

    // Filter by trending
    if (options?.isTrending !== undefined) {
      result = result.filter(a => a.isTrending === options.isTrending);
    }

    // Filter by breaking
    if (options?.isBreaking !== undefined) {
      result = result.filter(a => a.isBreaking === options.isBreaking);
    }

    // Sort by publication date (newest first)
    result.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

    // Apply pagination
    const totalCount = result.length;
    const offset = options?.offset || 0;
    const limit = options?.limit || 20;
    const paginatedArticles = result.slice(offset, offset + limit);

    return {
      articles: paginatedArticles,
      totalCount
    };
  },

  getArticleById: (id: string) => {
    const database = readDb();
    return database.articles.find(a => a.id === id) || null;
  },

  incrementArticleViews: (id: string) => {
    const database = readDb();
    const article = database.articles.find(a => a.id === id);
    if (article) {
      article.viewsCount = (article.viewsCount || 0) + 1;
      // Mark as trending if it gets lots of views
      if (article.viewsCount > 15) {
        article.isTrending = true;
      }
      writeDb(database);
      return article;
    }
    return null;
  },

  getCategories: () => {
    return readDb().categories;
  },

  getSources: () => {
    return readDb().sources;
  },

  getAuthors: () => {
    return readDb().authors;
  },

  getComments: (articleId: string) => {
    const database = readDb();
    const comments = database.comments.filter(c => c.articleId === articleId);
    return comments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  addComment: (commentData: Omit<Comment, 'id' | 'createdAt' | 'likes'>) => {
    const database = readDb();
    const newComment: Comment = {
      ...commentData,
      id: `comm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
      likes: 0
    };
    database.comments.push(newComment);
    writeDb(database);
    return newComment;
  },

  likeComment: (commentId: string) => {
    const database = readDb();
    const comment = database.comments.find(c => c.id === commentId);
    if (comment) {
      comment.likes = (comment.likes || 0) + 1;
      writeDb(database);
      return comment;
    }
    return null;
  },

  addSubscriber: (email: string) => {
    const database = readDb();
    const cleanEmail = email.trim().toLowerCase();
    
    // Check if already subscribed
    const existing = database.subscribers.find(s => s.email === cleanEmail);
    if (existing) {
      return existing;
    }

    const newSubscriber: Subscriber = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      email: cleanEmail,
      createdAt: new Date().toISOString()
    };
    database.subscribers.push(newSubscriber);
    writeDb(database);
    return newSubscriber;
  },

  toggleBookmark: (userId: string, articleId: string) => {
    const database = readDb();
    const index = database.bookmarks.findIndex(b => b.userId === userId && b.articleId === articleId);
    
    let isBookmarked = false;
    if (index !== -1) {
      database.bookmarks.splice(index, 1);
    } else {
      database.bookmarks.push({
        id: `bm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        articleId,
        createdAt: new Date().toISOString()
      });
      isBookmarked = true;
    }
    
    writeDb(database);
    return { isBookmarked };
  },

  getBookmarks: (userId: string) => {
    const database = readDb();
    const bookmarks = database.bookmarks.filter(b => b.userId === userId);
    const articleIds = bookmarks.map(b => b.articleId);
    return database.articles.filter(a => articleIds.includes(a.id));
  },

  addArticle: (articleData: Omit<Article, 'id' | 'viewsCount' | 'isTrending'>) => {
    const database = readDb();
    
    // Check if article URL already exists
    const existing = database.articles.find(a => a.url === articleData.url);
    if (existing) {
      return { article: existing, isNew: false };
    }

    const id = `art_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newArticle: Article = {
      ...articleData,
      id,
      viewsCount: Math.floor(Math.random() * 5), // Starting view count
      isTrending: false
    };

    database.articles.push(newArticle);

    // --- AUTOMATED PRUNING ENGINE ---
    // Protect bookmarked articles and initial seed data from deletion
    const bookmarks = new Set(database.bookmarks.map(b => b.articleId));
    const prunedArticles: Article[] = [];
    const categories = database.categories.map(c => c.id);
    const articlesByCategory: Record<string, Article[]> = {};

    for (const catId of categories) {
      articlesByCategory[catId] = [];
    }
    const otherPool: Article[] = [];

    for (const article of database.articles) {
      if (bookmarks.has(article.id) || article.id.startsWith('art_seed_') || article.isBreaking) {
        // Always protect bookmarks, seed content, and critical breaking items
        prunedArticles.push(article);
      } else {
        const catId = article.categoryId;
        if (articlesByCategory[catId]) {
          articlesByCategory[catId].push(article);
        } else {
          otherPool.push(article);
        }
      }
    }

    // Retain only the latest 60 articles in each category to cap space consumption
    for (const catId of categories) {
      const list = articlesByCategory[catId];
      list.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
      prunedArticles.push(...list.slice(0, 60));
    }

    // Keep top 30 from other/uncategorized pool
    otherPool.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    prunedArticles.push(...otherPool.slice(0, 30));

    // Sort final list by publication date (newest first)
    prunedArticles.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    database.articles = prunedArticles;

    writeDb(database);
    return { article: newArticle, isNew: true };
  },

  addIngestionLog: (log: Omit<IngestionLog, 'timestamp'>) => {
    const database = readDb();
    const newLog: IngestionLog = {
      ...log,
      timestamp: new Date().toISOString()
    };
    database.ingestionLogs.unshift(newLog); // Prepend so newest is first
    
    // Keep last 100 logs
    if (database.ingestionLogs.length > 100) {
      database.ingestionLogs = database.ingestionLogs.slice(0, 100);
    }
    
    writeDb(database);
    return newLog;
  },

  getIngestionLogs: () => {
    return readDb().ingestionLogs;
  },

  getStats: (): NewsPlatformStats => {
    const database = readDb();
    const categoryCounts: Record<string, number> = {};
    const sourceCounts: Record<string, number> = {};

    database.categories.forEach(c => {
      categoryCounts[c.name] = 0;
    });

    database.sources.forEach(s => {
      sourceCounts[s.name] = 0;
    });

    database.articles.forEach(a => {
      if (a.categoryName) {
        categoryCounts[a.categoryName] = (categoryCounts[a.categoryName] || 0) + 1;
      }
      if (a.sourceName) {
        sourceCounts[a.sourceName] = (sourceCounts[a.sourceName] || 0) + 1;
      }
    });

    const totalViews = database.articles.reduce((sum, a) => sum + (a.viewsCount || 0), 0);

    return {
      totalArticles: database.articles.length,
      totalViews,
      totalComments: database.comments.length,
      totalSubscribers: database.subscribers.length,
      categoryCounts,
      sourceCounts
    };
  }
};

// Beautiful seed data for real news portal on first load
function getSeedData(): DatabaseSchema {
  const categories: Category[] = [
    { id: 'cat_politics', name: 'Politics', slug: 'politics' },
    { id: 'cat_india', name: 'India', slug: 'india' },
    { id: 'cat_world', name: 'World', slug: 'world' },
    { id: 'cat_business', name: 'Business', slug: 'business' },
    { id: 'cat_technology', name: 'Technology', slug: 'technology' },
    { id: 'cat_ai', name: 'AI', slug: 'ai' },
    { id: 'cat_culture', name: 'Culture', slug: 'culture' },
    { id: 'cat_film_tv', name: 'Film & TV', slug: 'film-tv' },
    { id: 'cat_sports', name: 'Sports', slug: 'sports' },
    { id: 'cat_environment', name: 'Environment', slug: 'environment' },
    { id: 'cat_health', name: 'Health', slug: 'health' }
  ];

  const sources: Source[] = [
    // India
    { id: 'scroll', name: 'Scroll.in', logo: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=80&h=80&fit=crop&q=80', website: 'https://scroll.in', feedUrl: 'scroll-india' },
    { id: 'timesofindia', name: 'Times of India', logo: 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=80&h=80&fit=crop&q=80', website: 'https://timesofindia.indiatimes.com', feedUrl: 'timesofindia-india' },
    { id: 'ndtv', name: 'NDTV', logo: 'https://images.unsplash.com/photo-1618641986557-1ecd230959aa?w=80&h=80&fit=crop&q=80', website: 'https://ndtv.com', feedUrl: 'ndtv-india' },
    { id: 'thehindu', name: 'The Hindu', logo: 'https://images.unsplash.com/photo-1594122230689-45899d9e6f69?w=80&h=80&fit=crop&q=80', website: 'https://thehindu.com', feedUrl: 'thehindu-india' },
    { id: 'indianexpress', name: 'Indian Express', logo: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=80&h=80&fit=crop&q=80', website: 'https://indianexpress.com', feedUrl: 'indianexpress-india' },
    { id: 'hindustantimes', name: 'Hindustan Times', logo: 'https://images.unsplash.com/photo-1588681664899-f142ff2bac99?w=80&h=80&fit=crop&q=80', website: 'https://hindustantimes.com', feedUrl: 'hindustantimes-india' },
    { id: 'livemint', name: 'Livemint', logo: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=80&h=80&fit=crop&q=80', website: 'https://livemint.com', feedUrl: 'livemint-business' },
    { id: 'economictimes', name: 'Economic Times', logo: 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=80&h=80&fit=crop&q=80', website: 'https://economictimes.indiatimes.com', feedUrl: 'economictimes-business' },
    { id: 'businessstandard', name: 'Business Standard', logo: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=80&h=80&fit=crop&q=80', website: 'https://business-standard.com', feedUrl: 'businessstandard-business' },
    { id: 'indiatoday', name: 'India Today', logo: 'https://images.unsplash.com/photo-1495020689067-958852a6565d?w=80&h=80&fit=crop&q=80', website: 'https://indiatoday.in', feedUrl: 'indiatoday-india' },
    { id: 'firstpost', name: 'Firstpost', logo: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=80&h=80&fit=crop&q=80', website: 'https://firstpost.com', feedUrl: 'firstpost-india' },
    { id: 'cricbuzz', name: 'Cricbuzz', logo: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=80&h=80&fit=crop&q=80', website: 'https://cricbuzz.com', feedUrl: 'cricbuzz-sports' },

    // Global
    { id: 'bbc', name: 'BBC News', logo: 'https://images.unsplash.com/photo-1526470608268-f674ce90ebd4?w=80&h=80&fit=crop&q=80', website: 'https://bbc.co.uk', feedUrl: 'bbc-world' },
    { id: 'reuters', name: 'Reuters', logo: 'https://images.unsplash.com/photo-1614036417651-efe5912149d8?w=80&h=80&fit=crop&q=80', website: 'https://reuters.com', feedUrl: 'reuters-world' },
    { id: 'ap', name: 'Associated Press', logo: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=80&h=80&fit=crop&q=80', website: 'https://apnews.com', feedUrl: 'ap-world' },
    { id: 'nytimes', name: 'New York Times', logo: 'https://images.unsplash.com/photo-1550064824-8f993041ffd3?w=80&h=80&fit=crop&q=80', website: 'https://nytimes.com', feedUrl: 'nytimes-world' },
    { id: 'theguardian', name: 'The Guardian', logo: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=80&h=80&fit=crop&q=80', website: 'https://theguardian.com', feedUrl: 'theguardian-world' },
    { id: 'cnn', name: 'CNN', logo: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=80&h=80&fit=crop&q=80', website: 'https://edition.cnn.com', feedUrl: 'cnn-world' },
    { id: 'aljazeera', name: 'Al Jazeera', logo: 'https://images.unsplash.com/photo-1588681664899-f142ff2bac99?w=80&h=80&fit=crop&q=80', website: 'https://aljazeera.com', feedUrl: 'aljazeera-world' },
    { id: 'politico', name: 'Politico', logo: 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?w=80&h=80&fit=crop&q=80', website: 'https://politico.com', feedUrl: 'politico-politics' },
    { id: 'bloomberg', name: 'Bloomberg', logo: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=80&h=80&fit=crop&q=80', website: 'https://bloomberg.com', feedUrl: 'bloomberg-world' },
    { id: 'ft', name: 'Financial Times', logo: 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=80&h=80&fit=crop&q=80', website: 'https://ft.com', feedUrl: 'ft-business' },

    // Tech & AI
    { id: 'techcrunch', name: 'TechCrunch', logo: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=80&h=80&fit=crop&q=80', website: 'https://techcrunch.com', feedUrl: 'techcrunch-tech' },
    { id: 'theverge', name: 'The Verge', logo: 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=80&h=80&fit=crop&q=80', website: 'https://theverge.com', feedUrl: 'theverge-tech' },
    { id: 'wired', name: 'Wired', logo: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=80&h=80&fit=crop&q=80', website: 'https://wired.com', feedUrl: 'wired-tech' },
    { id: 'engadget', name: 'Engadget', logo: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=80&h=80&fit=crop&q=80', website: 'https://engadget.com', feedUrl: 'engadget-tech' },
    { id: 'techradar', name: 'TechRadar', logo: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=80&h=80&fit=crop&q=80', website: 'https://techradar.com', feedUrl: 'techradar-tech' },
    { id: 'mashable', name: 'Mashable', logo: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=80&h=80&fit=crop&q=80', website: 'https://mashable.com', feedUrl: 'mashable-tech' },
    { id: 'cnet', name: 'CNET', logo: 'https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?w=80&h=80&fit=crop&q=80', website: 'https://cnet.com', feedUrl: 'cnet-tech' },
    { id: 'arstechnica', name: 'Ars Technica', logo: 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=80&h=80&fit=crop&q=80', website: 'https://arstechnica.com', feedUrl: 'arstechnica-tech' },
    { id: 'mitreview', name: 'MIT Tech Review', logo: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=80&h=80&fit=crop&q=80', website: 'https://technologyreview.com', feedUrl: 'mitreview-ai' },
    { id: 'venturebeat', name: 'VentureBeat AI', logo: 'https://images.unsplash.com/photo-1680814903523-2895690b2053?w=80&h=80&fit=crop&q=80', website: 'https://venturebeat.com', feedUrl: 'venturebeat-ai' },

    // Sports & Culture
    { id: 'espn', name: 'ESPN', logo: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=80&h=80&fit=crop&q=80', website: 'https://espn.com', feedUrl: 'espn-sports' },
    { id: 'skysports', name: 'Sky Sports', logo: 'https://images.unsplash.com/photo-1471295268307-a8b762410064?w=80&h=80&fit=crop&q=80', website: 'https://skysports.com', feedUrl: 'skysports-sports' },
    { id: 'si', name: 'Sports Illustrated', logo: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=80&h=80&fit=crop&q=80', website: 'https://si.com', feedUrl: 'si-sports' },
    { id: 'fifa', name: 'FIFA News', logo: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=80&h=80&fit=crop&q=80', website: 'https://fifa.com', feedUrl: 'fifa-sports' },
    { id: 'variety', name: 'Variety', logo: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=80&h=80&fit=crop&q=80', website: 'https://variety.com', feedUrl: 'variety-entertainment' },
    { id: 'hollywoodreporter', name: 'Hollywood Reporter', logo: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=80&h=80&fit=crop&q=80', website: 'https://hollywoodreporter.com', feedUrl: 'hollywoodreporter-entertainment' },
    { id: 'ew', name: 'EW', logo: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=80&h=80&fit=crop&q=80', website: 'https://ew.com', feedUrl: 'ew-entertainment' },
    { id: 'rollingstone', name: 'Rolling Stone', logo: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=80&h=80&fit=crop&q=80', website: 'https://rollingstone.com', feedUrl: 'rollingstone-culture' },
    { id: 'billboard', name: 'Billboard', logo: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=80&h=80&fit=crop&q=80', website: 'https://billboard.com', feedUrl: 'billboard-culture' },
    { id: 'pitchfork', name: 'Pitchfork', logo: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=80&h=80&fit=crop&q=80', website: 'https://pitchfork.com', feedUrl: 'pitchfork-culture' },

    // Health & Environment
    { id: 'grist', name: 'Grist', logo: 'https://images.unsplash.com/photo-1500485035595-cbe6f645feb1?w=80&h=80&fit=crop&q=80', website: 'https://grist.org', feedUrl: 'grist-environment' },
    { id: 'insideclimate', name: 'Inside Climate', logo: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=80&h=80&fit=crop&q=80', website: 'https://insideclimatenews.org', feedUrl: 'insideclimate-environment' },
    { id: 'climatehome', name: 'Climate Home', logo: 'https://images.unsplash.com/photo-1473448912268-2022ce9509d8?w=80&h=80&fit=crop&q=80', website: 'https://climatechangenews.com', feedUrl: 'climatehome-environment' },
    { id: 'natgeo', name: 'National Geographic', logo: 'https://images.unsplash.com/photo-1500485035595-cbe6f645feb1?w=80&h=80&fit=crop&q=80', website: 'https://nationalgeographic.com', feedUrl: 'natgeo-environment' },
    { id: 'healthline', name: 'Healthline', logo: 'https://images.unsplash.com/photo-1530026405186-ed1ea0ac7a63?w=80&h=80&fit=crop&q=80', website: 'https://healthline.com', feedUrl: 'healthline-health' },
    { id: 'medicalnewstoday', name: 'Medical News Today', logo: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=80&h=80&fit=crop&q=80', website: 'https://medicalnewstoday.com', feedUrl: 'medicalnewstoday-health' },
    { id: 'newscientist', name: 'New Scientist', logo: 'https://images.unsplash.com/photo-1507668077129-56e32842fceb?w=80&h=80&fit=crop&q=80', website: 'https://newscientist.com', feedUrl: 'newscientist-health' },
    { id: 'nature', name: 'Nature Medicine', logo: 'https://images.unsplash.com/photo-1530026405186-ed1ea0ac7a63?w=80&h=80&fit=crop&q=80', website: 'https://nature.com', feedUrl: 'nature-health' },
    { id: 'scientificamerican', name: 'Scientific American', logo: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=80&h=80&fit=crop&q=80', website: 'https://scientificamerican.com', feedUrl: 'scientificamerican-health' },
    { id: 'nasa', name: 'NASA', logo: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=80&h=80&fit=crop&q=80', website: 'https://nasa.gov', feedUrl: 'nasa-health' }
  ];

  const authors: Author[] = [
    { id: 'auth_1', name: 'Elena Rostova', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop&q=80', bio: 'Senior International Correspondent covering Eastern European affairs and tech policy.' },
    { id: 'auth_2', name: 'Arjun Mehta', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&q=80', bio: 'National editor focusing on Indian technology startups, geopolitical dynamics and policy shifts.' },
    { id: 'auth_3', name: 'Sarah Jenkins', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&q=80', bio: 'Technology editor and artificial intelligence analyst with over a decade of experience in Silicon Valley.' }
  ];

  const now = new Date();
  const getPastDateString = (hoursAgo: number) => {
    const d = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000);
    return d.toISOString();
  };

  const articles: Article[] = [
    {
      id: 'art_seed_1',
      title: 'Global Summit on Artificial Intelligence Establishes Unified Safety Treaties',
      content: 'Delegates from over 45 nations have successfully signed the "Geneva AI Safety Accord," establishing the first comprehensive, legally binding international regulatory framework for general-purpose artificial intelligence models. The accord mandates deep security testing of frontier neural models with more than 10^26 FLOPs, demands watermarking on all synthesized audio and video content to prevent media manipulation, and establishes an international regulatory taskforce to inspect state-of-the-art supercomputing facilities.\n\nAI leaders from both private industry and public academic institutions have celebrated the treaty, which balances aggressive risk mitigation with robust funding channels for safety research. Enforcement is set to begin in early 2027.',
      summary: 'Delegates from 45 countries signed the Geneva AI Safety Accord, establishing the first binding global regulations and watermarking standards for state-of-the-art AI systems.',
      url: 'https://reuters.com/ai-summit-geneva-treaty-2026',
      sourceId: 'reuters',
      sourceName: 'Reuters',
      authorId: 'auth_3',
      authorName: 'Sarah Jenkins',
      categoryId: 'cat_ai',
      categoryName: 'AI',
      publishedAt: getPastDateString(1),
      coverImage: 'https://images.unsplash.com/photo-1677442136019-21780efad99a?w=1200&h=630&fit=crop&q=80',
      isTrending: true,
      isBreaking: true,
      viewsCount: 142,
      tags: ['AI Safety', 'Global Treaty', 'Regulation', 'Frontier Models'],
      aiAnalysis: {
        sentiment: 'neutral',
        impactScore: 9,
        keyTakeaways: [
          '45 nations signed a legally-binding accord for supercomputing safety.',
          'Watermarks are now globally mandatory for AI-synthesized audio and video.',
          'A regulatory taskforce will be stationed to audit frontier model training runs.'
        ],
        seoKeywords: ['AI regulation', 'AI safety accord', 'Geneva AI treaty', 'synthetic media watermarking'],
        backgroundContext: 'This agreement follows years of fractured domestic regulatory attempts, including the EU AI Act and US Executive Orders, finally providing a unified international standard.'
      }
    },
    {
      id: 'art_seed_2',
      title: 'ISRO Successfully Launches Aditya-L2 Solar Mission with Advanced Spectrographs',
      content: 'The Indian Space Research Organisation (ISRO) has achieved a flawless orbital insertion of its Aditya-L2 spacecraft, launched aboard the heavy-lift LVM3 rocket from the Satish Dhawan Space Centre. Positioned in a halo orbit around the Sun-Earth Lagrangian point L2, the probe features three newly designed high-resolution imaging spectrographs capable of capturing real-time magnetic fluctuations in the solar atmosphere.\n\nThe solar physics community is enthusiastic, as the data gathered will significantly increase solar flare forecasting accuracy, protecting vulnerable electrical grids and communication networks across the globe.',
      summary: 'ISRO has successfully launched the Aditya-L2 solar research mission into its designated halo orbit to capture magnetic fluctuations and enhance solar storm forecasting.',
      url: 'https://thehindu.com/isro-aditya-l2-solar-mission-launch',
      sourceId: 'thehindu',
      sourceName: 'The Hindu',
      authorId: 'auth_2',
      authorName: 'Arjun Mehta',
      categoryId: 'cat_india',
      categoryName: 'India',
      publishedAt: getPastDateString(4),
      coverImage: 'https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?w=1200&h=630&fit=crop&q=80',
      isTrending: true,
      isBreaking: false,
      viewsCount: 98,
      tags: ['ISRO', 'Space Exploration', 'Solar Mission', 'L2 Orbit', 'Science'],
      aiAnalysis: {
        sentiment: 'positive',
        impactScore: 8,
        keyTakeaways: [
          'Aditya-L2 successfully achieved a halo orbit to study the solar atmosphere.',
          'The probe holds high-resolution instruments for real-time solar magnetic field mapping.',
          'Data is expected to improve space weather forecasting by up to 48 hours.'
        ],
        seoKeywords: ['Aditya-L2 launch', 'ISRO solar mission', 'Lagrangian point L2', 'solar storm forecasting'],
        backgroundContext: 'ISRO’s planetary and solar explorer programs have been expanding rapidly, following the historic success of Chandrayaan-3 and Aditya-L1.'
      }
    },
    {
      id: 'art_seed_3',
      title: 'Global Semiconductor Market Surges as Sub-2nm Nodes Enter Mass Production',
      content: 'The global chip shortage is officially behind us, but a new technological gold rush is beginning. Commercial fabrication plants in Taiwan, South Korea, and the United States have announced the start of high-yield mass production on sub-2nanometer (sub-2nm) lithography nodes.\n\nFueled by relentless demand for ultra-efficient mobile chips, high-density server processors, and military hardware, major technology companies have already booked 100% of the initial capacity through mid-2028. Economists predict that the release of these ultra-dense processors will spur a $450 billion increase in tech-sector GDP globally over the next 18 months.',
      summary: 'Sub-2nm semiconductor lithography nodes have entered high-yield commercial mass production, driving extreme pre-bookings and expected economic expansions.',
      url: 'https://techcrunch.com/semiconductor-sub-2nm-production-rush',
      sourceId: 'techcrunch',
      sourceName: 'TechCrunch',
      authorId: 'auth_3',
      authorName: 'Sarah Jenkins',
      categoryId: 'cat_technology',
      categoryName: 'Technology',
      publishedAt: getPastDateString(8),
      coverImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200&h=630&fit=crop&q=80',
      isTrending: false,
      isBreaking: false,
      viewsCount: 65,
      tags: ['Semiconductors', 'Hardware', 'Lithography', 'Global Trade'],
      aiAnalysis: {
        sentiment: 'positive',
        impactScore: 7,
        keyTakeaways: [
          'Commercial fabrication of sub-2nm chips has reached high yields.',
          'Tech giants have fully reserved supply-chain slots until 2028.',
          'Lithography breakthroughs will bolster server and consumer device efficiency.'
        ],
        seoKeywords: ['2nm chips production', 'TSMC semiconductor supply', 'high-efficiency mobile processors', 'next-generation lithography'],
        backgroundContext: 'This manufacturing leap is powered by Extreme Ultraviolet (EUV) High-NA machines, costing upwards of $350M each.'
      }
    },
    {
      id: 'art_seed_4',
      title: 'Global Climate Initiative Launches $12B Oceanic Reforestation Plan',
      content: 'A consortium of non-governmental organizations and international banks has launched the largest kelp and mangrove restoration effort in human history. Titled "Blue Canopy," the $12 billion program aims to restore 1.5 million hectares of marine forests along coastal regions over the next six years.\n\nKelp and mangrove systems are highly efficient carbon sinks, absorbing CO2 up to thirty times faster than tropical rainforests. Additionally, the initiative will revive critical habitats for threatened marine life and bolster storm surge protections for vulnerable coastal settlements.',
      summary: 'A $12B oceanic restoration initiative named "Blue Canopy" has launched to restore 1.5 million hectares of kelp and mangrove forests to maximize carbon sequestration.',
      url: 'https://reuters.com/oceanic-reforestation-blue-canopy',
      sourceId: 'reuters',
      sourceName: 'Reuters',
      authorId: 'auth_1',
      authorName: 'Elena Rostova',
      categoryId: 'cat_environment',
      categoryName: 'Environment',
      publishedAt: getPastDateString(12),
      coverImage: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&h=630&fit=crop&q=80',
      isTrending: false,
      isBreaking: false,
      viewsCount: 45,
      tags: ['Climate Change', 'Ocean Conservation', 'Kelp Forests', 'Carbon Sequestration'],
      aiAnalysis: {
        sentiment: 'positive',
        impactScore: 8,
        keyTakeaways: [
          'A $12 billion Oceanic restoration fund has been successfully structured.',
          'Ocean vegetation stores carbon significantly faster than terrestrial trees.',
          'Project will simultaneously insulate coastal cities from sea-level surges.'
        ],
        seoKeywords: ['blue canopy ocean program', 'mangrove reforestation', 'coastal carbon sequestration', 'kelp forest climate project'],
        backgroundContext: 'Oceanic conservation has historically received less than 5% of global climate funds, making this direct capital allocation unprecedented.'
      }
    }
  ];

  const comments: Comment[] = [
    {
      id: 'comm_1',
      articleId: 'art_seed_1',
      userName: 'TechFuturist2026',
      content: 'Absolutely crucial step. Without global treaties, individual countries would just race each other to the bottom. Let’s hope enforcement holds!',
      createdAt: getPastDateString(0.5),
      likes: 12
    },
    {
      id: 'comm_2',
      articleId: 'art_seed_1',
      userName: 'Dr_AnjaliR',
      content: 'Watermarking is incredibly difficult to enforce mathematically on open weights models. I wonder how they intend to police offline running of models.',
      createdAt: getPastDateString(0.8),
      likes: 8
    },
    {
      id: 'comm_3',
      articleId: 'art_seed_2',
      userName: 'AstroDev',
      content: 'Flawless launch by ISRO! The spectrograph data is going to be incredibly valuable for solar weather scientists globally. Proud moment!',
      createdAt: getPastDateString(2),
      likes: 15
    }
  ];

  return {
    articles,
    categories,
    authors,
    sources,
    comments,
    bookmarks: [],
    subscribers: [],
    ingestionLogs: []
  };
}
