/**
 * Creative Minds Cambodia — Shared 3D Cambodia National Spatial Archive Engine
 * Uses local vendored Three.js r128 + public-domain Natural Earth vector geometry
 * (window.CMC_CAMBODIA_GEO from ../assets/data/cambodia-geo-pack.js).
 *
 * Features:
 * - Watertight 3D beveled Cambodia relief landmass with calibrated elevation model
 *   (Cardamom / Phnom Aural, Elephant / Bokor, Dângrêk, Phnom Kulen, Eastern Highlands,
 *   Tonlé Sap depression, Mekong alluvial basin) + optional progressive HD Terrarium DEM
 * - Real Natural Earth Tonlé Sap Lake, Mekong, Tonlé Sap River, Bassac, Sekong & Srepok rivers
 * - Real 1:10m internal ADM1 province borders (172 segments, offline-ready)
 * - True historical date scrubbing (71,000 BP -> 2026 CE) & era-linked route/hydraulic/zone layers
 * - Bilingual EN + ខ្មែរ projected labels, 3D raycast beacons, smooth camera flyTo & guided tour
 * - Crisp Natural Earth SVG fallback whenever WebGL / Three.js is unavailable
 * - Full resource disposal, document.hidden pause, webglcontextlost recovery & cmc-theme sync
 */
(function (global) {
  'use strict';

  /* =========================================================================
   * 1. CANONICAL VERIFIED ARCHIVE SITES (WGS84, KHMER SCRIPT & TRUE DATES)
   * ========================================================================= */
  var ARCHIVE_SITES = [
    // --- ERA 01: ORIGINS (PREHISTORY) ---
    {
      id: 'laangSpean', era: 'origins', originsId: 'laang-spean',
      name: 'Laang Spean Cave', km: 'ល្អាងស្ពាន',
      lat: 12.851, lon: 102.927,
      yearStart: -71000, yearEnd: -1300, dateLabel: 'c. 71,000 BP – 1300 BCE',
      category: 'history', badgeLabel: 'PREHISTORIC CAVE', badge: 'record', color: 'gold',
      summary: 'Limestone karst cave in Battambang preserving Cambodia’s longest stratified prehistoric sequence from Paleolithic/Hoabinhian to Neolithic burials.',
      evidence: 'Hoabinhian river-cobble tools, ochre grinding stones, hearths, Neolithic burials, and ¹⁴C/OSL dates (Forestier et al., 2015).',
      uncertainty: 'Caves preserve stone well, while organic wood and basketry rarely survive.',
      action: 'OPEN ORIGINS DATA LAB', href: './origins-data-lab.html#section-atlas', tour: true
    },
    {
      id: 'mekongTerraces', era: 'origins', originsId: 'mekong-terraces',
      name: 'Mekong River Terraces', km: 'ខឿនទន្លេមេគង្គ',
      lat: 13.180, lon: 106.020,
      yearStart: -60000, yearEnd: -8000, dateLabel: 'Pleistocene Horizon',
      category: 'nature', badgeLabel: 'RIVER TERRACE', badge: 'debated', color: 'nature',
      summary: 'Elevated ancient gravel terraces between Stung Treng and Kratié along Cambodia’s earliest prehistoric migration corridor.',
      evidence: 'Flaked quartz and quartzite pebble choppers on upper Mekong gravel formations.',
      uncertainty: 'Surface gravel finds are harder to date precisely than sealed cave stratigraphy.',
      action: 'OPEN ORIGINS DATA LAB', href: './origins-data-lab.html#section-atlas', originsOnly: true
    },
    {
      id: 'samrongSen', era: 'origins', originsId: 'samrong-sen',
      name: 'Samrong Sen', km: 'សំរោងសែន',
      lat: 12.238, lon: 104.588,
      yearStart: -2000, yearEnd: -500, dateLabel: 'c. 2000 – 500 BCE',
      category: 'history', badgeLabel: 'SHELL MOUND', badge: 'record', color: 'cyan',
      summary: 'Floodplain shell-mound settlement near the Tonlé Sap system in Kampong Chhnang.',
      evidence: 'Freshwater shell middens, incised pottery, polished stone adzes, and early bronze items.',
      uncertainty: 'Early colonial excavations lacked modern stratigraphic controls.',
      action: 'OPEN ORIGINS DATA LAB', href: './origins-data-lab.html#section-atlas'
    },
    {
      id: 'kohTaMeas', era: 'origins', originsId: 'koh-ta-meas',
      name: 'Koh Ta Meas', km: 'កោះតាមាស',
      lat: 13.438, lon: 103.788,
      yearStart: -1200, yearEnd: -800, dateLabel: 'c. 1100 – 800 BCE',
      category: 'history', badgeLabel: 'BRONZE AGE', badge: 'record', color: 'cyan',
      summary: 'Prehistoric Bronze Age cemetery uncovered inside the bed of the later West Baray at Angkor.',
      evidence: '27 excavated burials with bronze bangles, stone adzes, and faunal offerings beneath Angkorian sediments.',
      uncertainty: 'Seasonal reservoir flooding limits excavation windows to severe dry spells.',
      action: 'OPEN ORIGINS DATA LAB', href: './origins-data-lab.html#section-atlas', originsOnly: true
    },
    {
      id: 'mluPrei', era: 'origins', originsId: 'mlu-prei',
      name: 'Mlu Prei & O Pie Can', km: 'ម្លូព្រៃ',
      lat: 13.860, lon: 105.170,
      yearStart: -1000, yearEnd: -200, dateLabel: 'c. 1000 – 200 BCE',
      category: 'history', badgeLabel: 'METALWORK SITE', badge: 'record', color: 'brick',
      summary: 'Northern lowland settlement complex in Preah Vihear showing bronze casting and sandstone moulds.',
      evidence: 'Bivalve sandstone casting moulds, bronze axes, sickles, and ring ornaments.',
      uncertainty: 'Precise local ore supply chains continue to be investigated.',
      action: 'OPEN ORIGINS DATA LAB', href: './origins-data-lab.html#section-atlas', originsOnly: true
    },
    {
      id: 'memotEarthworks', era: 'origins', originsId: 'memot-earthworks',
      name: 'Memot Earthworks', km: 'ភូមិមូលមេមត់',
      lat: 11.835, lon: 106.185,
      yearStart: -1500, yearEnd: -300, dateLabel: 'c. 1500 – 300 BCE',
      category: 'history', badgeLabel: 'CIRCULAR EARTHWORK', badge: 'debated', color: 'brick',
      summary: 'Cluster of red-basalt-soil circular rampart villages spanning eastern Tboung Khmum into southern Vietnam.',
      evidence: 'Concentric banks, inner ditches, lithic workshops, and geometric impressed ceramics.',
      uncertainty: 'Defensive, ritual, and livestock functions are all actively researched.',
      action: 'OPEN ORIGINS DATA LAB', href: './origins-data-lab.html#section-atlas', originsOnly: true
    },
    {
      id: 'krek', era: 'origins', originsId: 'krek-52-62',
      name: 'Krek 52/62 Earthwork', km: 'ភូមិមូលក្រែក',
      lat: 11.772, lon: 105.948,
      yearStart: -1000, yearEnd: -200, dateLabel: 'c. 1st Millennium BCE',
      category: 'history', badgeLabel: 'CIRCULAR EARTHWORK', badge: 'debated', color: 'brick',
      summary: '230-meter-wide circular earthen embankment and interior ditch on red basalt soil in Tboung Khmum.',
      evidence: 'Polished stone adzes, glass bangles, and sherds mapped by RUFA and German teams (Albrecht et al., 2000).',
      uncertainty: 'Acidic red soil dissolves bone; the exact social role of the ring rampart remains debated.',
      action: 'OPEN ORIGINS DATA LAB', href: './origins-data-lab.html#section-atlas'
    },
    {
      id: 'loveaPreiKhmeng', era: 'origins', originsId: 'lovea-prei-khmeng',
      name: 'Lovea & Prei Khmeng', km: 'ល្វា និងព្រៃក្មេង',
      lat: 13.475, lon: 103.675,
      yearStart: -400, yearEnd: 400, dateLabel: 'c. 400 BCE – 400 CE',
      category: 'history', badgeLabel: 'MOATED MOUND', badge: 'record', color: 'gold',
      summary: 'Double-moated Iron Age habitation mounds northwest of Siem Reap bridging prehistory and early Angkor.',
      evidence: 'Water-management ring moats, iron tools, glass beads, and carnelian ornaments.',
      uncertainty: 'Shows continuity of moat engineering long before classical stone temples.',
      action: 'OPEN ORIGINS DATA LAB', href: './origins-data-lab.html#section-atlas', originsOnly: true
    },
    {
      id: 'phumSnay', era: 'origins', originsId: 'phum-snay',
      name: 'Phum Snay', km: 'ភូមិស្នាយ',
      lat: 13.788, lon: 103.168,
      yearStart: -350, yearEnd: 200, dateLabel: 'c. 350 BCE – 200 CE',
      category: 'history', badgeLabel: 'IRON AGE SITE', badge: 'record', color: 'brick',
      summary: 'Major Iron Age settlement and cemetery in Banteay Meanchey.',
      evidence: 'Iron weapons, bronze ornaments, carnelian beads, and ceramic epaulettes.',
      uncertainty: 'Looting prior to scientific excavation damaged portions of the cemetery context.',
      action: 'OPEN ORIGINS DATA LAB', href: './origins-data-lab.html#section-atlas'
    },
    {
      id: 'prohear', era: 'origins', originsId: 'prohear',
      name: 'Prohear', km: 'ព្រហារ',
      lat: 11.425, lon: 105.512,
      yearStart: -200, yearEnd: 100, dateLabel: 'c. 2nd c. BCE – 1st c. CE',
      category: 'history', badgeLabel: 'IRON AGE CEMETERY', badge: 'record', color: 'gold',
      summary: 'Iron Age cemetery in Prey Veng renowned for gold-silver ornaments and Heger I bronze drums.',
      evidence: '52+ excavated burials, bronze drums, gold-silver rings, and imported stone beads (Reinecke et al., 2009).',
      uncertainty: 'Reflects regional wealth differentiation prior to surviving written texts.',
      action: 'OPEN ORIGINS DATA LAB', href: './origins-data-lab.html#section-atlas'
    },

    // --- ERA 02: EARLY KINGDOMS (FUNAN -> CHENLA) ---
    {
      id: 'angkorBorei', era: 'early',
      name: 'Angkor Borei & Phnom Da', km: 'អង្គរបុរី និងភ្នំដា',
      lat: 10.992, lon: 104.978,
      yearStart: -400, yearEnd: 620, dateLabel: 'c. 400 BCE – 6th c. CE',
      category: 'cities', badgeLabel: 'FUNAN CENTER', badge: 'record', color: 'gold',
      summary: 'Walled lowland Funan-era urban center in Takéo linked by ancient canal to the Mekong Delta coast.',
      evidence: '6 km brick perimeter wall, Vat Komnou burials, K. 600 (611 CE) Old Khmer inscription, and Phnom Da statuary.',
      uncertainty: 'Whether Angkor Borei served as the sole capital of Funan remains debated.',
      action: 'OPEN EARLY KINGDOMS', href: './khmer-time-archive.html#early', tour: true
    },
    {
      id: 'ocEo', era: 'early',
      name: 'Óc Eo Maritime Port', km: 'កំពង់ផែអូរកែវ',
      lat: 10.251, lon: 105.151,
      yearStart: 1, yearEnd: 600, dateLabel: 'c. 1st – 6th c. CE',
      category: 'cities', badgeLabel: 'MARITIME PORT', badge: 'record', color: 'cyan',
      summary: 'Major Mekong Delta port city connecting Funan to Indian Ocean, Mediterranean, and Chinese sea trade.',
      evidence: 'Roman-style gold medallions (Antoninus Pius, 152 CE), Indian intaglio seals, Chinese mirrors, and canal grids.',
      uncertainty: 'Shifting delta shorelines and submerged organic timbers obscure its full extent.',
      action: 'OPEN EARLY KINGDOMS', href: './khmer-time-archive.html#early', regional: true
    },
    {
      id: 'samborPreiKuk', era: 'early',
      name: 'Sambor Prei Kuk', km: 'សំបូរព្រៃគុក',
      lat: 12.868, lon: 105.043,
      yearStart: 600, yearEnd: 800, dateLabel: '7th c. CE • UNESCO 2017',
      category: 'history', badgeLabel: 'CHENLA CAPITAL', badge: 'record', color: 'brick',
      summary: 'Monumental brick temple capital of Ishanapura founded under King Ishanavarman I in Kampong Thom.',
      evidence: '100+ brick sanctuaries, distinctive octagonal prasats, and dated Sanskrit/Old Khmer inscriptions.',
      uncertainty: 'Exact outer administrative limits of Ishanavarman I’s authority remain studied.',
      action: 'OPEN EARLY KINGDOMS', href: './khmer-time-archive.html#early', tour: true, unescoYear: 2017
    },
    {
      id: 'k127Sambor', era: 'early',
      name: 'Trapeang Prei (K. 127)', km: 'សិលាចារឹក K.127',
      lat: 12.775, lon: 105.967,
      yearStart: 683, yearEnd: 720, dateLabel: '683 CE • KHMER ZERO',
      category: 'history', badgeLabel: 'EPIGRAPHY', badge: 'record', color: 'gold',
      summary: 'Findspot in Sambor district, Kratié, of stele K. 127 recording Śaka year 605 (= 683 CE) with positional zero.',
      evidence: 'Old Khmer stone stele conserved at the National Museum of Cambodia.',
      uncertainty: 'Reflects shared Indian–Southeast Asian mathematical networks rather than isolated invention.',
      action: 'OPEN EARLY KINGDOMS', href: './khmer-time-archive.html#early', standaloneBonus: true
    },
    {
      id: 'watPhu', era: 'early',
      name: 'Wat Phu (Champasak)', km: 'វត្តភូ',
      lat: 14.848, lon: 105.816,
      yearStart: 450, yearEnd: 1200, dateLabel: '5th – 12th c. CE',
      category: 'history', badgeLabel: 'SACRED SANCTUARY', badge: 'record', color: 'cyan',
      summary: 'Sacred mountain sanctuary along the middle Mekong linked with early inland Khmer royalty (modern southern Laos).',
      evidence: '5th-century Devanika inscription (K. 365) and later Angkorian terraced sandstone galleries.',
      uncertainty: 'Early Chenla political ties rely on sparse epigraphy and later Chinese accounts.',
      action: 'OPEN EARLY KINGDOMS', href: './khmer-time-archive.html#early', regional: true
    },

    // --- ERA 03: ANGKOR EMPIRE ---
    {
      id: 'kulen', era: 'angkor',
      name: 'Phnom Kulen', km: 'ភ្នំគូលែន',
      lat: 13.612, lon: 104.060,
      yearStart: 802, yearEnd: 1250, dateLabel: '802 – 12th c. CE',
      category: 'nature', badgeLabel: 'SACRED PLATEAU', badge: 'record', color: 'nature',
      summary: 'Sandstone plateau (Mahendraparvata) northeast of Angkor—source of the Siem Reap River and temple quarries.',
      evidence: 'Airborne LiDAR mapped a 9th-century urban grid; quarry canals link directly to Greater Angkor.',
      uncertainty: 'The 802 CE ceremony is recounted in the 1052 CE Sdok Kak Thom stele (K. 235).',
      action: 'OPEN ANGKOR WAT 3D', href: './angkor-wat-3d.html'
    },
    {
      id: 'roluos', era: 'angkor',
      name: 'Roluos (Hariharalaya)', km: 'រលួស',
      lat: 13.336, lon: 103.974,
      yearStart: 877, yearEnd: 920, dateLabel: '877 – 900 CE',
      category: 'cities', badgeLabel: 'EARLY CAPITAL', badge: 'record', color: 'brick',
      summary: 'Early Angkorian capital with Preah Ko, Bakong pyramid, Lolei, and the Indratataka reservoir.',
      evidence: 'Dated 879–893 CE inscriptions of Indravarman I and Yasovarman I.',
      uncertainty: 'Surrounding timber settlement zones lie beneath contemporary agricultural plains.',
      action: 'OPEN ANGKOR WAT 3D', href: './angkor-wat-3d.html'
    },
    {
      id: 'banteaySrei', era: 'angkor',
      name: 'Banteay Srei', km: 'បន្ទាយស្រី',
      lat: 13.599, lon: 103.963,
      yearStart: 967, yearEnd: 1300, dateLabel: '967 CE • SANDSTONE',
      category: 'history', badgeLabel: 'TEMPLE', badge: 'record', color: 'brick',
      summary: 'Intricately carved pink-sandstone temple consecrated by royal counselor and scholar Yajnavaraha.',
      evidence: 'Stele K. 842 dates consecration to 967 CE; fine-grained sandstone preserves deep relief filigree.',
      uncertainty: 'Illustrates elite courtier patronage alongside royal monument building.',
      action: 'OPEN ANGKOR WAT 3D', href: './angkor-wat-3d.html'
    },
    {
      id: 'westBaray', era: 'angkor',
      name: 'West Baray', km: 'បារាយណ៍ខាងលិច',
      lat: 13.434, lon: 103.800,
      yearStart: 1050, yearEnd: 2026, dateLabel: '11th c. CE • 8×2.1 KM',
      category: 'nature', badgeLabel: 'HYDRAULIC BARAY', badge: 'record', color: 'cyan',
      summary: 'Above-ground hand-built reservoir (8 × 2.1 km) anchored by West Mebon island; still holds water today.',
      evidence: 'Geoarchaeological cores, earthen dikes, spillways, and bronze reclining Vishnu.',
      uncertainty: 'Relative share of irrigation, flood buffering, and ritual cosmology remains debated.',
      action: 'OPEN ANGKOR WAT 3D', href: './angkor-wat-3d.html'
    },
    {
      id: 'angkorWat', era: 'angkor',
      name: 'Angkor Wat', km: 'អង្គរវត្ត',
      lat: 13.4125, lon: 103.8670,
      yearStart: 1113, yearEnd: 2026, dateLabel: 'c. 1113–1150 CE → LIVING',
      category: 'history', badgeLabel: 'TEMPLE-MOUNTAIN', badge: 'record', color: 'gold', size: 1.3,
      summary: 'Monumental west-facing sandstone temple-mountain built under Suryavarman II; continuous living sanctuary.',
      evidence: '600+ m of narrative bas-reliefs, 16th-century IMA pilgrimage inscriptions, UNESCO #668 (1992).',
      uncertainty: 'Scholars examine its combined role as Vishnu state temple and royal funerary monument.',
      action: 'ENTER ANGKOR WAT 3D', href: './angkor-wat-3d.html', tour: true, unescoYear: 1992
    },
    {
      id: 'angkorThom', era: 'angkor',
      name: 'Angkor Thom & Bayon', km: 'អង្គរធំ និងបាយ័ន',
      lat: 13.441, lon: 103.859,
      yearStart: 1181, yearEnd: 1431, dateLabel: 'Late 12th – 15th c. CE',
      category: 'cities', badgeLabel: 'IMPERIAL CAPITAL', badge: 'record', color: 'gold',
      summary: 'Walled 3 × 3 km royal metropolis of Jayavarman VII centered on the Bayon face-towers.',
      evidence: 'Five monumental Naga gates, Bayon galleries, LiDAR street grids, and Zhou Daguan’s 1296–1297 account.',
      uncertainty: 'Exact identity and symbolism of the Bayon stone faces remain discussed by scholars.',
      action: 'ENTER ANGKOR WAT 3D', href: './angkor-wat-3d.html'
    },

    // --- ERA 04: MIDDLE PERIOD (POST-ANGKOR) ---
    {
      id: 'angkorLiving', era: 'middle',
      name: 'Angkor Wat (Pilgrimage)', km: 'អង្គរវត្ត (ធម្មយាត្រា)',
      lat: 13.4125, lon: 103.8670,
      yearStart: 1431, yearEnd: 1866, dateLabel: '16th – 19th c. CE • IMA',
      category: 'history', badgeLabel: 'LIVING MONASTERY', badge: 'record', color: 'gold',
      summary: 'Never abandoned: maintained as a prominent Theravada Buddhist sanctuary drawing Khmer and Asian pilgrims.',
      evidence: '40+ Middle Khmer IMA pillar inscriptions (1563–1747) and 17th-century Japanese measured plan.',
      uncertainty: 'Early European travelogues exaggerated overgrowth while overlooking resident monastic communities.',
      action: 'ENTER ANGKOR WAT 3D', href: './angkor-wat-3d.html'
    },
    {
      id: 'sreiSanthor', era: 'middle',
      name: 'Srei Santhor (Basan)', km: 'ស្រីសន្ធរ',
      lat: 11.795, lon: 105.138,
      yearStart: 1431, yearEnd: 1600, dateLabel: '15th – 16th c. CE',
      category: 'cities', badgeLabel: 'RIVER SEAT', badge: 'record', color: 'brick',
      summary: 'Eastern Mekong riverine center serving intermittently as a royal court and Buddhist scholarship hub.',
      evidence: 'Preah Vihear Prampi Lveng remains and royal chronicle citations.',
      uncertainty: 'Annual Mekong flooding conceals early timber palace layers.',
      action: 'OPEN MIDDLE PERIOD', href: './khmer-time-archive.html#middle'
    },
    {
      id: 'lovek', era: 'middle',
      name: 'Lovek (Longvek)', km: 'លង្វែក',
      lat: 11.871, lon: 104.749,
      yearStart: 1525, yearEnd: 1594, dateLabel: '16th c. CE • CAPITAL',
      category: 'cities', badgeLabel: 'MARITIME CAPITAL', badge: 'record', color: 'brick',
      summary: 'Fortified riverine capital built by King Ang Chan I on the Tonlé Sap river trade artery.',
      evidence: 'Earthen ramparts, Ming porcelain, Thai/Vietnamese ceramics, and 1556 Portuguese accounts (Polkinghorne et al., 2019).',
      uncertainty: 'Full urban demographics await continued large-scale excavation.',
      action: 'OPEN MIDDLE PERIOD', href: './khmer-time-archive.html#middle', tour: true
    },
    {
      id: 'oudong', era: 'middle',
      name: 'Oudong', km: 'ឧដុង្គ',
      lat: 11.825, lon: 104.748,
      yearStart: 1618, yearEnd: 1866, dateLabel: '1618 – 1866 CE • CAPITAL',
      category: 'cities', badgeLabel: 'ROYAL CAPITAL', badge: 'record', color: 'gold',
      summary: 'Long-serving royal capital crowned by hilltop royal stupas (chedei) and classical monastic schools.',
      evidence: 'Standing hilltop stupas, King Ang Duong’s coinage, Reamker literature, and historical maps.',
      uncertainty: 'Timber palace complexes perished; lower royal city survey work continues.',
      action: 'OPEN MIDDLE PERIOD', href: './khmer-time-archive.html#middle'
    },
    {
      id: 'chaktomuk', era: 'middle',
      name: 'Chaktomuk (Phnom Penh)', km: 'ចតុមុខ',
      lat: 11.5564, lon: 104.9282,
      yearStart: 1434, yearEnd: 1866, dateLabel: '15th c. & 1866 → PRESENT',
      category: 'cities', badgeLabel: '4-RIVER JUNCTION', badge: 'debated', color: 'cyan', size: 1.25,
      summary: 'Strategic four-river confluence joining Tonlé Sap, upper/lower Mekong, and Bassac waterways.',
      evidence: 'Wat Phnom tradition, Ming Shilu trade entries, and King Norodom’s 1866 relocation.',
      uncertainty: 'Exact decade of the first 15th-century court move to Chaktomuk is debated.',
      action: 'ENTER PHNOM PENH 3D', href: './phnom-penh-3d.html#chaktomuk-confluence'
    },
    {
      id: 'watPhnom', era: 'middle',
      name: 'Wat Phnom Sanctuary', km: 'វត្តភ្នំ',
      lat: 11.71, lon: 104.86,
      yearStart: 1372, yearEnd: 2026, dateLabel: 'c. 1372 CE • FOUNDING HILL',
      category: 'history', badgeLabel: 'TRADITION • 1372', badge: 'debated', color: 'gold', size: 1.18,
      summary: 'Sacred ~27 m wooded hill where Lady Penh (Daun Penh) sheltered four bronze Buddhas retrieved from a hollow koki tree, giving Phnom Penh its name.',
      evidence: 'Cambodian Royal Chronicles, King Ponhea Yat’s western chedei stupa, and the 1926 Preah Vihear.',
      uncertainty: 'The 1372 CE date rests on later royal chronicles; today’s Preah Vihear reflects the 1926 reconstruction.',
      action: 'LAUNCH WAT PHNOM 3D', href: './wat-phnom-3d.html'
    },
    {
      id: 'kampot', era: 'middle',
      name: 'Kampot Coast', km: 'ឆ្នេរកំពត',
      lat: 10.610, lon: 104.181,
      yearStart: 1550, yearEnd: 1900, dateLabel: '16th – 19th c. CE • PORT',
      category: 'cities', badgeLabel: 'COASTAL PORT', badge: 'record', color: 'cyan',
      summary: 'Gulf of Thailand maritime outlet linked to Oudong via King Ang Duong’s 1850s royal highway.',
      evidence: 'Pepper & forest-product customs records and colonial-era coastal surveys.',
      uncertainty: 'Smaller anchorages shifted over time with monsoon currents and politics.',
      action: 'OPEN MIDDLE PERIOD', href: './khmer-time-archive.html#middle'
    },

    // --- ERA 05: MODERN CAMBODIA ---
    {
      id: 'phnomPenh', era: 'modern',
      name: 'Phnom Penh', km: 'ភ្នំពេញ',
      lat: 11.5564, lon: 104.9282,
      yearStart: 1866, yearEnd: 2026, dateLabel: '1866 – PRESENT • CAPITAL',
      category: 'cities', badgeLabel: 'NATIONAL CAPITAL', badge: 'record', color: 'gold', size: 1.4,
      summary: 'Cambodia’s capital city at the Chaktomuk confluence—Royal Palace, Independence Monument (1958), New Khmer Architecture, and Tuol Sleng archive.',
      evidence: 'National Archives (1953 Independence), Vann Molyvann landmarks, UNESCO Memory of the World (2009).',
      uncertainty: 'Balancing rapid 21st-century growth with preserving 1960s modernist heritage.',
      action: 'ENTER PHNOM PENH 3D', href: './phnom-penh-3d.html', tour: true
    },
    {
      id: 'independenceMonument', era: 'modern',
      name: 'Independence Monument', km: 'វិមានឯករាជ្យ',
      lat: 11.42, lon: 105.04,
      yearStart: 1958, yearEnd: 2026, dateLabel: '1958–1962 • VIMEAN EKAREACH',
      category: 'history', badgeLabel: 'INDEPENDENCE', badge: 'record', color: 'cyan', size: 1.18,
      summary: 'Vann Molyvann’s 37 m New Khmer Architecture lotus stupa honoring Cambodia’s November 9, 1953 independence, guarded by 100 seven-headed Nagas.',
      evidence: 'Dedicated 1962 at the Norodom–Sihanouk roundabout; inspired by Banteay Srei and Angkor Wat.',
      uncertainty: 'Modernist landmark continuously restored for annual November 9 Victory Flame ceremonies.',
      action: 'LAUNCH MONUMENT 3D', href: './independence-monument-3d.html'
    },
    {
      id: 'siemReap', era: 'modern',
      name: 'Angkor / Siem Reap', km: 'សៀមរាប (អង្គរ)',
      lat: 13.363, lon: 103.856,
      yearStart: 1992, yearEnd: 2026, dateLabel: 'UNESCO 1992 – PRESENT',
      category: 'history', badgeLabel: 'WORLD HERITAGE', badge: 'record', color: 'cyan', size: 1.2,
      summary: '400 km² Angkor Archaeological Park—international hub for conservation (ICC-Angkor, APSARA) and LiDAR research.',
      evidence: 'UNESCO World Heritage #668 inscription (1992) and annual conservation reports.',
      uncertainty: 'Ongoing balance of groundwater protection, community livelihoods, and tourism.',
      action: 'ENTER ANGKOR WAT 3D', href: './angkor-wat-3d.html', unescoYear: 1992
    },
    {
      id: 'preahVihear', era: 'modern',
      name: 'Preah Vihear', km: 'ប្រាសាទព្រះវិហារ',
      lat: 14.391, lon: 104.680,
      yearStart: 1002, yearEnd: 2026, dateLabel: '11th c. / UNESCO 2008',
      category: 'history', badgeLabel: 'CLIFF TEMPLE', badge: 'record', color: 'gold',
      summary: 'Dramatic 625 m cliff-top Khmer sandstone temple perched atop the Dângrêk Escarpment.',
      evidence: '11th-century inscriptions, 1962 & 2013 ICJ rulings, and 2008 UNESCO World Heritage listing.',
      uncertainty: 'Cliff-edge sandstone conservation demands ongoing structural engineering.',
      action: 'OPEN MODERN CAMBODIA', href: './khmer-time-archive.html#modern', tour: true, unescoYear: 2008
    },
    {
      id: 'kohKer', era: 'modern',
      name: 'Koh Ker', km: 'កោះកេរ',
      lat: 13.783, lon: 104.537,
      yearStart: 928, yearEnd: 2026, dateLabel: '10th c. / UNESCO 2023',
      category: 'history', badgeLabel: 'WORLD HERITAGE', badge: 'record', color: 'gold',
      summary: '10th-century capital of Jayavarman IV centered on the seven-tiered Prasat Thom sandstone pyramid.',
      evidence: '2023 UNESCO inscription and repatriated monumental sculptures now at the National Museum.',
      uncertainty: 'Active field excavations continue to map residential neighborhoods around the pyramid.',
      action: 'OPEN MODERN CAMBODIA', href: './khmer-time-archive.html#modern', unescoYear: 2023
    },
    {
      id: 'battambang', era: 'modern',
      name: 'Battambang', km: 'បាត់ដំបង',
      lat: 13.096, lon: 103.202,
      yearStart: 1907, yearEnd: 2026, dateLabel: '20th – 21st c. • ARTS',
      category: 'cities', badgeLabel: 'MAJOR CITY', badge: 'record', color: 'brick',
      summary: 'Cambodia’s fertile northwestern rice heartland and performing-arts capital (Phare Ponleu Selpak, UNESCO Gastronomy 2023).',
      evidence: 'Historic riverfront shophouses, railway heritage, and thriving creative guilds.',
      uncertainty: 'Preserving timber and masonry shophouses alongside urban modernization.',
      action: 'OPEN MODERN CAMBODIA', href: './khmer-time-archive.html#modern'
    },
    {
      id: 'sihanoukville', era: 'modern',
      name: 'Sihanoukville Port', km: 'ព្រះសីហនុ',
      lat: 10.625, lon: 103.523,
      yearStart: 1955, yearEnd: 2026, dateLabel: '1955 – PRESENT • PORT',
      category: 'cities', badgeLabel: 'DEEP-WATER PORT', badge: 'record', color: 'cyan',
      summary: 'Cambodia’s primary deep-water ocean port constructed after 1953 Independence to link directly to global shipping.',
      evidence: 'Post-independence port engineering archives and modern expressway/rail corridors.',
      uncertainty: 'Coastal ecological stewardship amid rapid economic expansion remains central.',
      action: 'OPEN MODERN CAMBODIA', href: './khmer-time-archive.html#modern'
    },

    // --- NATURAL ANCHOR ---
    {
      id: 'tonleSap', era: 'all',
      name: 'Tonlé Sap Lake', km: 'ទន្លេសាប',
      lat: 12.880, lon: 104.070,
      yearStart: -71000, yearEnd: 2026, dateLabel: 'SEASONAL PULSE • 4× AREA',
      category: 'nature', badgeLabel: 'GREAT LAKE', badge: 'record', color: 'nature', size: 1.05,
      summary: 'Southeast Asia’s largest freshwater lake—reverses flow each monsoon via the Tonlé Sap River, expanding ~4× to sustain fisheries and rice.',
      evidence: 'UNESCO Biosphere Reserve (1997); hydrological records of annual Mekong flood-pulse reversal.',
      uncertainty: 'Upstream damming and climate variability affect modern peak flood levels.',
      action: 'VIEW FLOOD DATA LAB', href: './origins-data-lab.html#section-monsoon', tour: true, natureAnchor: true
    }
  ];

  // Era-accurate 3D animated/elevated routes & corridor arcs ([lon, lat] waypoints)
  var ERA_CONNECTIONS = {
    origins: [
      { label: 'Mekong Corridor', color: 0x5fd6e0, yearStart: -60000, yearEnd: 200, pts: [[106.02, 13.18], [105.55, 12.60], [105.00, 11.88], [105.512, 11.425]] },
      { label: 'Iron Age Exchange', color: 0xc8a24a, yearStart: -500, yearEnd: 200, pts: [[103.168, 13.788], [102.927, 12.851], [104.588, 12.238], [105.512, 11.425], [105.948, 11.772]] }
    ],
    early: [
      { label: 'Funan Canal', color: 0xc8a24a, yearStart: 1, yearEnd: 600, pts: [[104.978, 10.992], [105.06, 10.62], [105.151, 10.251]] },
      { label: 'Mekong–Chenla Axis', color: 0x5fd6e0, yearStart: 450, yearEnd: 800, pts: [[105.816, 14.848], [105.967, 12.775], [105.043, 12.868], [104.978, 10.992]] },
      { label: 'Maritime Horizon', color: 0x5fd6e0, yearStart: 1, yearEnd: 600, dashed: true, pts: [[105.151, 10.251], [104.45, 9.95], [103.40, 10.10]] }
    ],
    angkor: [
      { label: 'Kulen Quarry Canal', color: 0x5fd6e0, yearStart: 850, yearEnd: 1350, pts: [[104.060, 13.612], [103.98, 13.52], [103.922, 13.446], [103.867, 13.4125]] },
      { label: 'Hydraulic Spillway', color: 0x5fd6e0, yearStart: 1050, yearEnd: 1431, pts: [[103.800, 13.434], [103.859, 13.441], [103.867, 13.4125], [103.84, 13.21]] },
      { label: 'Royal Highway (NE)', color: 0xc8a24a, yearStart: 928, yearEnd: 1400, pts: [[103.867, 13.4125], [104.22, 13.62], [104.537, 13.783], [104.680, 14.391]] },
      { label: 'Royal Highway (East)', color: 0xc8a24a, yearStart: 889, yearEnd: 1400, pts: [[103.867, 13.4125], [103.974, 13.336], [104.55, 13.06], [105.043, 12.868]] },
      { label: 'Banteay Srei Road', color: 0xc8a24a, yearStart: 967, yearEnd: 1350, pts: [[103.859, 13.441], [103.92, 13.52], [103.963, 13.599]] }
    ],
    middle: [
      { label: 'Capital Pivot South', color: 0xc8a24a, yearStart: 1431, yearEnd: 1866, pts: [[103.867, 13.4125], [104.45, 12.40], [104.749, 11.871], [104.748, 11.825], [104.9282, 11.5564]] },
      { label: 'Srei Santhor Link', color: 0xe08d6c, yearStart: 1431, yearEnd: 1620, pts: [[104.9282, 11.5564], [105.138, 11.795]] },
      { label: 'Ang Duong Road (1850s)', color: 0xc8a24a, yearStart: 1848, yearEnd: 1866, pts: [[104.748, 11.825], [104.48, 11.20], [104.181, 10.610]] },
      { label: 'To China, Japan & Melaka', color: 0x5fd6e0, yearStart: 1434, yearEnd: 1866, pts: [[104.9282, 11.5564], [105.45, 10.85], [106.25, 10.12]] },
      { label: 'Gulf Shipping', color: 0x5fd6e0, yearStart: 1550, yearEnd: 1866, pts: [[104.181, 10.610], [103.50, 10.15], [105.15, 9.85]] }
    ],
    modern: [
      { label: 'NH6 Heritage Corridor', color: 0xc8a24a, yearStart: 1953, yearEnd: 2026, pts: [[104.9282, 11.5564], [105.043, 12.868], [103.856, 13.363]] },
      { label: 'NH5 Northwest Rail/Road', color: 0xc8a24a, yearStart: 1932, yearEnd: 2026, pts: [[104.9282, 11.5564], [104.40, 12.30], [103.202, 13.096], [103.856, 13.363]] },
      { label: 'NH4 / Expressway to Port', color: 0x5fd6e0, yearStart: 1955, yearEnd: 2026, pts: [[104.9282, 11.5564], [104.22, 11.24], [103.523, 10.625]] },
      { label: 'Northern UNESCO Triangle', color: 0xc8a24a, yearStart: 2008, yearEnd: 2026, pts: [[103.856, 13.363], [104.537, 13.783], [104.680, 14.391]] }
    ]
  };

  var ERA_CAMERA_VIEWS = {
    all:     { lat: 12.55, lon: 104.95, theta: 0.34, phi: 0.88, radius: 118 },
    origins: { lat: 12.60, lon: 104.65, theta: 0.28, phi: 0.86, radius: 112 },
    early:   { lat: 12.35, lon: 105.20, theta: 0.24, phi: 0.88, radius: 118 },
    angkor:  { lat: 13.45, lon: 103.92, theta: 0.16, phi: 0.78, radius: 22.5 },
    middle:  { lat: 12.02, lon: 104.78, theta: 0.30, phi: 0.86, radius: 92 },
    modern:  { lat: 12.55, lon: 104.65, theta: 0.26, phi: 0.84, radius: 112 }
  };

  var ERA_DATE_META = {
    all:     { label: 'ALL ARCHIVE ERAS (71,000 BP – 2026 CE)', min: -71000, max: 2026 },
    origins: { label: 'ORIGINS • c. 71,000 BP – 200 CE', min: -71000, max: 200 },
    early:   { label: 'EARLY KINGDOMS • 1st – 8th c. CE', min: -400, max: 800 },
    angkor:  { label: 'ANGKOR EMPIRE • 802 – 1431 CE', min: 802, max: 1431 },
    middle:  { label: 'MIDDLE PERIOD • 1431 – 1866 CE', min: 1431, max: 1866 },
    modern:  { label: 'MODERN CAMBODIA • 1863 – 2026 CE', min: 1863, max: 2026 }
  };

  var STANDALONE_DATE_STOPS = [
    { year: null,   era: 'all',     label: 'ALL ERAS',           sub: 'Full National Spatial Archive (71,000 BP – 2026)' },
    { year: -11000, era: 'origins', label: 'c. 11,000 BP',       sub: 'Hoabinhian Foragers • Laang Spean Cave' },
    { year: -1200,  era: 'origins', label: 'c. 1200 BCE',        sub: 'Neolithic & Bronze • Samrong Sen, Koh Ta Meas, Memot' },
    { year: -200,   era: 'origins', label: 'c. 200 BCE',         sub: 'Iron Age Exchange • Phum Snay, Prohear, Krek 52/62' },
    { year: 250,    era: 'early',   label: 'c. 250 CE',          sub: 'Funan Delta Canals • Angkor Borei & Óc Eo' },
    { year: 683,    era: 'early',   label: '683 CE',             sub: 'Chenla & K.127 Khmer Zero • Sambor Prei Kuk' },
    { year: 802,    era: 'angkor',  label: '802 CE',             sub: 'Phnom Kulen (Mahendraparvata) Consecration' },
    { year: 889,    era: 'angkor',  label: '889 CE',             sub: 'Roluos (Hariharalaya) Temple-Mountain Capital' },
    { year: 967,    era: 'angkor',  label: '967 CE',             sub: 'Banteay Srei & Koh Ker Era' },
    { year: 1150,   era: 'angkor',  label: 'c. 1150 CE',         sub: 'Angkor Wat & Greater Angkor Baray Network' },
    { year: 1200,   era: 'angkor',  label: 'c. 1200 CE',         sub: 'Angkor Thom, Bayon & Royal Highway Peak' },
    { year: 1434,   era: 'middle',  label: '1434 CE',            sub: 'Four-River Pivot • Chaktomuk & Srei Santhor' },
    { year: 1556,   era: 'middle',  label: '1556 CE',            sub: 'Lovek Maritime Capital & Living Angkor (IMA)' },
    { year: 1650,   era: 'middle',  label: '1650 CE',            sub: 'Oudong Royal Court & Gulf Trade' },
    { year: 1866,   era: 'modern',  label: '1866 CE',            sub: 'Permanent Capital Return to Phnom Penh' },
    { year: 1953,   era: 'modern',  label: '1953 CE',            sub: 'Independence & Sangkum Modernization' },
    { year: 1992,   era: 'modern',  label: '1992 CE',            sub: 'Angkor UNESCO World Heritage #668' },
    { year: 2008,   era: 'modern',  label: '2008 CE',            sub: 'Preah Vihear UNESCO World Heritage' },
    { year: 2023,   era: 'modern',  label: '2023 CE',            sub: 'Koh Ker UNESCO & Contemporary Cambodia' },
    { year: 2026,   era: 'modern',  label: '2026 CE',            sub: 'Living National Spatial Archive' }
  ];

  /* =========================================================================
   * 2. TOPOGRAPHIC ELEVATION MODEL (CALIBRATED TO CAMBODIA RANGES & BASINS)
   * ========================================================================= */
  var RELIEF_PEAKS = [
    // Cardamom Mountains (southwest)
    { lat: 12.03, lon: 104.17, h: 1780, rx: 0.42, ry: 0.34 }, // Phnom Aural (1,813 m)
    { lat: 12.22, lon: 102.98, h: 1650, rx: 0.38, ry: 0.36 }, // Phnom Samkos (1,717 m)
    { lat: 11.75, lon: 103.52, h: 1240, rx: 0.56, ry: 0.36 }, // Central Cardamom spine
    { lat: 11.45, lon: 103.18, h: 880,  rx: 0.45, ry: 0.34 }, // Koh Kong highlands
    // Elephant Mountains (south-southwest)
    { lat: 10.68, lon: 104.02, h: 1050, rx: 0.28, ry: 0.28 }, // Bokor Plateau (1,081 m)
    { lat: 11.18, lon: 104.04, h: 760,  rx: 0.26, ry: 0.38 }, // Kirirom / Dâmrei ridge
    // Dângrêk Escarpment (northern border ridge)
    { lat: 14.34, lon: 103.55, h: 520,  rx: 0.65, ry: 0.16 },
    { lat: 14.39, lon: 104.68, h: 625,  rx: 0.58, ry: 0.15 }, // Preah Vihear cliff
    { lat: 14.26, lon: 105.28, h: 490,  rx: 0.42, ry: 0.18 },
    // Phnom Kulen & northern sandstone hills
    { lat: 13.61, lon: 104.06, h: 485,  rx: 0.19, ry: 0.13 }, // Phnom Kulen (487 m)
    { lat: 13.78, lon: 104.54, h: 190,  rx: 0.28, ry: 0.22 }, // Koh Ker plateau
    { lat: 13.20, lon: 102.60, h: 520,  rx: 0.30, ry: 0.38 }, // Pailin hills
    // Eastern Highlands (Ratanakiri / Virachey / Mondulkiri)
    { lat: 14.28, lon: 107.12, h: 1380, rx: 0.56, ry: 0.40 }, // Virachey / Annamite foothills
    { lat: 13.72, lon: 107.18, h: 740,  rx: 0.54, ry: 0.44 }, // Ratanakiri basalt plateau
    { lat: 12.46, lon: 107.22, h: 920,  rx: 0.54, ry: 0.46 }, // Mondulkiri / Sen Monorom
    { lat: 13.02, lon: 106.88, h: 460,  rx: 0.55, ry: 0.46 }, // Eastern plains foothills
    { lat: 11.82, lon: 106.10, h: 185,  rx: 0.42, ry: 0.28 }, // Memot–Krek red basalt terrace
    // Isolated sacred hills
    { lat: 12.85, lon: 102.93, h: 240,  rx: 0.14, ry: 0.14 }, // Phnom Teak Treang (Laang Spean)
    { lat: 14.85, lon: 105.82, h: 980,  rx: 0.30, ry: 0.24 }  // Phu Kao (Wat Phu regional context)
  ];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function smoothstep(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function proceduralElevationMeters(lat, lon) {
    var elev = 18;
    for (var i = 0; i < RELIEF_PEAKS.length; i++) {
      var pk = RELIEF_PEAKS[i];
      var dx = (lon - pk.lon) / pk.rx;
      var dy = (lat - pk.lat) / pk.ry;
      var d2 = dx * dx + dy * dy;
      if (d2 < 9) elev += pk.h * Math.exp(-d2 * 0.92);
    }
    // Deterministic geological ridge micro-relief (no randomness -> crisp reproducible topography)
    var ridge =
      Math.sin(lon * 8.7 + lat * 5.2) * Math.cos(lat * 9.4 - lon * 3.8) * 0.55 +
      Math.sin(lon * 19.3 - lat * 15.1) * 0.22;
    elev += ridge * Math.min(180, elev * 0.22);

    // Carve central Tonlé Sap basin depression (flat low floodplain)
    var tlx = (lon - 104.14) / 0.68;
    var tly = (lat - 12.82) / 0.48;
    var rotX = tlx * 0.82 - tly * 0.57;
    var rotY = tlx * 0.57 + tly * 0.82;
    var basin = Math.exp(-(rotX * rotX * 0.9 + rotY * rotY * 2.1));
    elev *= (1 - basin * 0.88);

    // Flatten lower Mekong alluvial delta corridor
    var md = Math.exp(-Math.pow((lon - 105.08) / 0.58, 2) - Math.pow((lat - 11.25) / 0.82, 2));
    elev *= (1 - md * 0.72);

    // Coastal lowland taper toward Gulf of Thailand
    if (lat < 10.65 && lon < 104.5) {
      elev *= smoothstep(10.1, 10.75, lat) * 0.65 + 0.35;
    }
    return Math.max(2, elev);
  }

  function elevationToWorldY(meters) {
    if (meters <= 0) return 0;
    return Math.pow(meters, 0.78) * 0.024;
  }

  /* =========================================================================
   * 3. GEOMETRY HELPERS (POINT-IN-RING & NEAREST BOUNDARY SNAP)
   * ========================================================================= */
  function pointInRing(lon, lat, ring) {
    var inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var xi = ring[i][0], yi = ring[i][1];
      var xj = ring[j][0], yj = ring[j][1];
      var hit = ((yi > lat) !== (yj > lat)) && (lon < ((xj - xi) * (lat - yi)) / ((yj - yi) || 1e-12) + xi);
      if (hit) inside = !inside;
    }
    return inside;
  }

  function nearestPointOnRing(lon, lat, ring) {
    var bestD2 = Infinity, bx = lon, by = lat;
    for (var i = 0; i < ring.length - 1; i++) {
      var ax = ring[i][0], ay = ring[i][1];
      var cx = ring[i + 1][0], cy = ring[i + 1][1];
      var dx = cx - ax, dy = cy - ay;
      var len2 = dx * dx + dy * dy;
      var t = len2 > 0 ? clamp(((lon - ax) * dx + (lat - ay) * dy) / len2, 0, 1) : 0;
      var px = ax + t * dx, py = ay + t * dy;
      var d2 = (lon - px) * (lon - px) + (lat - py) * (lat - py);
      if (d2 < bestD2) { bestD2 = d2; bx = px; by = py; }
    }
    return [bx, by];
  }

  function makeProjection(bbox, worldSize) {
    var cLon = (bbox.minLon + bbox.maxLon) * 0.5;
    var cLat = (bbox.minLat + bbox.maxLat) * 0.5;
    var cos = Math.cos(cLat * Math.PI / 180);
    var lonSpan = (bbox.maxLon - bbox.minLon) * cos;
    var latSpan = bbox.maxLat - bbox.minLat;
    var scale = (worldSize || 108) / Math.max(lonSpan, latSpan);
    return {
      centerLon: cLon,
      centerLat: cLat,
      cos: cos,
      scale: scale,
      projectXZ: function (lon, lat) {
        return [(lon - cLon) * scale * cos, -(lat - cLat) * scale];
      }
    };
  }

  function siteActiveAtYear(site, year) {
    if (year === null || year === undefined || !Number.isFinite(year)) return true;
    return year >= site.yearStart && year <= site.yearEnd;
  }

  function filterSitesForEra(era, opts) {
    var includeOriginsOnly = Boolean(opts && opts.originsLabMode);
    var includeRegional = era === 'early' || era === 'all';
    if (includeOriginsOnly) {
      return ARCHIVE_SITES.filter(function (s) { return s.era === 'origins' || s.id === 'tonleSap'; });
    }
    if (era === 'all') {
      // Avoid double-stacking Angkor Wat (pilgrimage + modern + angkor) and Phnom Penh (chaktomuk + modern) in All view
      var skipInAll = { angkorLiving: true, chaktomuk: true, siemReap: true };
      return ARCHIVE_SITES.filter(function (s) { return !s.originsOnly && !skipInAll[s.id]; });
    }
    if (era === 'modern') {
      return ARCHIVE_SITES.filter(function (s) {
        return s.era === 'modern' || s.id === 'samborPreiKuk' || s.id === 'tonleSap';
      });
    }
    return ARCHIVE_SITES.filter(function (s) {
      if (s.originsOnly) return false;
      if (s.era === era) return true;
      if (s.id === 'tonleSap' && era !== 'angkor') return true;
      if (includeRegional && s.regional && s.era === era) return true;
      return false;
    });
  }

  function formatYearShort(year) {
    if (year === null || year === undefined) return 'ALL DATES';
    if (year <= -3000) return 'c. ' + Math.abs(Math.round(year)).toLocaleString('en-US') + ' BP';
    if (year < 0) return 'c. ' + Math.abs(Math.round(year)) + ' BCE';
    return Math.round(year) + ' CE';
  }

  function formatCoords(lat, lon) {
    return lat.toFixed(3) + '°N, ' + lon.toFixed(3) + '°E';
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* =========================================================================
   * 4. NATURAL EARTH 2D SVG FALLBACK (USED WHEN WEBGL / THREE IS UNAVAILABLE)
   * ========================================================================= */
  function createSvgFallback(container, geo, opts, state, callbacks) {
    var bbox = { minLon: 102.05, maxLon: 107.88, minLat: 9.95, maxLat: 15.05 };
    var w = 680, h = 470;
    function sx(lon) { return ((lon - bbox.minLon) / (bbox.maxLon - bbox.minLon)) * (w - 48) + 24; }
    function sy(lat) { return h - 24 - ((lat - bbox.minLat) / (bbox.maxLat - bbox.minLat)) * (h - 48); }
    function pathOf(ring, close) {
      return ring.map(function (p, i) {
        return (i === 0 ? 'M' : 'L') + sx(p[0]).toFixed(1) + ' ' + sy(p[1]).toFixed(1);
      }).join(' ') + (close ? ' Z' : '');
    }

    var svgWrap = document.createElement('div');
    svgWrap.className = 'cmc-spatial-fallback';
    svgWrap.style.cssText = 'position:relative;width:100%;height:100%;overflow:hidden;border-radius:inherit;';
    container.appendChild(svgWrap);

    function renderSvg() {
      var dark = state.theme === 'dark';
      var bg = dark ? '#08121a' : '#ece2cf';
      var land = dark ? '#18282b' : '#d6c198';
      var stroke = dark ? '#38c7cf' : '#8a6f3d';
      var water = dark ? '#114d58' : '#73bcc4';
      var riverCol = dark ? '#3bd0db' : '#2a8fa0';
      var textCol = dark ? '#f1eadc' : '#241e16';

      var parts = [];
      parts.push('<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:100%;display:block;background:' + bg + ';" role="img" aria-label="Natural Earth map of Cambodia (' + escapeHtml(state.era) + ')">');

      if (state.layers.terrain && geo && geo.country) {
        geo.country.forEach(function (ring) {
          parts.push('<path d="' + pathOf(ring, true) + '" fill="' + land + '" stroke="' + stroke + '" stroke-width="1.35" />');
        });
      }
      if (state.layers.provinces && geo && geo.provinces) {
        parts.push('<g stroke="' + stroke + '" stroke-opacity="0.32" stroke-width="0.7" fill="none">');
        geo.provinces.forEach(function (line) { parts.push('<path d="' + pathOf(line, false) + '" />'); });
        parts.push('</g>');
      }
      if (state.layers.water && geo) {
        if (geo.tonleSap) {
          parts.push('<path d="' + pathOf(geo.tonleSap, true) + '" fill="' + water + '" stroke="' + riverCol + '" stroke-width="1" />');
        }
        if (geo.rivers) {
          parts.push('<g fill="none" stroke="' + riverCol + '" stroke-opacity="0.75">');
          geo.rivers.forEach(function (rv) {
            if (/mun|chi/i.test(rv.name)) return;
            parts.push('<path d="' + pathOf(rv.pts, false) + '" stroke-width="' + (rv.major ? '1.8' : '0.85') + '" />');
          });
          parts.push('</g>');
        }
      }
      if (state.layers.connections) {
        var eraKeys = state.era === 'all' ? Object.keys(ERA_CONNECTIONS) : [state.era];
        eraKeys.forEach(function (ek) {
          (ERA_CONNECTIONS[ek] || []).forEach(function (rt) {
            var active = siteActiveAtYear(rt, state.year);
            parts.push('<path d="' + pathOf(rt.pts, false) + '" fill="none" stroke="#c8a24a" stroke-width="2" stroke-dasharray="5 4" stroke-opacity="' + (active ? '0.85' : '0.2') + '" />');
          });
        });
      }

      var sites = callbacks.getVisibleSites();
      sites.forEach(function (s) {
        var x = sx(s.lon), y = sy(s.lat);
        var active = siteActiveAtYear(s, state.year) && (!state.externalFilter || state.externalFilter.has(s.originsId || s.id));
        var selected = state.selectedId === s.id;
        var col = s.color === 'cyan' ? '#5fd6e0' : (s.color === 'brick' ? '#e07a5f' : (s.color === 'nature' ? '#5fd6b8' : '#e0b65c'));
        parts.push(
          '<g data-fallback-site="' + escapeHtml(s.id) + '" role="button" tabindex="0" aria-label="' + escapeHtml(s.name + ' — ' + s.dateLabel) + '" style="cursor:pointer;opacity:' + (active ? '1' : '0.28') + ';">' +
            '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (selected ? 11 : 7.5) + '" fill="none" stroke="' + col + '" stroke-width="' + (selected ? 2 : 1.1) + '" stroke-opacity="0.7" />' +
            '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (selected ? 5.2 : 3.8) + '" fill="' + col + '" />' +
            '<text x="' + (x + 8).toFixed(1) + '" y="' + (y + 3).toFixed(1) + '" fill="' + textCol + '" font-size="9.5" font-weight="600" font-family="ui-monospace,monospace">' + escapeHtml(s.name) + '</text>' +
          '</g>'
        );
      });
      parts.push('</svg>');
      parts.push('<div style="position:absolute;left:10px;bottom:8px;font-size:9px;letter-spacing:0.14em;text-transform:uppercase;padding:3px 8px;border-radius:999px;background:rgba(8,14,20,0.72);color:#9fe8ef;pointer-events:none;">Natural Earth 2D Projection • WebGL Fallback</div>');
      svgWrap.innerHTML = parts.join('');

      svgWrap.querySelectorAll('[data-fallback-site]').forEach(function (el) {
        var id = el.getAttribute('data-fallback-site');
        var pick = function () { callbacks.pickSite(id); };
        el.addEventListener('click', pick);
        el.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(); }
        });
      });
    }

    renderSvg();
    return {
      update: renderSvg,
      dispose: function () { if (svgWrap.parentNode) svgWrap.parentNode.removeChild(svgWrap); }
    };
  }

  /* =========================================================================
   * 5. MAIN 3D SPATIAL MAP INSTANCE FACTORY
   * ========================================================================= */
  function create(container, options) {
    if (!container) return null;
    var opts = options || {};
    var geo = global.CMC_CAMBODIA_GEO;
    if (!geo || !geo.country || !geo.country.length) {
      throw new Error('CMC_CAMBODIA_GEO data pack is not loaded.');
    }

    var isFull = Boolean(opts.fullscreen);
    var reducedMedia = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)');
    var isReducedMotion = Boolean(reducedMedia && reducedMedia.matches);

    var state = {
      era: opts.era || 'all',
      year: opts.year !== undefined ? opts.year : null,
      theme: opts.theme || (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'),
      selectedId: opts.initialSiteId || null,
      externalFilter: null,
      demStatus: 'bundled',
      layers: {
        terrain: opts.layers && opts.layers.terrain !== undefined ? opts.layers.terrain : true,
        water: opts.layers && opts.layers.water !== undefined ? opts.layers.water : true,
        cities: opts.layers && opts.layers.cities !== undefined ? opts.layers.cities : true,
        history: opts.layers && opts.layers.history !== undefined ? opts.layers.history : true,
        nature: opts.layers && opts.layers.nature !== undefined ? opts.layers.nature : true,
        provinces: opts.layers && opts.layers.provinces !== undefined ? opts.layers.provinces : (opts.era === 'modern'),
        connections: opts.layers && opts.layers.connections !== undefined ? opts.layers.connections : true,
        zones: opts.layers && opts.layers.zones !== undefined ? opts.layers.zones : (opts.era === 'angkor' || opts.era === 'early' || opts.era === 'origins')
      }
    };

    var tour = { active: false, stops: [], index: -1 };
    var demCanvas = null; // Optional HD AWS Terrarium upgrade
    var disposed = false;

    function sampleElev(lat, lon) {
      if (demCanvas) {
        var scale = 256 * Math.pow(2, demCanvas.z);
        var px = ((lon + 180) / 360) * scale;
        var rad = lat * Math.PI / 180;
        var py = (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) * 0.5 * scale;
        var x = Math.floor(px - demCanvas.minX * 256);
        var y = Math.floor(py - demCanvas.minY * 256);
        if (x >= 0 && y >= 0 && x < demCanvas.width && y < demCanvas.height) {
          var idx = (y * demCanvas.width + x) * 4;
          var d = demCanvas.data;
          var h = (d[idx] * 256 + d[idx + 1] + d[idx + 2] / 256) - 32768;
          if (Number.isFinite(h) && h > -50 && h < 3000) return Math.max(2, h);
        }
      }
      return proceduralElevationMeters(lat, lon);
    }

    function heightAt(lat, lon) { return elevationToWorldY(sampleElev(lat, lon)); }

    function isCategoryVisible(site) {
      if (site.category === 'cities') return state.layers.cities;
      if (site.category === 'history') return state.layers.history;
      if (site.category === 'nature') return state.layers.nature || (site.id === 'tonleSap' && state.layers.water);
      return true;
    }

    function getVisibleSites() {
      return filterSitesForEra(state.era, opts).filter(isCategoryVisible);
    }

    function findSiteById(id) {
      if (!id) return null;
      var eraPool = filterSitesForEra(state.era, opts);
      for (var i = 0; i < eraPool.length; i++) {
        if (eraPool[i].id === id || eraPool[i].originsId === id) return eraPool[i];
      }
      for (var j = 0; j < ARCHIVE_SITES.length; j++) {
        if (ARCHIVE_SITES[j].id === id || ARCHIVE_SITES[j].originsId === id) return ARCHIVE_SITES[j];
      }
      return null;
    }

    // Clear container and establish positioning context
    container.innerHTML = '';
    var computedPos = typeof global.getComputedStyle === 'function'
      ? global.getComputedStyle(container).position
      : (container.style.position || 'static');
    if (computedPos === 'static') {
      container.style.position = 'relative';
    }
    container.style.overflow = 'hidden';

    // Label overlay container
    var labelLayer = document.createElement('div');
    labelLayer.className = 'cmc-spatial-labels';
    labelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:4;';

    var apiRef = null;
    var layerCheckboxes = {};
    var THREE = global.THREE;
    var renderer = null;
    if (typeof THREE !== 'undefined') {
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
      } catch (_) {
        renderer = null;
      }
    }

    // Fallback path (no WebGL / headless test environments)
    if (!renderer) {
      var fb = createSvgFallback(container, geo, opts, state, {
        getVisibleSites: getVisibleSites,
        pickSite: function (id) {
          var s = findSiteById(id);
          if (!s) return;
          state.selectedId = s.id;
          fb.update();
          if (typeof opts.onSelect === 'function') opts.onSelect(s);
        }
      });
      var hudCleanup = opts.compactHud ? mountCompactHud() : function () {};
      apiRef = {
        isWebGL: false,
        setEra: function (era) { state.era = era; fb.update(); },
        setYear: function (y) { state.year = y; fb.update(); },
        setLayer: function (k, v) { state.layers[k] = Boolean(v); fb.update(); syncHudCheckboxes(); },
        setLayers: function (map) { Object.keys(map || {}).forEach(function (k) { state.layers[k] = Boolean(map[k]); }); fb.update(); syncHudCheckboxes(); },
        getLayers: function () { return Object.assign({}, state.layers); },
        setTheme: function (th) { state.theme = th === 'light' ? 'light' : 'dark'; fb.update(); },
        selectSite: function (id, silent) {
          var s = findSiteById(id);
          if (!s) return null;
          state.selectedId = s.id;
          fb.update();
          if (!silent && typeof opts.onSelect === 'function') opts.onSelect(s);
          return s;
        },
        flyTo: function () {},
        resetView: function () {},
        startTour: function () {
          tour.stops = getVisibleSites().filter(function (s) { return siteActiveAtYear(s, state.year); });
          if (!tour.stops.length) return null;
          tour.active = true; tour.index = 0;
          var st = tour.stops[0]; state.selectedId = st.id; fb.update();
          if (typeof opts.onSelect === 'function') opts.onSelect(st);
          if (typeof opts.onTourChange === 'function') opts.onTourChange(tour);
          return st;
        },
        nextTour: function () {
          if (!tour.active || !tour.stops.length) return null;
          tour.index = (tour.index + 1) % tour.stops.length;
          var st = tour.stops[tour.index]; state.selectedId = st.id; fb.update();
          if (typeof opts.onSelect === 'function') opts.onSelect(st);
          if (typeof opts.onTourChange === 'function') opts.onTourChange(tour);
          return st;
        },
        prevTour: function () {
          if (!tour.active || !tour.stops.length) return null;
          tour.index = (tour.index - 1 + tour.stops.length) % tour.stops.length;
          var st = tour.stops[tour.index]; state.selectedId = st.id; fb.update();
          if (typeof opts.onSelect === 'function') opts.onSelect(st);
          if (typeof opts.onTourChange === 'function') opts.onTourChange(tour);
          return st;
        },
        exitTour: function () {
          tour.active = false; tour.index = -1; tour.stops = [];
          if (typeof opts.onTourChange === 'function') opts.onTourChange(tour);
        },
        isTourActive: function () { return tour.active; },
        getSites: function () { return getVisibleSites(); },
        setExternalFilter: function (idSet) {
          state.externalFilter = idSet ? (typeof idSet.has === 'function' ? idSet : new Set(idSet)) : null;
          fb.update();
        },
        loadTerrariumDEM: function () { return Promise.resolve({ ok: false, reason: 'fallback' }); },
        resize: function () {},
        dispose: function () { disposed = true; hudCleanup(); fb.dispose(); }
      };
      return apiRef;
    }

    /* -----------------------------------------------------------------------
     * 5A. THREE.JS R128 SCENE SETUP
     * ----------------------------------------------------------------------- */
    var initW = Math.max(240, container.clientWidth || (isFull ? global.innerWidth : 640));
    var initH = Math.max(220, container.clientHeight || (isFull ? global.innerHeight : 450));
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, isFull ? 2 : 1.75));
    renderer.setSize(initW, initH);
    renderer.shadowMap.enabled = isFull || initW >= 540;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab;';
    container.appendChild(renderer.domElement);
    container.appendChild(labelLayer);

    var scene = new THREE.Scene();
    scene.background = new THREE.Color(state.theme === 'light' ? 0xe7decb : 0x060b10);
    scene.fog = new THREE.Fog(state.theme === 'light' ? 0xe7decb : 0x060b10, 170, 480);

    var camera = new THREE.PerspectiveCamera(40, initW / initH, 0.25, 1400);
    var hemi = new THREE.HemisphereLight(0xf6ecd6, 0x0e181e, 1.05);
    scene.add(hemi);
    var sun = new THREE.DirectionalLight(0xffe6b2, 1.85);
    sun.position.set(52, 86, 36);
    if (renderer.shadowMap.enabled) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.near = 10;
      sun.shadow.camera.far = 260;
      var sc = 78;
      sun.shadow.camera.left = -sc; sun.shadow.camera.right = sc;
      sun.shadow.camera.top = sc; sun.shadow.camera.bottom = -sc;
    }
    scene.add(sun);
    var rim = new THREE.DirectionalLight(0x5fd6e0, 0.55);
    rim.position.set(-56, 38, -64);
    scene.add(rim);

    // Pedestal studio base disc + faint cartographic graticule rings
    var baseMat = new THREE.MeshStandardMaterial({ color: 0x081016, roughness: 0.96, metalness: 0.04 });
    var baseDisc = new THREE.Mesh(new THREE.CircleGeometry(215, 72), baseMat);
    baseDisc.rotation.x = -Math.PI / 2;
    baseDisc.position.y = -1.95;
    baseDisc.receiveShadow = true;
    scene.add(baseDisc);

    var gratGroup = new THREE.Group();
    var gratMat = new THREE.LineBasicMaterial({ color: 0x5fd6e0, transparent: true, opacity: 0.1 });
    [68, 92].forEach(function (rad) {
      var pts = [];
      for (var k = 0; k <= 96; k++) {
        var a = (k / 96) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * rad, -1.88, Math.sin(a) * rad));
      }
      gratGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gratMat));
    });
    scene.add(gratGroup);

    // Subtle Gulf of Thailand water shelf southwest of Cambodia
    var projection = makeProjection(geo.bbox, 108);
    var mainland = geo.country.reduce(function (a, b) { return b.length > a.length ? b : a; }, geo.country[0]);
    var maxElevationY = 1;

    var terrainGroup = new THREE.Group();
    var waterGroup = new THREE.Group();
    var provinceGroup = new THREE.Group();
    var zoneGroup = new THREE.Group();
    var connectionGroup = new THREE.Group();
    var markerGroup = new THREE.Group();
    scene.add(terrainGroup, waterGroup, provinceGroup, zoneGroup, connectionGroup, markerGroup);

    var terrainData = null;
    var borderLine = null;
    var skirtMesh = null;
    var tonleMesh = null;
    var monsoonHaloMesh = null;
    var riverLines = [];
    var provinceLineObj = null;
    var markers = [];
    var selectables = [];
    var animatedRoutes = [];
    var labelEls = [];

    /* -----------------------------------------------------------------------
     * 5B. BUILD WATERTIGHT 3D CAMBODIA TOPOGRAPHIC RELIEF MESH + BEVEL SKIRT
     * ----------------------------------------------------------------------- */
    function buildTerrainMesh() {
      var nx = isFull ? 116 : 74;
      var ny = isFull ? 96 : 62;
      var pad = 0.08;
      var minLo = geo.bbox.minLon - pad, maxLo = geo.bbox.maxLon + pad;
      var minLa = geo.bbox.minLat - pad, maxLa = geo.bbox.maxLat + pad;

      var vertIndex = new Int32Array((nx + 1) * (ny + 1));
      vertIndex.fill(-1);
      var latlons = [];
      var positions = [];

      // Precompute inside flag for every grid corner
      var insideFlag = new Uint8Array((nx + 1) * (ny + 1));
      for (var iy = 0; iy <= ny; iy++) {
        var la = minLa + ((maxLa - minLa) * iy) / ny;
        for (var ix = 0; ix <= nx; ix++) {
          var lo = minLo + ((maxLo - minLo) * ix) / nx;
          if (pointInRing(lo, la, mainland)) insideFlag[iy * (nx + 1) + ix] = 1;
        }
      }

      function ensureVert(ix, iy) {
        var gid = iy * (nx + 1) + ix;
        if (vertIndex[gid] !== -1) return vertIndex[gid];
        var lo = minLo + ((maxLo - minLo) * ix) / nx;
        var la = minLa + ((maxLa - minLa) * iy) / ny;
        if (!insideFlag[gid]) {
          var snapped = nearestPointOnRing(lo, la, mainland);
          lo = snapped[0]; la = snapped[1];
        }
        var xz = projection.projectXZ(lo, la);
        var idx = latlons.length;
        latlons.push([lo, la]);
        positions.push(xz[0], 0, xz[1]);
        vertIndex[gid] = idx;
        return idx;
      }

      var indices = [];
      for (var jy = 0; jy < ny; jy++) {
        for (var jx = 0; jx < nx; jx++) {
          var i00 = jy * (nx + 1) + jx;
          var i10 = i00 + 1;
          var i01 = i00 + (nx + 1);
          var i11 = i01 + 1;
          var cCount = insideFlag[i00] + insideFlag[i10] + insideFlag[i01] + insideFlag[i11];
          if (cCount === 0) continue;
          if (cCount === 1) {
            var midLo = minLo + ((maxLo - minLo) * (jx + 0.5)) / nx;
            var midLa = minLa + ((maxLa - minLa) * (jy + 0.5)) / ny;
            if (!pointInRing(midLo, midLa, mainland)) continue;
          }
          var a = ensureVert(jx, jy);
          var b = ensureVert(jx + 1, jy);
          var c = ensureVert(jx + 1, jy + 1);
          var d = ensureVert(jx, jy + 1);
          // CCW winding looking down +Y (since +lat = -Z)
          indices.push(a, b, c, a, c, d);
        }
      }

      var geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geom.setIndex(indices);
      var mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.90,
        metalness: 0.05
      });
      var mesh = new THREE.Mesh(geom, mat);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      terrainGroup.add(mesh);

      // Coastal islands from Natural Earth MultiPolygon
      geo.country.forEach(function (ring) {
        if (ring === mainland || ring.length < 4) return;
        var sh = new THREE.Shape();
        ring.forEach(function (pt, idx) {
          var xz = projection.projectXZ(pt[0], pt[1]);
          if (idx === 0) sh.moveTo(xz[0], -xz[1]);
          else sh.lineTo(xz[0], -xz[1]);
        });
        var ig = new THREE.ShapeGeometry(sh);
        ig.rotateX(-Math.PI / 2);
        var im = new THREE.Mesh(ig, new THREE.MeshStandardMaterial({ color: 0x3b4d42, roughness: 0.9 }));
        im.position.y = 0.22;
        im.userData.isIsland = true;
        terrainGroup.add(im);
      });

      terrainData = { mesh: mesh, geom: geom, latlons: latlons };
      refreshTerrainElevation();
    }

    function refreshTerrainElevation() {
      if (!terrainData) return;
      var pos = terrainData.geom.attributes.position;
      var maxY = 0;
      for (var i = 0; i < pos.count; i++) {
        var ll = terrainData.latlons[i];
        var y = heightAt(ll[1], ll[0]);
        pos.setY(i, y);
        if (y > maxY) maxY = y;
      }
      pos.needsUpdate = true;
      maxElevationY = maxY || 1;
      terrainData.geom.computeVertexNormals();
      recolorTerrain();
      rebuildBorderAndSkirt();
      rebuildWater();
      rebuildProvinces();
      rebuildEraOverlays();
      repositionMarkers();
    }

    function recolorTerrain() {
      if (!terrainData) return;
      var geom = terrainData.geom;
      var pos = geom.attributes.position;
      var norm = geom.attributes.normal;
      var cols = new Float32Array(pos.count * 3);
      var day = state.theme === 'light';

      // Exact museum palette from Cambodia National Spatial Archive
      var low = new THREE.Color(day ? 0xd9c49b : 0x172622);
      var mid = new THREE.Color(day ? 0xc2a474 : 0x242c22);
      var high = new THREE.Color(day ? 0x947340 : 0x4b3b23);
      var peak = new THREE.Color(day ? 0x775b34 : 0x7a6239);
      var forest = new THREE.Color(day ? 0x8ea178 : 0x163829);
      var shore = new THREE.Color(day ? 0x7ec9bf : 0x12444d);
      var tmp = new THREE.Color();

      for (var i = 0; i < pos.count; i++) {
        var y = pos.getY(i);
        var hn = clamp(y / maxElevationY, 0, 1);
        var slope = norm ? 1 - Math.abs(norm.getY(i)) : 0;
        tmp.copy(low);
        tmp.lerp(mid, smoothstep(0.03, 0.32, hn));
        tmp.lerp(high, smoothstep(0.32, 0.72, hn));
        tmp.lerp(peak, smoothstep(0.72, 1.0, hn));
        if (hn < 0.055) tmp.lerp(shore, 0.42);
        if (slope > 0.25) tmp.lerp(forest, clamp(slope * 0.52, 0, 0.36));
        cols[i * 3] = tmp.r;
        cols[i * 3 + 1] = tmp.g;
        cols[i * 3 + 2] = tmp.b;
      }
      geom.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      geom.attributes.color.needsUpdate = true;

      terrainGroup.children.forEach(function (ch) {
        if (ch.userData && ch.userData.isIsland && ch.material) {
          ch.material.color.setHex(day ? 0xcab48c : 0x1d3430);
        }
      });
    }

    function disposeObject(obj) {
      if (!obj) return;
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(function (m) { m.dispose(); });
        else obj.material.dispose();
      }
    }

    function clearGroup(grp) {
      while (grp.children.length) {
        var ch = grp.children[0];
        grp.remove(ch);
        ch.traverse(disposeObject);
      }
    }

    function rebuildBorderAndSkirt() {
      if (borderLine) { terrainGroup.remove(borderLine); disposeObject(borderLine); borderLine = null; }
      if (skirtMesh) { terrainGroup.remove(skirtMesh); disposeObject(skirtMesh); skirtMesh = null; }

      var linePos = [];
      var skirtPos = [];
      var baseY = -1.92;

      geo.country.forEach(function (ring) {
        for (var i = 0; i < ring.length - 1; i++) {
          var a = ring[i], b = ring[i + 1];
          var xa = projection.projectXZ(a[0], a[1]);
          var xb = projection.projectXZ(b[0], b[1]);
          var ya = heightAt(a[1], a[0]);
          var yb = heightAt(b[1], b[0]);
          linePos.push(xa[0], ya + 0.20, xa[1], xb[0], yb + 0.20, xb[1]);
          if (ring === mainland) {
            skirtPos.push(
              xa[0], ya, xa[1], xb[0], yb, xb[1], xb[0], baseY, xb[1],
              xa[0], ya, xa[1], xb[0], baseY, xb[1], xa[0], baseY, xa[1]
            );
          }
        }
      });

      var lg = new THREE.BufferGeometry();
      lg.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
      borderLine = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({
        color: state.theme === 'light' ? 0x8a7242 : 0x45c8d4,
        transparent: true,
        opacity: state.theme === 'light' ? 0.68 : 0.78
      }));
      terrainGroup.add(borderLine);

      var sg = new THREE.BufferGeometry();
      sg.setAttribute('position', new THREE.Float32BufferAttribute(skirtPos, 3));
      sg.computeVertexNormals();
      skirtMesh = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({
        color: state.theme === 'light' ? 0x7c6848 : 0x0d2128,
        roughness: 0.92,
        metalness: 0.08,
        side: THREE.DoubleSide
      }));
      terrainGroup.add(skirtMesh);
    }

    function rebuildWater() {
      clearGroup(waterGroup);
      riverLines = [];
      var day = state.theme === 'light';

      // Gulf of Thailand southwestern coastal shelf
      var gulfSh = new THREE.Shape();
      var gPts = [[101.4, 11.7], [102.9, 11.45], [103.55, 10.6], [104.35, 10.4], [104.9, 9.6], [101.4, 9.6]];
      gPts.forEach(function (pt, idx) {
        var xz = projection.projectXZ(pt[0], pt[1]);
        if (idx === 0) gulfSh.moveTo(xz[0], -xz[1]);
        else gulfSh.lineTo(xz[0], -xz[1]);
      });
      var gulfGeom = new THREE.ShapeGeometry(gulfSh);
      gulfGeom.rotateX(-Math.PI / 2);
      var gulfMesh = new THREE.Mesh(gulfGeom, new THREE.MeshBasicMaterial({
        color: day ? 0x9acbd0 : 0x0a2933,
        transparent: true,
        opacity: day ? 0.32 : 0.42,
        depthWrite: false
      }));
      gulfMesh.position.y = -1.78;
      waterGroup.add(gulfMesh);

      // Real Natural Earth 54-pt Tonlé Sap Lake (note -xz[1] with rotateX(-PI/2) -> exact (x, 0, z)!)
      if (geo.tonleSap && geo.tonleSap.length >= 4) {
        var lakeSh = new THREE.Shape();
        geo.tonleSap.forEach(function (pt, idx) {
          var xz = projection.projectXZ(pt[0], pt[1]);
          if (idx === 0) lakeSh.moveTo(xz[0], -xz[1]);
          else lakeSh.lineTo(xz[0], -xz[1]);
        });
        var lakeGeom = new THREE.ShapeGeometry(lakeSh, 12);
        lakeGeom.rotateX(-Math.PI / 2);
        tonleMesh = new THREE.Mesh(lakeGeom, new THREE.MeshStandardMaterial({
          color: day ? 0x25bdca : 0x16808d,
          emissive: day ? 0x000000 : 0x08343c,
          emissiveIntensity: day ? 0 : 0.85,
          roughness: 0.18,
          metalness: 0.14,
          transparent: true,
          opacity: day ? 0.88 : 0.92,
          side: THREE.DoubleSide
        }));
        tonleMesh.position.y = heightAt(12.88, 104.07) + 0.18;
        tonleMesh.renderOrder = 3;
        waterGroup.add(tonleMesh);

        // Seasonal monsoon expansion halo (~2× linear footprint ~ 4× area)
        var cxz = projection.projectXZ(104.12, 12.84);
        var haloGeom = lakeGeom.clone();
        haloGeom.translate(-cxz[0], 0, -cxz[1]);
        haloGeom.scale(1.42, 1, 1.38);
        haloGeom.translate(cxz[0], 0, cxz[1]);
        monsoonHaloMesh = new THREE.Mesh(haloGeom, new THREE.MeshBasicMaterial({
          color: day ? 0x3ecad4 : 0x2bcad8,
          transparent: true,
          opacity: day ? 0.22 : 0.18,
          side: THREE.DoubleSide,
          depthWrite: false
        }));
        monsoonHaloMesh.position.y = tonleMesh.position.y - 0.04;
        waterGroup.add(monsoonHaloMesh);
      }

      // Real Natural Earth 1:10m rivers (Mekong, Tonlé Sap River, Bassac, Sekong, Srepok, Sreng)
      (geo.rivers || []).forEach(function (rv) {
        if (/mun|chi/i.test(rv.name)) return; // north of Dângrêk ridge in Thailand
        var pts = [];
        rv.pts.forEach(function (pt) {
          var xz = projection.projectXZ(pt[0], pt[1]);
          var inKhm = pointInRing(pt[0], pt[1], mainland);
          var y = inKhm ? heightAt(pt[1], pt[0]) + 0.15 : -1.60;
          pts.push(new THREE.Vector3(xz[0], y, xz[1]));
        });
        if (pts.length < 2) return;
        var rg = new THREE.BufferGeometry().setFromPoints(pts);
        var rm = new THREE.LineBasicMaterial({
          color: day ? (rv.major ? 0x269fb0 : 0x50aeb8) : (rv.major ? 0x4dd9e6 : 0x287c8a),
          transparent: true,
          opacity: rv.major ? 0.90 : 0.45
        });
        var line = new THREE.Line(rg, rm);
        line.userData.major = Boolean(rv.major);
        waterGroup.add(line);
        riverLines.push(line);
      });
    }

    function rebuildProvinces() {
      clearGroup(provinceGroup);
      var positions = [];
      (geo.provinces || []).forEach(function (line) {
        for (var i = 0; i < line.length - 1; i++) {
          var a = line[i], b = line[i + 1];
          var xa = projection.projectXZ(a[0], a[1]);
          var xb = projection.projectXZ(b[0], b[1]);
          positions.push(
            xa[0], heightAt(a[1], a[0]) + 0.16, xa[1],
            xb[0], heightAt(b[1], b[0]) + 0.16, xb[1]
          );
        }
      });
      var pg = new THREE.BufferGeometry();
      pg.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      provinceLineObj = new THREE.LineSegments(pg, new THREE.LineBasicMaterial({
        color: state.theme === 'light' ? 0x6b5c3e : 0x5fd6e0,
        transparent: true,
        opacity: state.theme === 'light' ? 0.34 : 0.28
      }));
      provinceGroup.add(provinceLineObj);
    }

    function addFootprintRect(lon, lat, wDeg, hDeg, fillHex, strokeHex, yOff) {
      var hw = wDeg * 0.5, hh = hDeg * 0.5;
      var corners = [
        [lon - hw, lat - hh], [lon + hw, lat - hh],
        [lon + hw, lat + hh], [lon - hw, lat + hh]
      ];
      var sh = new THREE.Shape();
      var linePts = [];
      var baseH = heightAt(lat, lon) + (yOff || 0.22);
      corners.forEach(function (c, i) {
        var xz = projection.projectXZ(c[0], c[1]);
        if (i === 0) sh.moveTo(xz[0], -xz[1]);
        else sh.lineTo(xz[0], -xz[1]);
        linePts.push(new THREE.Vector3(xz[0], baseH + 0.03, xz[1]));
      });
      linePts.push(linePts[0].clone());
      var g = new THREE.ShapeGeometry(sh);
      g.rotateX(-Math.PI / 2);
      var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
        color: fillHex, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false
      }));
      m.position.y = baseH;
      zoneGroup.add(m);
      zoneGroup.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(linePts),
        new THREE.LineBasicMaterial({ color: strokeHex, transparent: true, opacity: 0.92 })
      ));
    }

    function addInfluenceDisc(lon, lat, rxUnits, rzUnits, hex) {
      var xz = projection.projectXZ(lon, lat);
      var y = heightAt(lat, lon) + 0.19;
      var fill = new THREE.Mesh(
        new THREE.CircleGeometry(1, 48),
        new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })
      );
      fill.rotation.x = -Math.PI / 2;
      fill.scale.set(rxUnits, rzUnits, 1);
      fill.position.set(xz[0], y, xz[1]);
      zoneGroup.add(fill);

      var ringPts = [];
      for (var i = 0; i <= 64; i++) {
        var a = (i / 64) * Math.PI * 2;
        ringPts.push(new THREE.Vector3(xz[0] + Math.cos(a) * rxUnits, y + 0.03, xz[1] + Math.sin(a) * rzUnits));
      }
      zoneGroup.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(ringPts),
        new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.52 })
      ));
    }

    function rebuildEraOverlays() {
      clearGroup(zoneGroup);
      clearGroup(connectionGroup);
      animatedRoutes = [];

      // 1. Era-specific geographic zones & Greater Angkor hydraulic LiDAR barays
      if (state.era === 'angkor' || state.era === 'all') {
        // Real WGS84 scaled barays & walled city enclosures (~1,000 km² Greater Angkor!)
        addFootprintRect(103.800, 13.434, 0.074, 0.020, 0x19a9b8, 0x67e8f9, 0.25); // West Baray (8 × 2.1 km)
        addFootprintRect(103.922, 13.446, 0.066, 0.017, 0x168a98, 0x5fd6e0, 0.24); // East Baray (7.1 × 1.7 km)
        addFootprintRect(103.972, 13.356, 0.036, 0.009, 0x168a98, 0x5fd6e0, 0.23); // Indratataka (Roluos)
        addFootprintRect(103.859, 13.441, 0.030, 0.030, 0xc8a24a, 0xfcd34d, 0.27); // Angkor Thom (3 × 3 km)
        addFootprintRect(103.867, 13.4125, 0.018, 0.015, 0xd9b25a, 0xfef08a, 0.28); // Angkor Wat moat

        if (state.era === 'angkor') {
          // Airborne LiDAR scan grid framing Greater Angkor + Phnom Kulen (~103.65..104.22°E, 13.22..13.70°N)
          var gPts = [];
          for (var gl = 103.65; gl <= 104.221; gl += 0.07) {
            var p1 = projection.projectXZ(gl, 13.22), p2 = projection.projectXZ(gl, 13.70);
            var gy = heightAt(13.42, gl) + 0.16;
            gPts.push(p1[0], gy, p1[1], p2[0], gy, p2[1]);
          }
          for (var ga = 13.22; ga <= 13.701; ga += 0.06) {
            var q1 = projection.projectXZ(103.65, ga), q2 = projection.projectXZ(104.22, ga);
            var qy = heightAt(ga, 103.92) + 0.16;
            gPts.push(q1[0], qy, q1[1], q2[0], qy, q2[1]);
          }
          var gg = new THREE.BufferGeometry();
          gg.setAttribute('position', new THREE.Float32BufferAttribute(gPts, 3));
          zoneGroup.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({
            color: 0x38d5da, transparent: true, opacity: 0.26
          })));
        }
      }

      if (state.era === 'early') {
        addInfluenceDisc(105.05, 10.72, 13.5, 9.5, 0xc8a24a); // Funan Delta Sphere
        addInfluenceDisc(105.28, 13.10, 15.5, 11.5, 0x5fd6e0); // Chenla Inland Sphere
      }

      if (state.era === 'origins') {
        addInfluenceDisc(106.05, 11.80, 7.2, 5.2, 0xe07a5f); // Red Basalt Earthwork Belt (Memot–Krek)
      }

      // 2. Era-accurate elevated 3D trade routes, canals & highway arcs
      var eraKeys = state.era === 'all' ? Object.keys(ERA_CONNECTIONS) : [state.era];
      eraKeys.forEach(function (ek) {
        (ERA_CONNECTIONS[ek] || []).forEach(function (rt) {
          var curvePts = rt.pts.map(function (pt, idx) {
            var xz = projection.projectXZ(pt[0], pt[1]);
            var inKhm = pointInRing(pt[0], pt[1], mainland);
            var baseH = inKhm ? heightAt(pt[1], pt[0]) : -1.55;
            var arch = (idx > 0 && idx < rt.pts.length - 1) ? (state.era === 'angkor' ? 0.35 : 0.95) : 0.28;
            return new THREE.Vector3(xz[0], baseH + arch, xz[1]);
          });
          var curve = new THREE.CatmullRomCurve3(curvePts);
          var samples = curve.getPoints(36);
          var mat = new THREE.LineBasicMaterial({
            color: rt.color,
            transparent: true,
            opacity: siteActiveAtYear(rt, state.year) ? 0.85 : 0.14
          });
          var line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(samples), mat);
          line.userData.route = rt;
          connectionGroup.add(line);

          // Traveling glowing pulse bead along each active route
          var bead = new THREE.Mesh(
            new THREE.SphereGeometry(state.era === 'angkor' ? 0.14 : 0.36, 10, 10),
            new THREE.MeshBasicMaterial({ color: rt.color, transparent: true, opacity: 0.92 })
          );
          connectionGroup.add(bead);
          animatedRoutes.push({ curve: curve, bead: bead, line: line, route: rt, phase: Math.random() });
        });
      });
    }

    function clearLabels() {
      labelEls.forEach(function (l) { if (l.el.parentNode) l.el.parentNode.removeChild(l.el); });
      labelEls = [];
    }

    function rebuildMarkers() {
      clearGroup(markerGroup);
      clearLabels();
      markers = [];
      selectables = [];

      var compactScale = state.era === 'angkor' ? 0.36 : 1.0;
      var sites = filterSitesForEra(state.era, opts);

      sites.forEach(function (s) {
        var xz = projection.projectXZ(s.lon, s.lat);
        var inKhm = pointInRing(s.lon, s.lat, mainland);
        var y = inKhm ? heightAt(s.lat, s.lon) : -1.55;

        var grp = new THREE.Group();
        grp.position.set(xz[0], y, xz[1]);
        grp.userData = s;

        var hex = s.color === 'cyan' ? 0x5fd6e0
          : (s.color === 'brick' ? 0xe07a5f
            : (s.color === 'nature' ? 0x5fd6b8 : 0xd9b052));
        var sz = (s.size || 1.0) * compactScale;

        var sphereMat = new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: state.theme === 'light' ? 0.32 : 0.72,
          roughness: 0.32,
          metalness: 0.25,
          transparent: true,
          opacity: 1
        });
        var sphere = new THREE.Mesh(new THREE.SphereGeometry(0.68 * sz, 18, 16), sphereMat);
        sphere.position.y = 2.6 * sz;
        sphere.userData = s;
        grp.add(sphere);

        var ringMat = new THREE.MeshBasicMaterial({
          color: 0x5fd6e0,
          transparent: true,
          opacity: 0.58,
          side: THREE.DoubleSide
        });
        var ring = new THREE.Mesh(new THREE.RingGeometry(1.15 * sz, 1.42 * sz, 36), ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.22 * compactScale + 0.08;
        grp.add(ring);

        var stemMat = new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.65 });
        var stem = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0.08, 0),
            new THREE.Vector3(0, 2.6 * sz, 0)
          ]),
          stemMat
        );
        grp.add(stem);

        markerGroup.add(grp);
        selectables.push(sphere);

        // Bilingual clickable floating label
        var lbl = document.createElement('button');
        lbl.type = 'button';
        lbl.className = 'cmc-spatial-pin-label';
        lbl.setAttribute('data-site-id', s.id);
        lbl.style.cssText =
          'position:absolute;left:0;top:0;transform:translate(-50%,-100%);pointer-events:auto;' +
          'background:transparent;border:0;padding:2px 5px;cursor:pointer;text-align:center;' +
          'line-height:1.15;transition:opacity 0.2s ease;white-space:nowrap;' +
          'text-shadow:0 1px 10px rgba(0,0,0,0.92),0 0 3px rgba(0,0,0,0.85);';
        lbl.innerHTML =
          '<span style="display:block;font-size:10px;font-weight:700;letter-spacing:0.1em;color:#f4ede0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">' + escapeHtml(s.name) + '</span>' +
          (s.km ? '<small style="display:block;font-size:9px;color:#7de3ec;opacity:0.92;">' + escapeHtml(s.km) + '</small>' : '');
        lbl.addEventListener('click', function (ev) {
          ev.stopPropagation();
          selectSite(s.id, false);
        });
        labelLayer.appendChild(lbl);

        var entry = { site: s, group: grp, sphere: sphere, ring: ring, stem: stem, hex: hex, baseScale: sz, label: lbl };
        markers.push(entry);
        labelEls.push({ el: lbl, entry: entry });
      });

      refreshVisibilityAndDates();
    }

    function repositionMarkers() {
      markers.forEach(function (m) {
        var inKhm = pointInRing(m.site.lon, m.site.lat, mainland);
        m.group.position.y = inKhm ? heightAt(m.site.lat, m.site.lon) : -1.55;
      });
    }

    function refreshVisibilityAndDates() {
      terrainGroup.visible = state.layers.terrain;
      waterGroup.visible = state.layers.water;
      provinceGroup.visible = state.layers.provinces;
      zoneGroup.visible = state.layers.zones;
      connectionGroup.visible = state.layers.connections;

      var day = state.theme === 'light';
      markers.forEach(function (m) {
        var catVis = isCategoryVisible(m.site);
        m.group.visible = catVis;
        var activeDate = siteActiveAtYear(m.site, state.year);
        var activeExt = !state.externalFilter || state.externalFilter.has(m.site.originsId || m.site.id);
        var active = activeDate && activeExt;
        var sel = state.selectedId === m.site.id;

        m.sphere.material.opacity = active ? 1.0 : 0.22;
        m.sphere.material.emissiveIntensity = sel ? 1.25 : (active ? (day ? 0.35 : 0.78) : 0.08);
        m.sphere.scale.setScalar(sel ? 1.38 : (active ? 1.0 : 0.72));
        m.ring.material.color.setHex(sel ? 0xfcd34d : 0x5fd6e0);
        m.ring.material.opacity = sel ? 0.95 : (active ? 0.56 : 0.12);
        m.stem.material.opacity = active ? 0.68 : 0.14;
        m.active = active;
        m.selected = sel;

        var titleSpan = m.label.querySelector('span');
        var kmSmall = m.label.querySelector('small');
        if (titleSpan) titleSpan.style.color = sel ? '#fcd34d' : (day ? '#1c1812' : '#f4ede0');
        if (kmSmall) kmSmall.style.color = day ? '#0e6a73' : '#7de3ec';
        m.label.style.textShadow = day
          ? '0 1px 4px rgba(255,250,240,0.95),0 0 8px rgba(255,250,240,0.85)'
          : '0 1px 10px rgba(0,0,0,0.95),0 0 3px rgba(0,0,0,0.9)';
      });

      animatedRoutes.forEach(function (ar) {
        var on = siteActiveAtYear(ar.route, state.year);
        ar.line.material.opacity = on ? (day ? 0.78 : 0.85) : 0.12;
        ar.bead.visible = on && state.layers.connections && !isReducedMotion;
      });
    }

    function applyThemeColors() {
      var day = state.theme === 'light';
      var bgHex = day ? 0xe7decb : 0x060b10;
      scene.background.setHex(bgHex);
      scene.fog.color.setHex(bgHex);
      hemi.color.setHex(day ? 0xfaf2e1 : 0x456f7a);
      hemi.groundColor.setHex(day ? 0x6b5c43 : 0x081016);
      hemi.intensity = day ? 1.18 : 0.68;
      sun.color.setHex(day ? 0xffe6b2 : 0x9fd0de);
      sun.intensity = day ? 1.95 : 1.02;
      rim.color.setHex(day ? 0x5fd6e0 : 0x4fd1dc);
      rim.intensity = day ? 0.34 : 0.78;
      baseMat.color.setHex(day ? 0xdfd3bc : 0x050a0f);
      gratMat.color.setHex(day ? 0x8a7242 : 0x5fd6e0);
      gratMat.opacity = day ? 0.14 : 0.10;

      if (terrainData) recolorTerrain();
      if (borderLine) {
        borderLine.material.color.setHex(day ? 0x8a7242 : 0x45c8d4);
        borderLine.material.opacity = day ? 0.68 : 0.80;
      }
      if (skirtMesh) skirtMesh.material.color.setHex(day ? 0x8c7754 : 0x0d2128);
      if (tonleMesh) {
        tonleMesh.material.color.setHex(day ? 0x25bdca : 0x16808d);
        tonleMesh.material.emissive.setHex(day ? 0x000000 : 0x08343c);
        tonleMesh.material.emissiveIntensity = day ? 0 : 0.85;
      }
      riverLines.forEach(function (ln) {
        ln.material.color.setHex(day ? (ln.userData.major ? 0x269fb0 : 0x50aeb8) : (ln.userData.major ? 0x4dd9e6 : 0x287c8a));
      });
      if (provinceLineObj) {
        provinceLineObj.material.color.setHex(day ? 0x6b5c3e : 0x5fd6e0);
      }
      refreshVisibilityAndDates();
    }

    /* -----------------------------------------------------------------------
     * 5C. DAMPED ORBIT / PAN / ZOOM CAMERA + FLYTO
     * ----------------------------------------------------------------------- */
    var initView = ERA_CAMERA_VIEWS[state.era] || ERA_CAMERA_VIEWS.all;
    var initXZ = projection.projectXZ(initView.lon, initView.lat);
    var cam = {
      theta: initView.theta, targetTheta: initView.theta,
      phi: initView.phi, targetPhi: initView.phi,
      radius: initView.radius, targetRadius: initView.radius,
      pan: new THREE.Vector3(initXZ[0], 1.2, initXZ[1]),
      targetPan: new THREE.Vector3(initXZ[0], 1.2, initXZ[1])
    };

    function applyCameraImmediate() {
      var sp = Math.sin(cam.phi);
      camera.position.set(
        cam.pan.x + cam.radius * sp * Math.sin(cam.theta),
        Math.max(1.2, cam.pan.y + cam.radius * Math.cos(cam.phi)),
        cam.pan.z + cam.radius * sp * Math.cos(cam.theta)
      );
      camera.lookAt(cam.pan);
    }

    function resetView(snap) {
      var v = ERA_CAMERA_VIEWS[state.era] || ERA_CAMERA_VIEWS.all;
      var xz = projection.projectXZ(v.lon, v.lat);
      cam.targetTheta = v.theta;
      cam.targetPhi = v.phi;
      cam.targetRadius = v.radius;
      cam.targetPan.set(xz[0], state.era === 'angkor' ? heightAt(v.lat, v.lon) + 0.4 : 1.2, xz[1]);
      if (snap || isReducedMotion) {
        cam.theta = cam.targetTheta; cam.phi = cam.targetPhi;
        cam.radius = cam.targetRadius; cam.pan.copy(cam.targetPan);
        applyCameraImmediate();
      }
    }

    function flyTo(lat, lon, distance) {
      var xz = projection.projectXZ(lon, lat);
      var inKhm = pointInRing(lon, lat, mainland);
      var y = inKhm ? heightAt(lat, lon) + 0.5 : -1.0;
      cam.targetPan.set(xz[0], y, xz[1]);
      cam.targetRadius = clamp(distance || (state.era === 'angkor' ? 14 : 44), 7, 220);
      cam.targetPhi = clamp(cam.targetPhi, 0.35, 1.08);
    }

    function selectSite(id, silent) {
      var s = findSiteById(id);
      if (!s) return null;
      state.selectedId = s.id;
      refreshVisibilityAndDates();
      if (!opts.noAutoFlyOnSelect) {
        flyTo(s.lat, s.lon, state.era === 'angkor' ? 14.5 : (isFull ? 42 : 58));
      }
      if (!silent && typeof opts.onSelect === 'function') opts.onSelect(s);
      return s;
    }

    /* -----------------------------------------------------------------------
     * 5D. POINTER / TOUCH / WHEEL & RAYCAST INTERACTION
     * ----------------------------------------------------------------------- */
    var dom = renderer.domElement;
    var raycaster = new THREE.Raycaster();
    var pointer = new THREE.Vector2();
    var dragMode = null;
    var downPt = null, prevPt = null, pinchDist = null;
    var hoveredObj = null;

    function hitMarker(clientX, clientY) {
      var rect = dom.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      var hits = raycaster.intersectObjects(selectables, false);
      for (var i = 0; i < hits.length; i++) {
        var o = hits[i].object;
        if (o.parent && o.parent.visible && o.userData && o.userData.id) return o;
      }
      return null;
    }

    function onContextMenu(e) { e.preventDefault(); }
    function onPointerDown(e) {
      if (e.button === 2 || e.shiftKey) dragMode = 'pan';
      else if (e.button === 0 || e.pointerType === 'touch') dragMode = 'rotate';
      downPt = { x: e.clientX, y: e.clientY };
      prevPt = { x: e.clientX, y: e.clientY };
      dom.style.cursor = 'grabbing';
    }
    function onPointerMove(e) {
      if (dragMode && prevPt) {
        var dx = e.clientX - prevPt.x;
        var dy = e.clientY - prevPt.y;
        prevPt = { x: e.clientX, y: e.clientY };
        if (dragMode === 'rotate') {
          cam.targetTheta -= dx * 0.0058;
          cam.targetPhi = clamp(cam.targetPhi - dy * 0.0048, 0.22, 1.38);
        } else {
          var panSpeed = cam.radius * 0.0014;
          var cosT = Math.cos(cam.theta), sinT = Math.sin(cam.theta);
          cam.targetPan.x = clamp(cam.targetPan.x - (dx * cosT + dy * sinT) * panSpeed, -70, 70);
          cam.targetPan.z = clamp(cam.targetPan.z - (-dx * sinT + dy * cosT) * panSpeed, -70, 70);
        }
        return;
      }
      var hit = hitMarker(e.clientX, e.clientY);
      if (hoveredObj && hoveredObj !== hit) hoveredObj = null;
      if (hit) {
        hoveredObj = hit;
        dom.style.cursor = 'pointer';
      } else {
        dom.style.cursor = 'grab';
      }
    }
    function onPointerUp(e) {
      if (downPt) {
        var dist = Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y);
        if (dist < 6) {
          var hit = hitMarker(e.clientX, e.clientY);
          if (hit) selectSite(hit.userData.id, false);
          else if (typeof opts.onEmptyClick === 'function') opts.onEmptyClick();
        }
      }
      dragMode = null; downPt = null; prevPt = null;
      dom.style.cursor = 'grab';
    }
    function onWheel(e) {
      // Allow normal page scroll on embedded maps unless user zooms intentionally; keep smooth zoom!
      e.preventDefault();
      var step = e.deltaY * (cam.radius * 0.0011);
      cam.targetRadius = clamp(cam.targetRadius + step, 7, 230);
    }
    function onTouchStart(e) {
      if (e.touches.length === 2) {
        dragMode = null;
        pinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    }
    function onTouchMove(e) {
      if (e.touches.length === 2 && pinchDist) {
        var nd = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        cam.targetRadius = clamp(cam.targetRadius + (pinchDist - nd) * (cam.radius * 0.004), 7, 230);
        pinchDist = nd;
      }
    }
    function onTouchEnd() { pinchDist = null; }
    function onContextLost(e) {
      e.preventDefault();
      var note = document.createElement('div');
      note.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(6,11,16,0.88);color:#fcd34d;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;z-index:20;text-align:center;padding:16px;';
      note.textContent = '3D Terrain WebGL context paused — reload to restore.';
      container.appendChild(note);
    }

    dom.addEventListener('contextmenu', onContextMenu);
    dom.addEventListener('pointerdown', onPointerDown);
    global.addEventListener('pointermove', onPointerMove);
    global.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });
    dom.addEventListener('touchend', onTouchEnd);
    dom.addEventListener('webglcontextlost', onContextLost);

    /* -----------------------------------------------------------------------
     * 5E. OPTIONAL COMPACT IN-MAP HUD (EMBEDDED CHAMBER MAPS)
     * ----------------------------------------------------------------------- */
    function syncHudCheckboxes() {
      if (!layerCheckboxes) return;
      Object.keys(layerCheckboxes).forEach(function (k) {
        if (layerCheckboxes[k]) layerCheckboxes[k].checked = Boolean(state.layers[k]);
      });
    }

    function mountCompactHud() {
      var bar = document.createElement('div');
      bar.style.cssText =
        'position:absolute;top:10px;right:10px;z-index:10;display:flex;flex-wrap:wrap;gap:6px;align-items:center;';

      var btnStyle =
        'background:rgba(8,14,20,0.78);color:#f2eadb;border:1px solid rgba(95,214,224,0.34);' +
        'border-radius:8px;padding:5px 9px;font-size:9px;font-weight:700;letter-spacing:0.14em;' +
        'text-transform:uppercase;cursor:pointer;backdrop-filter:blur(8px);font-family:ui-monospace,monospace;';

      var layersBtn = document.createElement('button');
      layersBtn.type = 'button';
      layersBtn.textContent = 'LAYERS';
      layersBtn.setAttribute('aria-expanded', 'false');
      layersBtn.style.cssText = btnStyle;

      var resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.textContent = 'RESET';
      resetBtn.style.cssText = btnStyle;
      resetBtn.addEventListener('click', function () { if (apiRef) apiRef.resetView(); });

      var fullLink = document.createElement('a');
      fullLink.href = './cambodia-map-3d.html?era=' + encodeURIComponent(state.era);
      fullLink.textContent = 'FULL ATLAS ↗';
      fullLink.style.cssText = btnStyle + 'text-decoration:none;border-color:rgba(200,162,74,0.55);color:#f3cf7a;';

      bar.appendChild(layersBtn);
      bar.appendChild(resetBtn);
      bar.appendChild(fullLink);

      var panel = document.createElement('div');
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-label', '3D Map Layers');
      panel.style.cssText =
        'display:none;position:absolute;top:40px;right:10px;z-index:12;width:168px;padding:10px 12px;border-radius:12px;' +
        'background:rgba(6,12,18,0.88);border:1px solid rgba(200,162,74,0.34);color:#f2eadb;' +
        'backdrop-filter:blur(12px);font-family:ui-monospace,monospace;font-size:10px;letter-spacing:0.1em;';

      var layerDefs = [
        ['terrain', 'TERRAIN'],
        ['water', 'WATER & RIVERS'],
        ['cities', 'CITIES'],
        ['history', 'HISTORY SITES'],
        ['nature', 'NATURE'],
        ['provinces', 'PROVINCES (25)'],
        ['connections', 'ROUTES / CANALS'],
        ['zones', 'ERA ZONES']
      ];
      layerDefs.forEach(function (pair) {
        var row = document.createElement('label');
        row.style.cssText = 'display:flex;align-items:center;gap:7px;padding:3px 0;cursor:pointer;';
        var cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = Boolean(state.layers[pair[0]]);
        cb.style.accentColor = '#d9b052';
        cb.addEventListener('change', function () {
          if (apiRef) apiRef.setLayer(pair[0], cb.checked);
        });
        layerCheckboxes[pair[0]] = cb;
        row.appendChild(cb);
        row.appendChild(document.createTextNode(pair[1]));
        panel.appendChild(row);
      });

      layersBtn.addEventListener('click', function () {
        var open = panel.style.display === 'none';
        panel.style.display = open ? 'block' : 'none';
        layersBtn.setAttribute('aria-expanded', String(open));
      });

      var badge = document.createElement('div');
      badge.style.cssText =
        'position:absolute;top:10px;left:10px;z-index:8;pointer-events:none;' +
        'background:rgba(8,14,20,0.72);border:1px solid rgba(200,162,74,0.28);border-radius:8px;' +
        'padding:4px 9px;font-family:ui-monospace,monospace;font-size:9px;letter-spacing:0.14em;color:#f3cf7a;';
      badge.textContent = renderer ? '3D RELIEF • NATURAL EARTH' : '2D FALLBACK • NATURAL EARTH';

      var hint = document.createElement('div');
      hint.style.cssText =
        'position:absolute;bottom:8px;left:50%;transform:translateX(-50%);z-index:8;pointer-events:none;' +
        'background:rgba(8,14,20,0.68);border:1px solid rgba(255,255,255,0.12);border-radius:999px;' +
        'padding:3px 10px;font-family:ui-monospace,monospace;font-size:8.5px;letter-spacing:0.14em;' +
        'color:rgba(240,234,220,0.78);white-space:nowrap;';
      hint.textContent = renderer
        ? 'DRAG ORBIT • SCROLL ZOOM • RIGHT-DRAG PAN • CLICK PIN'
        : 'CLICK ANY PIN TO INSPECT • WEBGL RECOMMENDED FOR 3D';

      container.appendChild(badge);
      container.appendChild(bar);
      container.appendChild(panel);
      container.appendChild(hint);

      return function () {
        [badge, bar, panel, hint].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
      };
    }

    /* -----------------------------------------------------------------------
     * 5F. OPTIONAL PROGRESSIVE HD AWS TERRARIUM DEM ELEVATION UPGRADE
     * ----------------------------------------------------------------------- */
    function loadTerrariumDEM() {
      var z = 6;
      var n = Math.pow(2, z);
      function lon2x(lo) { return clamp(Math.floor(((lo + 180) / 360) * n), 0, n - 1); }
      function lat2y(la) {
        var r = la * Math.PI / 180;
        return clamp(Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) * 0.5 * n), 0, n - 1);
      }
      var minX = lon2x(geo.bbox.minLon), maxX = lon2x(geo.bbox.maxLon);
      var minY = lat2y(geo.bbox.maxLat), maxY = lat2y(geo.bbox.minLat);
      var cw = (maxX - minX + 1) * 256, ch = (maxY - minY + 1) * 256;
      var canvas = document.createElement('canvas');
      canvas.width = cw; canvas.height = ch;
      var cctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!cctx) return Promise.resolve({ ok: false, reason: 'no-2d' });

      var loaded = 0;
      var jobs = [];
      for (var ty = minY; ty <= maxY; ty++) {
        for (var tx = minX; tx <= maxX; tx++) {
          (function (x, y) {
            jobs.push(new Promise(function (resolve) {
              var img = new Image();
              img.crossOrigin = 'anonymous';
              img.onload = function () {
                try { cctx.drawImage(img, (x - minX) * 256, (y - minY) * 256); loaded++; } catch (_) {}
                resolve();
              };
              img.onerror = function () { resolve(); };
              img.src = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/' + z + '/' + x + '/' + y + '.png';
            }));
          })(tx, ty);
        }
      }
      return Promise.all(jobs).then(function () {
        if (!loaded || disposed) return { ok: false, reason: 'offline' };
        try {
          var imgData = cctx.getImageData(0, 0, cw, ch);
          demCanvas = { data: imgData.data, width: cw, height: ch, minX: minX, minY: minY, z: z };
          state.demStatus = 'terrarium';
          refreshTerrainElevation();
          return { ok: true, tiles: loaded };
        } catch (_) {
          return { ok: false, reason: 'cors' };
        }
      });
    }

    /* -----------------------------------------------------------------------
     * 5G. BUILD SCENE, RESIZE & ANIMATION LOOP
     * ----------------------------------------------------------------------- */
    buildTerrainMesh();
    rebuildMarkers();
    applyThemeColors();
    resetView(true);
    var hudCleanup3D = opts.compactHud ? mountCompactHud() : function () {};

    var cachedW = initW, cachedH = initH;
    function resize() {
      if (disposed) return;
      var w = Math.max(200, container.clientWidth || (isFull ? global.innerWidth : cachedW));
      var h = Math.max(180, container.clientHeight || (isFull ? global.innerHeight : cachedH));
      if (w === cachedW && h === cachedH) return;
      cachedW = w; cachedH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    global.addEventListener('resize', resize);

    var _projVec = new THREE.Vector3();
    var _worldVec = new THREE.Vector3();
    var rafId = 0;

    function updateProjectedLabels() {
      for (var i = 0; i < labelEls.length; i++) {
        var item = labelEls[i];
        var m = item.entry;
        if (!m.group.visible) { item.el.style.display = 'none'; continue; }
        m.sphere.getWorldPosition(_worldVec);
        _projVec.copy(_worldVec).project(camera);
        if (_projVec.z > 1 || _projVec.x < -1.15 || _projVec.x > 1.15 || _projVec.y < -1.15 || _projVec.y > 1.15) {
          item.el.style.display = 'none';
          continue;
        }
        var px = (_projVec.x * 0.5 + 0.5) * cachedW;
        var py = (-_projVec.y * 0.5 + 0.5) * cachedH;
        item.el.style.display = 'block';
        item.el.style.left = px.toFixed(1) + 'px';
        item.el.style.top = (py - 12).toFixed(1) + 'px';
        item.el.style.opacity = m.selected ? '1' : (m.active ? '0.94' : '0.26');
        item.el.style.zIndex = m.selected ? '6' : '4';
      }
    }

    function animate() {
      if (disposed) return;
      rafId = global.requestAnimationFrame(animate);
      if (document.hidden) return;

      var t = performance.now() * 0.001;
      var damp = isReducedMotion ? 1.0 : 0.082;
      cam.theta += (cam.targetTheta - cam.theta) * damp;
      cam.phi += (cam.targetPhi - cam.phi) * damp;
      cam.radius += (cam.targetRadius - cam.radius) * damp;
      cam.pan.lerp(cam.targetPan, damp);
      applyCameraImmediate();

      if (!isReducedMotion) {
        // Gentle pulsing base rings on active beacons
        for (var i = 0; i < markers.length; i++) {
          var m = markers[i];
          if (!m.group.visible) continue;
          var pulse = m.selected ? (1.18 + 0.16 * Math.sin(t * 3.8)) : (1.0 + 0.09 * Math.sin(t * 2.1 + i));
          m.ring.scale.setScalar(pulse);
        }
        // Subtle seasonal breathing of Tonlé Sap monsoon halo
        if (monsoonHaloMesh && state.layers.water) {
          monsoonHaloMesh.material.opacity = (state.theme === 'light' ? 0.18 : 0.15) + 0.06 * Math.sin(t * 0.9);
        }
        // Animated traveling pulse beads along active historical routes/canals
        if (state.layers.connections) {
          for (var r = 0; r < animatedRoutes.length; r++) {
            var ar = animatedRoutes[r];
            if (!ar.bead.visible) continue;
            var u = (t * 0.14 + ar.phase) % 1;
            ar.curve.getPoint(u, ar.bead.position);
          }
        }
      }

      updateProjectedLabels();
      renderer.render(scene, camera);
    }

    if (reducedMedia && typeof reducedMedia.addEventListener === 'function') {
      reducedMedia.addEventListener('change', function (ev) { isReducedMotion = Boolean(ev.matches); });
    }

    animate();

    apiRef = {
      isWebGL: true,
      setEra: function (era) {
        if (!era) return;
        state.era = era;
        rebuildEraOverlays();
        rebuildMarkers();
        resetView(false);
      },
      setYear: function (y) {
        state.year = (y === null || y === undefined || y === '') ? null : Number(y);
        refreshVisibilityAndDates();
      },
      setLayer: function (k, v) {
        state.layers[k] = Boolean(v);
        refreshVisibilityAndDates();
        syncHudCheckboxes();
      },
      setLayers: function (map) {
        Object.keys(map || {}).forEach(function (k) { state.layers[k] = Boolean(map[k]); });
        refreshVisibilityAndDates();
        syncHudCheckboxes();
      },
      getLayers: function () { return Object.assign({}, state.layers); },
      setTheme: function (th) {
        state.theme = th === 'light' ? 'light' : 'dark';
        applyThemeColors();
      },
      selectSite: selectSite,
      flyTo: flyTo,
      resetView: function () { resetView(false); },
      startTour: function () {
        var pool = getVisibleSites().filter(function (s) { return siteActiveAtYear(s, state.year); });
        if (state.era === 'all') {
          var featured = pool.filter(function (s) { return s.tour; });
          if (featured.length >= 3) pool = featured;
        }
        if (!pool.length) return null;
        tour.stops = pool; tour.active = true; tour.index = 0;
        var st = tour.stops[0];
        selectSite(st.id, false);
        if (typeof opts.onTourChange === 'function') opts.onTourChange(tour);
        return st;
      },
      nextTour: function () {
        if (!tour.active || !tour.stops.length) return null;
        tour.index = (tour.index + 1) % tour.stops.length;
        var st = tour.stops[tour.index];
        selectSite(st.id, false);
        if (typeof opts.onTourChange === 'function') opts.onTourChange(tour);
        return st;
      },
      prevTour: function () {
        if (!tour.active || !tour.stops.length) return null;
        tour.index = (tour.index - 1 + tour.stops.length) % tour.stops.length;
        var st = tour.stops[tour.index];
        selectSite(st.id, false);
        if (typeof opts.onTourChange === 'function') opts.onTourChange(tour);
        return st;
      },
      exitTour: function () {
        tour.active = false; tour.index = -1; tour.stops = [];
        if (typeof opts.onTourChange === 'function') opts.onTourChange(tour);
      },
      isTourActive: function () { return tour.active; },
      getSites: function () { return getVisibleSites(); },
      setExternalFilter: function (idSet) {
        state.externalFilter = idSet ? (typeof idSet.has === 'function' ? idSet : new Set(idSet)) : null;
        refreshVisibilityAndDates();
      },
      loadTerrariumDEM: loadTerrariumDEM,
      resize: resize,
      dispose: function () {
        if (disposed) return;
        disposed = true;
        if (rafId && typeof global.cancelAnimationFrame === 'function') global.cancelAnimationFrame(rafId);
        global.removeEventListener('pointermove', onPointerMove);
        global.removeEventListener('pointerup', onPointerUp);
        global.removeEventListener('resize', resize);
        dom.removeEventListener('contextmenu', onContextMenu);
        dom.removeEventListener('pointerdown', onPointerDown);
        dom.removeEventListener('wheel', onWheel);
        dom.removeEventListener('touchstart', onTouchStart);
        dom.removeEventListener('touchmove', onTouchMove);
        dom.removeEventListener('touchend', onTouchEnd);
        dom.removeEventListener('webglcontextlost', onContextLost);
        hudCleanup3D();
        clearLabels();
        [terrainGroup, waterGroup, provinceGroup, zoneGroup, connectionGroup, markerGroup, gratGroup].forEach(clearGroup);
        disposeObject(baseDisc);
        try { renderer.dispose(); } catch (_) {}
        if (dom.parentNode) dom.parentNode.removeChild(dom);
        if (labelLayer.parentNode) labelLayer.parentNode.removeChild(labelLayer);
      }
    };

    return apiRef;
  }

  global.CMC_CAMBODIA_ARCHIVE_SITES = ARCHIVE_SITES;
  global.CambodiaSpatialMap = {
    create: create,
    SITES: ARCHIVE_SITES,
    CONNECTIONS: ERA_CONNECTIONS,
    ERA_DATE_META: ERA_DATE_META,
    STANDALONE_DATE_STOPS: STANDALONE_DATE_STOPS,
    formatYearShort: formatYearShort,
    formatCoords: formatCoords,
    siteActiveAtYear: siteActiveAtYear,
    proceduralElevationMeters: proceduralElevationMeters
  };
})(typeof window !== 'undefined' ? window : globalThis);
