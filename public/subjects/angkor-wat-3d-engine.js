/* ============================================================================
 * KHMER TIME ARCHIVE — ANGKOR WAT 3D EXTERIOR DETAIL & HERITAGE RECONSTRUCTION
 *
 * Modular Three.js r128 Educational Reconstruction Engine
 *  - Preserves existing explorer interaction model (orbit, pan, zoom, pinch,
 *    double-click focus, hotspots, guided tour, info cards, Architectural View,
 *    Reset View, Daylight/Night cmc-theme sync, 2D SVG schematic fallback).
 *  - True West-facing orientation (+Z = West approach, -Z = East, -X = North, +X = South).
 *  - Redented multi-tier Khmer prasat lotus-bud towers (zero smooth cones).
 *  - Procedural weathered sandstone PBR textures (albedo, bump, roughness).
 *  - 4 distinct carved sandstone Devata/Apsara relief variants + localized LOD 2
 *    sculpted 3D relief niche geometry with carved facial & crown detail.
 *  - 5 historically positioned 3rd-Enclosure narrative bas-relief panels with
 *    hover discovery (surrounding dim + cyan outline + restrained gold accent).
 *  - 3-tier distance-based LOD (LOD 0 Massing, LOD 1 Architecture, LOD 2 Detail).
 *  - Digital Archaeological Scan mode (ARCHITECTURAL VIEW).
 *  - Optional "WHY ANGKOR MATTERS" Heritage Discovery Mode (markers 01–08)
 *    sourced from UNESCO #668, APSARA National Authority, WMF, EFEO & GACP.
 * ============================================================================ */
(function (global) {
    'use strict';

    /* ------------------------------------------------------------------------
     * 1. AUTHORITATIVE DATASETS (WITH SOURCE CITATIONS & CERTAINTY STATUS)
     * ------------------------------------------------------------------------ */
    const ANGKOR_HOTSPOTS = [
        {
            id: 'central-sanctuary',
            title: 'CENTRAL SANCTUARY & QUINCUNX TOWERS (BAKAN)',
            khmerTitle: 'បាកាន និង ប្រាង្គទាំងប្រាំ • Prasat Kandal',
            category: 'ARCHITECTURE • FIRST ENCLOSURE',
            certainty: 'Verified Record',
            shortDescription: 'Upper 60 × 60 m stepped sandstone platform (Bakan) crowned by five redented, lotus-bud prasat towers connected by axial cruciform galleries.',
            historicalSignificance: 'Built under King Suryavarman II (r. c. 1113–1150 CE). The central tower rises ~42–43 m above the Bakan terrace (~65 m above ground), linked via twelve steep stairways (~70° incline) with 40 steps each.',
            symbolism: 'Conventionally interpreted as the five peaks of Mount Meru, the cosmic axis of Hindu and later Khmer Buddhist cosmology. Originally enshrined Vishnu; adapted for Theravada Buddhist worship in later centuries.',
            period: 'Early 12th Century CE (Angkorian)',
            source: 'UNESCO World Heritage Dossier #668; APSARA National Authority; M. Glaize (EFEO)',
            citations: [
                'UNESCO World Heritage Centre — Angkor (Ref. 668, Criteria i–iv, inscribed 1992)',
                'APSARA National Authority — Angkor Wat Architectural Survey',
                'Maurice Glaize, The Monuments of the Angkor Group (EFEO)'
            ],
            reconstructionNote: 'Verified quincunx plan, axial gallery links, 12 steep staircases, and redented ogival silhouette; horizontal scale is compacted slightly relative to tower height for whole-monument legibility.',
            position3D: [0, 5.95, -0.55],
            cameraTarget: [0, 3.85, -0.55],
            cameraDist: 10.2,
            cameraTheta: 0.54,
            cameraPhi: 1.06,
            highlightKey: 'towers',
            deeperNotes: 'Unlike earlier Khmer temple-mountains whose five towers sat as smaller independent brick shrines, Angkor Wat unifies its five redented sandstone towers through vaulted perimeter galleries and four covered axial passages converging on the central cruciform cella.'
        },
        {
            id: 'concentric-galleries',
            title: 'THIRD ENCLOSURE & BAS-RELIEF GALLERIES',
            khmerTitle: 'ថែវទី៣ • Gallery of Bas-Reliefs',
            category: 'BAS-RELIEF AREAS • THIRD ENCLOSURE',
            certainty: 'Verified Record',
            shortDescription: 'Outer rectangular gallery (187 × 215 m real scale) with open outer colonnades, curved corbel-vaulted roofs, and ~800 m of continuous inner sandstone bas-reliefs.',
            historicalSignificance: 'Houses eight principal narrative relief panels standing ~2 m high (>1,000–1,200 m² of carved sandstone), including the Churning of the Ocean of Milk and the earliest known monumental depiction of an Angkorian king (Suryavarman II).',
            symbolism: 'Intended to be read in ritual sequence around the perimeter, forming a threshold of epic narrative separating earthly domains from the elevated inner sanctuaries.',
            period: '12th c. CE (two NE panels completed mid-16th c. under King Ang Chan)',
            source: 'APSARA National Authority; World Monuments Fund (2006–2013); M. Glaize (EFEO)',
            citations: [
                'World Monuments Fund — Conservation of the Churning of the Sea of Milk Gallery (2006–2013)',
                'Maurice Glaize, The Monuments of the Angkor Group (EFEO)',
                '16th-century Angkor Wat inscriptions recording King Ang Chan’s gallery completions'
            ],
            reconstructionNote: 'Corbel-vaulted roof curve, outer half-gallery columns, and cardinal locations of major panels match site plans; panel relief textures are stylized educational representations.',
            position3D: [3.95, 1.55, 1.85],
            cameraTarget: [2.85, 1.15, 1.1],
            cameraDist: 8.6,
            cameraTheta: 0.92,
            cameraPhi: 1.18,
            highlightKey: 'galleries',
            deeperNotes: 'Double-row square sandstone piers support half-vault side aisles that buttress the main corbelled gallery roof. Two northeastern bays were left incomplete in the 12th century and carved under King Ang Chan in the mid-16th century, giving archaeologists rare evidence of carving workshop stages.'
        },
        {
            id: 'causeway-naga',
            title: 'WESTERN CAUSEWAY & NAGA BALUSTRADES',
            khmerTitle: 'ស្ពានហាល និង បង្កាន់ដៃនាគ • Approach Axis',
            category: 'CAUSEWAY • WESTWARD ORIENTATION',
            certainty: 'Active Debate / Uncertain',
            shortDescription: 'Raised sandstone processional walkway (12 m wide across the moat and ~347 m inner causeway in reality), framed by multi-headed Naga serpent balustrades and paired reflecting pools.',
            historicalSignificance: 'Unlike most Angkorian temples that face east toward the rising sun, Angkor Wat opens prominently to the west along a raised axial embankment terminating at a cruciform Terrace of Honor.',
            symbolism: 'Scholars associate westward orientation with Vishnu (guardian of the west) and/or a funerary/posthumous royal temple role; exact original name and primary function remain actively debated due to absence of a surviving foundation stele.',
            period: '12th Century CE (with later restoration)',
            source: 'Charles Higham; APSARA National Authority; EFEO',
            citations: [
                'Charles Higham — Early Cultures of Mainland Southeast Asia (notes absence of direct foundation epigraphy)',
                'APSARA National Authority — Western Causeway Conservation Reports (with Sophia University)'
            ],
            reconstructionNote: 'Axis, cruciform terrace, paired pools, and seven-headed Naga hoods are grounded in site layout; individual serpent scales and lion statues are simplified carved massing.',
            position3D: [0, 0.58, 7.6],
            cameraTarget: [0, 0.55, 5.8],
            cameraDist: 9.8,
            cameraTheta: 0.42,
            cameraPhi: 1.12,
            highlightKey: 'causeway',
            deeperNotes: 'The Naga balustrade symbolizes a mythic rainbow bridge linking the human and divine worlds across the cosmic ocean of the moat. Flanking inner reflecting ponds (especially the northern basin) frame the iconic reflection of all five towers.'
        },
        {
            id: 'western-gopura',
            title: 'WESTERN ENTRANCE PAVILION (GOPURA)',
            khmerTitle: 'គោបុរៈខាងលិច • Axial Gateway',
            category: 'ENTRANCE STRUCTURES • THIRD ENCLOSURE',
            certainty: 'Verified Record',
            shortDescription: 'Three-part symmetrical gateway pavilion with cruciform chambers, colonnaded wings, carved lintels, stacked ogival pediments, and stepped entrance towers.',
            historicalSignificance: 'Anchors the western axis of the enclosure, filtering ceremonial approach from the cruciform Terrace of Honor directly into the Preah Poan cruciform cloister.',
            symbolism: 'Marks the ritual transition from the outer precinct into the ordered mandala geometry of the temple galleries.',
            period: '12th Century CE',
            source: 'M. Glaize (EFEO); APSARA National Authority',
            citations: [
                'Maurice Glaize, The Monuments of the Angkor Group (EFEO) — Gopura & Pediment Descriptions',
                'German Apsara Conservation Project (GACP) — Western Entrance Devata Documentation'
            ],
            reconstructionNote: 'Note that the distant outer 4th-enclosure western gopura (235 m wide with elephant gates) is represented in compact form at the moat perimeter; upper tiers of its three outer towers are historically truncated.',
            position3D: [0, 2.05, 4.15],
            cameraTarget: [0, 1.35, 3.65],
            cameraDist: 8.2,
            cameraTheta: 0.25,
            cameraPhi: 1.15,
            highlightKey: 'gopura',
            deeperNotes: 'Both exterior and interior doorways bear carved horizontal lintels framed by octagonal colonnettes and topped by soaring triangular frontons (pediments) bordered with curling stone foliage.'
        },
        {
            id: 'courtyards-libraries',
            title: 'PREAH POAN CLOISTER & LIBRARY PAVILIONS',
            khmerTitle: 'ព្រះពាន់ និង បណ្ណាល័យ • Cruciform Court',
            category: 'COURTYARDS • DEVATA GALLERIES',
            certainty: 'Scholarly Consensus',
            shortDescription: 'Cruciform columned cloister (Preah Poan, "Gallery of a Thousand Buddhas") linking the 3rd and 2nd enclosures around four sunken paved basins, flanked by paired sandstone Library pavilions.',
            historicalSignificance: 'Over centuries of Buddhist pilgrimage, hundreds of devotional Buddha statues were placed inside Preah Poan. The 2nd enclosure walls rising behind it carry dense registers of individually carved standing devata figures.',
            symbolism: 'Some scholars propose the four sunken courtyard basins and second enclosure could hold ritual water mirroring the cosmic ocean; whether flooding was temporary/ceremonial or purely drainage-related remains uncertain.',
            period: '12th Century CE (Buddhist dedications 16th–19th c.)',
            source: 'APSARA National Authority; M. Glaize (EFEO); Devata Database Project',
            citations: [
                'Maurice Glaize, The Monuments of the Angkor Group — Preah Poan & Libraries',
                'Sappho Marchal (1927) & Devata Database Project — 1,737 to 1,796 carved devatas'
            ],
            reconstructionNote: 'The label "library" is a modern archaeological convention; their exact ritual use (likely storing sacred texts, fire, or paraphernalia) is not conclusively confirmed by inscriptions.',
            position3D: [-2.45, 1.35, 2.55],
            cameraTarget: [-1.5, 1.15, 2.05],
            cameraDist: 7.4,
            cameraTheta: -0.58,
            cameraPhi: 1.12,
            highlightKey: 'libraries',
            deeperNotes: 'Between the 3rd and 2nd enclosures sit two outer libraries flanking Preah Poan; two smaller inner libraries stand inside the 2nd enclosure court. Each rests on a molded plinth with elevated porch stairs and curved imitation-tile barrel roofs.'
        },
        {
            id: 'surrounding-moat',
            title: 'SURROUNDING MOAT & HYDRAULIC LANDSCAPE',
            khmerTitle: 'កសិន្ធុ • Encircling Water Basin',
            category: 'HYDROLOGY • OUTER ENCLOSURE',
            certainty: 'Verified Record',
            shortDescription: 'Broad rectangular water basin (~190 m wide, ~5.5 km perimeter in reality) lined with stepped laterite and sandstone embankments enclosing ~162.6 ha inside the outer wall.',
            historicalSignificance: 'Stabilizes the sandy subsoil groundwater table beneath the massive sandstone temple-mountain across alternating monsoon flood and dry seasons, preventing structural subsidence.',
            symbolism: 'Represents the primordial ocean encircling the mountain ranges around Mount Meru.',
            period: '12th Century CE (Angkor Hydraulic Network)',
            source: 'UNESCO Dossier #668; Fletcher, Evans et al. (LiDAR Surveys, 2015)',
            citations: [
                'UNESCO World Heritage Centre — Angkor (Ref. 668): Hydraulic engineering systems',
                'Fletcher et al. (2015) — LiDAR analysis of Angkor Wat levelling platform & outer enclosure grid'
            ],
            reconstructionNote: 'The surrounding moat is shown scaled down in outer width relative to the central temple so both shoreline embankments and upper sanctuary towers remain framed together.',
            position3D: [6.8, 0.25, 5.2],
            cameraTarget: [2.2, 0.55, 2.4],
            cameraDist: 17.8,
            cameraTheta: 0.72,
            cameraPhi: 1.02,
            highlightKey: 'moat',
            deeperNotes: 'Airborne LiDAR surveys have revealed orthogonal grid traces inside Angkor Wat’s vast outer precinct (~1,025 × 800 m inner walled zone), showing that wooden residential and administrative structures once surrounded the stone core.'
        }
    ];

    /* 5 Interactive Narrative Bas-Relief Panels on authentic 3rd-Enclosure walls */
    const ANGKOR_RELIEFS = [
        {
            id: 'relief-milk-ocean',
            type: 'relief',
            title: 'CHURNING OF THE OCEAN OF MILK',
            khmerTitle: 'កូរសមុទ្រទឹកដោះ • Samudra Manthan',
            wing: 'East Gallery • South Wing (49 m real length)',
            category: 'BAS-RELIEF • COSMIC MYTH',
            certainty: 'Verified Record',
            shortDescription: 'Symmetrical three-register sandstone relief depicting 92 asuras and 88 devas pulling the serpent Vasuki wrapped around Mount Mandara to churn amrita (elixir of immortality), presided over by Vishnu at center.',
            historicalSignificance: 'Considered a high-water mark of rhythmic 12th-century Khmer low-relief carving. Conserved between 2006 and 2013 by the World Monuments Fund and APSARA National Authority to arrest roof leakage and salt efflorescence.',
            symbolism: 'Visualizes cosmic cooperation and creative tension from the Bhagavata Purana and Vishnu Purana; above the figures float a continuous frieze of tiny dancing apsaras.',
            period: 'Early 12th Century CE',
            source: 'World Monuments Fund (2006–2013); APSARA National Authority; M. Glaize (EFEO)',
            citations: [
                'World Monuments Fund — Churning of the Sea of Milk Gallery Conservation Plan',
                'Maurice Glaize, The Monuments of the Angkor Group (counts 92 asuras left, 88 devas right)'
            ],
            reconstructionNote: 'Stylized educational sandstone relief texture and LOD 2 depth ribs depicting the documented three-tier symmetrical composition; not a photogrammetric scan of individual faces.',
            panelKey: 'milk',
            worldPos: [1.55, 1.08, -4.02],
            normalDir: [0, 0, -1],
            size: [2.65, 0.72],
            cameraTheta: Math.PI - 0.36,
            cameraPhi: 1.32,
            cameraDist: 4.1,
            cameraTarget: [1.55, 1.08, -4.02]
        },
        {
            id: 'relief-suryavarman',
            type: 'relief',
            title: 'PROCESSION OF KING SURYAVARMAN II',
            khmerTitle: 'ក្បួនទ័ពព្រះបាទសូរ្យវរ្ម័នទី២ • Royal Army',
            wing: 'South Gallery • West Wing (~94 m real length)',
            category: 'BAS-RELIEF • HISTORICAL RECORD',
            certainty: 'Verified Record',
            shortDescription: 'Multi-register royal procession showing King Suryavarman II enthroned under tiered parasols and riding his war elephant alongside named commanders, Khmer regiments, and allied Siam troops.',
            historicalSignificance: 'The earliest known monumental relief depicting an actual Angkorian monarch and his court identified by short Khmer/Sanskrit accompanying inscriptions.',
            symbolism: 'Projects sovereign authority, state ceremony, military organization, and the king’s posthumous title Paramavishnuloka.',
            period: 'Early 12th Century CE',
            source: 'EFEO Epigraphy; APSARA National Authority; Charles Higham',
            citations: [
                'Maurice Glaize, The Monuments of the Angkor Group — South Gallery West Wing',
                'EFEO inscriptions identifying King Suryavarman II & marching commanders'
            ],
            reconstructionNote: 'Stylized educational low-relief representation illustrating tiered horizontal procession registers, royal parasols, and diagonal spear rhythm.',
            panelKey: 'surya',
            worldPos: [3.94, 1.08, 1.45],
            normalDir: [1, 0, 0],
            size: [2.55, 0.72],
            cameraTheta: Math.PI * 0.5 - 0.32,
            cameraPhi: 1.32,
            cameraDist: 4.1,
            cameraTarget: [3.94, 1.08, 1.45]
        },
        {
            id: 'relief-kurukshetra',
            type: 'relief',
            title: 'BATTLE OF KURUKSHETRA (MAHABHARATA)',
            khmerTitle: 'សង្គ្រាមកុរុក្សេត្រ • West Gallery South',
            wing: 'West Gallery • South Wing (~49 m real length)',
            category: 'BAS-RELIEF • EPIC NARRATIVE',
            certainty: 'Verified Record',
            shortDescription: 'Climactic clash of the Pandava and Kaurava armies advancing from opposing ends in dense overlapping lines of horse-drawn chariots, war elephants, and foot archers.',
            historicalSignificance: 'Directly greets visitors entering from the western approach and proceeding counter-clockwise along the gallery wall.',
            symbolism: 'Illustrates duty (dharma), sacrifice, and heroic conflict drawn from the Sanskrit epic Mahabharata.',
            period: 'Early 12th Century CE',
            source: 'M. Glaize (EFEO); APSARA National Authority',
            citations: [
                'Maurice Glaize, The Monuments of the Angkor Group — West Gallery South Section'
            ],
            reconstructionNote: 'Stylized educational sandstone relief capturing converging diagonal warrior/chariot composition in weathered stone.',
            panelKey: 'kuru',
            worldPos: [2.15, 1.08, 3.88],
            normalDir: [0, 0, 1],
            size: [2.15, 0.72],
            cameraTheta: 0.34,
            cameraPhi: 1.32,
            cameraDist: 3.9,
            cameraTarget: [2.15, 1.08, 3.88]
        },
        {
            id: 'relief-heavens-hells',
            type: 'relief',
            title: 'JUDGMENT OF YAMA: HEAVENS & HELLS',
            khmerTitle: 'ឋានសួគ៌ និង ឋាននរក • South Gallery East',
            wing: 'South Gallery • East Wing (~66 m real length)',
            category: 'BAS-RELIEF • COSMOLOGY',
            certainty: 'Verified Record',
            shortDescription: 'Three horizontal bands depicting the judicial court of Yama dividing the deceased between 37 inscribed palatial heavens above and 32 realms of punishment below, bordered by garudas and apsaras.',
            historicalSignificance: 'Accompanied by short Old Khmer captions naming individual heavens and hells, documenting medieval Khmer moral cosmology and vernacular script.',
            symbolism: 'Conveys karmic justice and moral order governing earthly conduct.',
            period: 'Early 12th Century CE',
            source: 'EFEO Epigraphy; APSARA National Authority',
            citations: [
                'Maurice Glaize, The Monuments of the Angkor Group — 37 heavens & 32 hells captions'
            ],
            reconstructionNote: 'Stylized educational three-register sandstone relief illustrating architectural separation of upper and lower bands.',
            panelKey: 'yama',
            worldPos: [3.94, 1.08, -1.65],
            normalDir: [1, 0, 0],
            size: [2.45, 0.72],
            cameraTheta: Math.PI * 0.5 + 0.30,
            cameraPhi: 1.32,
            cameraDist: 4.1,
            cameraTarget: [3.94, 1.08, -1.65]
        },
        {
            id: 'relief-lanka',
            type: 'relief',
            title: 'BATTLE OF LANKA (RAMAYANA)',
            khmerTitle: 'សង្គ្រាមលង្កា • West Gallery North',
            wing: 'West Gallery • North Wing (~51 m real length)',
            category: 'BAS-RELIEF • EPIC NARRATIVE',
            certainty: 'Verified Record',
            shortDescription: 'High-energy sculptural frieze depicting Rama atop Hanuman and the monkey army clashing with the multi-armed Ravana’s forces from the Ramayana (Reamker tradition in Cambodia).',
            historicalSignificance: 'Showcases intricate depth layering and dramatic overlapping diagonals carved in shallow sandstone relief (~1–2 cm depth).',
            symbolism: 'Triumph of cosmic harmony over disorder; part of the enduring Cambodian Reamker literary and performing arts heritage.',
            period: 'Early 12th Century CE',
            source: 'M. Glaize (EFEO); APSARA National Authority',
            citations: [
                'Maurice Glaize, The Monuments of the Angkor Group — West Gallery North Section'
            ],
            reconstructionNote: 'Stylized educational sandstone relief showing dynamic diagonal melee framing; not a 1:1 scan.',
            panelKey: 'lanka',
            worldPos: [-2.15, 1.08, 3.88],
            normalDir: [0, 0, 1],
            size: [2.15, 0.72],
            cameraTheta: -0.34,
            cameraPhi: 1.32,
            cameraDist: 3.9,
            cameraTarget: [-2.15, 1.08, 3.88]
        }
    ];

    /* 4 Distinct Featured Devata / Apsara Carved Sandstone Niches (No identical faces!) */
    const ANGKOR_CARVINGS = [
        {
            id: 'devata-tri-crest',
            type: 'carving',
            variant: 0,
            title: 'DEVATA NICHE • TRI-POINTED FLORAL HEADDRESS',
            khmerTitle: 'ទេវតា • Standing Female Divinity (Type A)',
            wing: 'Western Gopura • Inner South Pilaster',
            category: 'SCULPTURE • CARVED SANDSTONE RELIEF',
            certainty: 'Verified Record',
            shortDescription: 'Standing female divinity carved directly into the sandstone wall niche, wearing a three-pointed flared floral crown (mukuta), elongated teardrop earrings, beaded broad collar, and pleated sampot wrap.',
            historicalSignificance: 'Art historians distinguish standing devatas from dancing/flying apsaras. Surveys count 1,737 (Sappho Marchal, 1927) to 1,796 (Devata Database Project) unique devatas across Angkor Wat—no two strictly identical.',
            symbolism: 'Celestial guardian/attendant deities of the sacred precinct. Whether specific portraits reflect historical royal court women remains an unconfirmed hypothesis rather than established epigraphic fact.',
            period: '12th Century CE',
            source: 'German Apsara Conservation Project (GACP); Sappho Marchal (1927); Devata Database',
            citations: [
                'Sappho Marchal, Costumes et Parures Khmers (1927) — 1,737 catalogued devatas',
                'German Apsara Conservation Project (TH Köln / APSARA) — sandstone conservation surveys'
            ],
            reconstructionNote: 'Educational procedural sandstone relief & LOD 2 sculpted niche inspired by documented tri-crest Angkor Wat devata proportions; distinct facial plane, weathered edges, no invented text.',
            worldPos: [0.92, 1.28, 3.96],
            rotY: 0,
            cameraTheta: 0.22,
            cameraPhi: 1.38,
            cameraDist: 2.35,
            cameraTarget: [0.92, 1.28, 3.92]
        },
        {
            id: 'devata-braid-loops',
            type: 'carving',
            variant: 1,
            title: 'DEVATA NICHE • LOOPED BRAID COIFFURE',
            khmerTitle: 'ទេវតា • Standing Divinity (Type B)',
            wing: 'Second Enclosure • Western Facade North',
            category: 'SCULPTURE • CARVED SANDSTONE RELIEF',
            certainty: 'Verified Record',
            shortDescription: 'Weathered sandstone relief niche showcasing twin lateral braided hair-loops flanking a central knotted chignon—one of over 36 documented headdress variations catalogued at Angkor Wat.',
            historicalSignificance: 'Protected beneath second-enclosure cornices, courtyard devatas retain crisp sandstone brow ridges, almond-shaped eyes, patterned sampot textiles, and armlet engravings.',
            symbolism: 'Revered celestial inhabitants animating the upper sacred tiers as visitors ascend toward the Bakan.',
            period: '12th Century CE',
            source: 'Sappho Marchal (1927); GACP; APSARA National Authority',
            citations: [
                'German Apsara Conservation Project — Stone Decay & Salt Scaling Classification',
                'Devata Database Project — Coiffure & Ornament Typology (1,796 documented figures)'
            ],
            reconstructionNote: 'Stylized sandstone sculpture reconstruction illustrating distinct looped coiffure, brow/nose/lip carving planes, and aged surface roughness.',
            worldPos: [-1.18, 2.02, 2.02],
            rotY: 0,
            cameraTheta: -0.26,
            cameraPhi: 1.34,
            cameraDist: 2.35,
            cameraTarget: [-1.18, 2.02, 1.98]
        },
        {
            id: 'devata-five-lobed',
            type: 'carving',
            variant: 2,
            title: 'DEVATA NICHE • FIVE-LOBED DIADEM CROWN',
            khmerTitle: 'ទេវតា • Standing Divinity (Type C)',
            wing: 'Second Enclosure • Western Facade South',
            category: 'SCULPTURE • CARVED SANDSTONE RELIEF',
            certainty: 'Verified Record',
            shortDescription: 'High-relief devata holding dual lotus stems, framed within a pointed foliate arch with rosette border medallions and carved sandstone drapery pleats.',
            historicalSignificance: 'Traces of ancient mineral pigment and later gilding observed by conservation scientists indicate selected reliefs were once selectively enhanced with color, though exact original date of some coatings remains uncertain.',
            symbolism: 'Lotus buds signify spiritual purity and renewal across Hindu and Buddhist iconography.',
            period: '12th Century CE',
            source: 'GACP; APSARA National Authority; M. Glaize (EFEO)',
            citations: [
                'German Apsara Conservation Project — Pigment Trace Studies',
                'Maurice Glaize, The Monuments of the Angkor Group — Second Enclosure Façades'
            ],
            reconstructionNote: 'Stylized sandstone sculpture reconstruction showing weathered five-lobed crown and recessed niche depth.',
            worldPos: [1.18, 2.02, 2.02],
            rotY: 0,
            cameraTheta: 0.26,
            cameraPhi: 1.34,
            cameraDist: 2.35,
            cameraTarget: [1.18, 2.02, 1.98]
        },
        {
            id: 'devata-weathered',
            type: 'carving',
            variant: 3,
            title: 'DEVATA NICHE • WEATHERED & UNFINISHED EVIDENCE',
            khmerTitle: 'ទេវតា • Evolving Workshop Carving (Type D)',
            wing: 'Western Gopura • Inner North Pilaster',
            category: 'SCULPTURE • CONSERVATION & TECHNIQUE',
            certainty: 'Verified Record',
            shortDescription: 'Shallower, subtly weathered sandstone figure exhibiting softened facial contours, light gray-green lichen patina, and partially finished background foliage.',
            historicalSignificance: 'Both unfinished devata outlines and weathered exposed panels reveal how royal workshops incised contour guides first before progressively deepening relief planes—and why sandstone flaking requires active conservation.',
            symbolism: 'Illustrates the living material history of the stone itself across nine centuries of tropical monsoons.',
            period: '12th Century CE (active conservation today)',
            source: 'GACP; APSARA National Authority; H. Kim (2010)',
            citations: [
                'German Apsara Conservation Project — Emergency Stabilization of Delaminating Reliefs',
                'APSARA National Authority — Stone Conservation Reports'
            ],
            reconstructionNote: 'Demonstrates authentic variation between crisply sheltered carvings and rain-weathered / partially completed stone surfaces.',
            worldPos: [-0.92, 1.28, 3.96],
            rotY: 0,
            cameraTheta: -0.22,
            cameraPhi: 1.38,
            cameraDist: 2.35,
            cameraTarget: [-0.92, 1.28, 3.92]
        }
    ];

    /* 8 Numbered Heritage Discovery Markers ("WHY ANGKOR MATTERS" Mode) */
    const HERITAGE_MARKERS = [
        {
            num: '01',
            id: 'hm-architecture',
            category: 'ARCHITECTURE',
            title: 'Synthesis of Temple-Mountain & Concentric Galleries',
            khmerTitle: 'ស្ថាបត្យកម្មប្រាសាទភ្នំ និង ថែវជុំវិញ',
            certainty: 'Verified Record',
            summary: 'Angkor Wat fuses the two culminating forms of classical Khmer architecture: the stepped vertical pyramid (temple-mountain) and concentric vaulted stone galleries rising toward a unified five-tower quincunx.',
            context: 'UNESCO inscribed the wider 400 km² Angkor property (not a single carving or wall alone) under Criteria (i)–(iv) for representing the entire arc of 9th–14th c. Khmer artistic and architectural innovation.',
            source: 'UNESCO World Heritage Centre — Angkor (Ref. 668, Criteria i & iv)',
            position3D: [0, 5.25, -0.55],
            cameraTarget: [0, 3.25, -0.55],
            cameraDist: 11.8,
            cameraTheta: 0.62,
            cameraPhi: 1.04,
            highlightKey: 'towers'
        },
        {
            num: '02',
            id: 'hm-sculpture',
            category: 'SCULPTURE',
            title: '1,737–1,796 Individually Varied Devatas',
            khmerTitle: 'ចម្លាក់ទេវតា និង អប្សរា',
            certainty: 'Verified Record',
            summary: 'Carved directly into sandstone pilasters, doorways, and enclosure walls, nearly 1,800 standing devatas and friezes of dancing apsaras display extraordinary diversity in hairstyles, diadems, textiles, jewelry, and gestures.',
            context: 'Sculptural decoration integrates seamlessly with structural masonry rather than acting as detached ornamentation.',
            source: 'Sappho Marchal (1927); Devata Database Project; German Apsara Conservation Project',
            position3D: [1.18, 2.32, 2.15],
            cameraTarget: [1.18, 2.02, 1.98],
            cameraDist: 3.1,
            cameraTheta: 0.28,
            cameraPhi: 1.32,
            highlightKey: 'libraries'
        },
        {
            num: '03',
            id: 'hm-bas-reliefs',
            category: 'BAS-RELIEFS',
            title: 'World’s Longest Continuous Bas-Relief Ensemble',
            khmerTitle: 'ចម្លាក់លៀនថែវប្រាសាទ (~៨០០ ម៉ែត្រ)',
            certainty: 'Verified Record',
            summary: 'Roughly 800 m of 2-meter-tall narrative sandstone reliefs line the Third Enclosure across eight vast panels—blending Mahabharata and Ramayana epics with historical Khmer court records of Suryavarman II.',
            context: 'Includes two northeastern panels completed in the mid-16th century under King Ang Chan, plus rougher unfinished zones illuminating workshop carving stages.',
            source: 'APSARA National Authority; World Monuments Fund; EFEO',
            position3D: [4.08, 1.48, 1.45],
            cameraTarget: [3.94, 1.08, 1.45],
            cameraDist: 4.5,
            cameraTheta: 1.25,
            cameraPhi: 1.30,
            highlightKey: 'galleries'
        },
        {
            num: '04',
            id: 'hm-religion',
            category: 'RELIGION & SYMBOLISM',
            title: 'From Vishnu Sanctuary to Living Buddhist Site',
            khmerTitle: 'សាសនា និង និមិត្តសញ្ញាចក្រវាល',
            certainty: 'Scholarly Consensus',
            summary: 'Conceived under Suryavarman II for Vaishnavite worship (facing west, associated with Vishnu), Angkor Wat gradually transitioned into a revered Theravada Buddhist monastery without erasing its architectural fabric.',
            context: 'Note on scholarly uncertainty: while many historians suggest a dual state-temple and posthumous funerary function, no surviving foundation stele confirms the monument’s exact original name.',
            source: 'Charles Higham; M. Glaize (EFEO); UNESCO RSOUV (2011)',
            position3D: [0, 2.55, -0.55],
            cameraTarget: [0, 2.4, -0.55],
            cameraDist: 9.0,
            cameraTheta: 0.08,
            cameraPhi: 1.12,
            highlightKey: 'towers'
        },
        {
            num: '05',
            id: 'hm-engineering',
            category: 'KHMER ENGINEERING',
            title: 'Laterite Cores, Quarried Sandstone & Corbel Vaults',
            khmerTitle: 'វិស្វកម្មថ្មបាយក្រៀម និង ថ្មភក់',
            certainty: 'Verified Record',
            summary: 'Structural cores and embankments used porous local laterite clad in finely dressed dry-joint sandstone blocks quarried ~50 km away at Phnom Kulen and floated via canals. Galleries span interiors with corbelled stone arches imitating curved timber roofs.',
            context: 'No lime mortar binds the sandstone courses; blocks were ground tightly flush and joined with concealed mortise joints and iron cramps where needed.',
            source: 'APSARA National Authority; Uchida et al. quarry studies; Fletcher et al. (2015)',
            position3D: [-3.95, 1.55, -0.65],
            cameraTarget: [-2.6, 1.25, -0.5],
            cameraDist: 8.8,
            cameraTheta: -1.18,
            cameraPhi: 1.14,
            highlightKey: 'galleries'
        },
        {
            num: '06',
            id: 'hm-landscape',
            category: 'LANDSCAPE',
            title: 'Part of a 400 km² Hydraulic Archaeological Landscape',
            khmerTitle: 'ប្រព័ន្ធធារាសាស្ត្រមហានគរ',
            certainty: 'Verified Record',
            summary: 'Angkor Wat stands within the ~400 km² UNESCO Angkor Archaeological Park—interconnected with Angkor Thom, Bayon, baray reservoirs, dykes, canals, and ancient roadways engineered between the Kulen hills and Tonlé Sap Lake.',
            context: 'Its ~190 m wide moat both stabilizes foundation groundwater year-round and connects spiritually and hydraulically to the wider urban plain revealed by LiDAR.',
            source: 'UNESCO Dossier #668 (40,100 ha property); Fletcher & Evans LiDAR Survey (2015)',
            position3D: [6.4, 0.35, -3.4],
            cameraTarget: [1.5, 0.6, -1.2],
            cameraDist: 19.2,
            cameraTheta: 0.85,
            cameraPhi: 0.94,
            highlightKey: 'moat'
        },
        {
            num: '07',
            id: 'hm-conservation',
            category: 'CONSERVATION',
            title: 'International & Cambodian Stewardship',
            khmerTitle: 'ការអភិរក្សបេតិកភណ្ឌ (អាជ្ញាធរជាតិអប្សរា)',
            certainty: 'Verified Record',
            summary: 'Inscribed on the World Heritage List in 1992 and placed on the Danger List during post-conflict recovery, Angkor was removed from the Danger List in 2004 following coordinated safeguarding under APSARA National Authority (est. 1995) and ICC-Angkor.',
            context: 'Ongoing stone stabilization, water management, and roof conservation involve Cambodian teams alongside partners such as EFEO, GACP, World Monuments Fund, Sophia University, and ASI.',
            source: 'UNESCO State of Conservation #668; APSARA National Authority; WMF',
            position3D: [1.55, 1.48, -4.08],
            cameraTarget: [1.55, 1.08, -4.02],
            cameraDist: 4.8,
            cameraTheta: Math.PI - 0.36,
            cameraPhi: 1.24,
            highlightKey: 'galleries'
        },
        {
            num: '08',
            id: 'hm-heritage',
            category: 'CAMBODIAN CULTURAL HERITAGE',
            title: 'Living Sacred Heritage & Historic Communities',
            khmerTitle: 'បេតិកភណ្ឌវប្បធម៌រស់របស់កម្ពុជា',
            certainty: 'Verified Record',
            summary: 'Never completely abandoned or forgotten by Cambodians, Angkor Wat remains an active center of Buddhist pilgrimage, rice-farming communities inside the park, classical arts inspiration, and national identity.',
            context: 'Over 112 historic settlements live within the wider Angkor park landscape, sustaining intangible religious ceremonies and traditional craftsmanship noted in the 2011 Retrospective Statement of OUV.',
            source: 'UNESCO Retrospective Statement of OUV (2011); APSARA National Authority',
            position3D: [0, 0.92, 6.2],
            cameraTarget: [0, 0.72, 4.9],
            cameraDist: 10.6,
            cameraTheta: 0.32,
            cameraPhi: 1.12,
            highlightKey: 'causeway'
        }
    ];

    /* ------------------------------------------------------------------------
     * 2. PROCEDURAL WEATHERED SANDSTONE & SCULPTURE PBR TEXTURE GENERATOR
     * ------------------------------------------------------------------------ */
    function seededRand(seed) {
        let s = seed % 2147483647;
        if (s <= 0) s += 2147483646;
        return function () {
            s = (s * 16807) % 2147483647;
            return (s - 1) / 2147483646;
        };
    }

    function makeCanvas(w, h) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return c;
    }

    function createAshlarSandstoneTextures() {
        const size = 512;
        const rand = seededRand(1113);
        const col = makeCanvas(size, size);
        const bump = makeCanvas(size, size);
        const rough = makeCanvas(size, size);
        const cCtx = col.getContext('2d');
        const bCtx = bump.getContext('2d');
        const rCtx = rough.getContext('2d');

        // Base warm sandstone beige-ochre (restrained, NOT shiny gold!)
        cCtx.fillStyle = '#BFA684';
        cCtx.fillRect(0, 0, size, size);
        bCtx.fillStyle = '#A0A0A0';
        bCtx.fillRect(0, 0, size, size);
        rCtx.fillStyle = '#DCDCDC';
        rCtx.fillRect(0, 0, size, size);

        // Dry-joint ashlar stone courses with slight block-to-block age & hue shifts
        const rows = 12;
        const rowH = size / rows;
        for (let r = 0; r < rows; r++) {
            const y = r * rowH;
            const cols = 4 + (r % 2);
            const offset = (r % 2) * (size / (cols * 2));
            let x = -offset;
            while (x < size) {
                const w = (size / cols) * (0.82 + rand() * 0.36);
                const warmShift = (rand() - 0.5) * 26;
                const red = Math.round(189 + warmShift + (rand() - 0.5) * 10);
                const grn = Math.round(163 + warmShift * 0.92 + (rand() - 0.5) * 9);
                const blu = Math.round(129 + warmShift * 0.8 + (rand() - 0.5) * 8);
                cCtx.fillStyle = `rgb(${red},${grn},${blu})`;
                cCtx.fillRect(x + 1.5, y + 1.5, w - 3, rowH - 3);

                // Subtle gray-green lichen / monsoon patina patches on ~28% of blocks
                if (rand() < 0.28) {
                    const lx = x + rand() * w;
                    const ly = y + rand() * rowH;
                    const rad = 14 + rand() * 28;
                    const lg = cCtx.createRadialGradient(lx, ly, 2, lx, ly, rad);
                    lg.addColorStop(0, 'rgba(98, 108, 88, 0.24)');
                    lg.addColorStop(1, 'rgba(98, 108, 88, 0)');
                    cCtx.fillStyle = lg;
                    cCtx.fillRect(x, y, w, rowH);
                }

                // Bump height variance per block + subtle chipped edge darkening
                const bh = Math.round(148 + (rand() - 0.5) * 42);
                bCtx.fillStyle = `rgb(${bh},${bh},${bh})`;
                bCtx.fillRect(x + 2, y + 2, w - 4, rowH - 4);
                bCtx.strokeStyle = 'rgba(55,55,55,0.85)';
                bCtx.lineWidth = 2;
                bCtx.strokeRect(x + 0.5, y + 0.5, w - 1, rowH - 1);

                // Subtle recessed dark mortar seam on albedo
                cCtx.strokeStyle = 'rgba(66, 54, 41, 0.52)';
                cCtx.lineWidth = 1.6;
                cCtx.strokeRect(x + 0.5, y + 0.5, w - 1, rowH - 1);

                // Roughness variation (high matte stone: 205..248)
                const rv = Math.round(215 + rand() * 32);
                rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
                rCtx.fillRect(x + 1, y + 1, w - 2, rowH - 2);

                x += w;
            }
        }

        // Subtle vertical rainwater staining streaks
        for (let i = 0; i < 42; i++) {
            const sx = rand() * size;
            const sw = 3 + rand() * 14;
            const sy = rand() * size * 0.4;
            const sh = 90 + rand() * 240;
            const sg = cCtx.createLinearGradient(0, sy, 0, sy + sh);
            sg.addColorStop(0, 'rgba(62, 56, 46, 0.16)');
            sg.addColorStop(0.5, 'rgba(78, 76, 62, 0.08)');
            sg.addColorStop(1, 'rgba(62, 56, 46, 0)');
            cCtx.fillStyle = sg;
            cCtx.fillRect(sx, sy, sw, sh);
        }

        // Fine quartz sandstone grain speckle
        for (let i = 0; i < 5500; i++) {
            const gx = rand() * size;
            const gy = rand() * size;
            const dark = rand() > 0.45;
            cCtx.fillStyle = dark ? 'rgba(68,54,38,0.12)' : 'rgba(232,216,188,0.12)';
            cCtx.fillRect(gx, gy, 1.5, 1.5);
            bCtx.fillStyle = dark ? 'rgba(85,85,85,0.25)' : 'rgba(215,215,215,0.22)';
            bCtx.fillRect(gx, gy, 1.5, 1.5);
        }

        const wrap = (cv, srgb) => {
            const t = new THREE.CanvasTexture(cv);
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(2, 2);
            if (srgb) t.encoding = THREE.sRGBEncoding;
            t.anisotropy = 4;
            return t;
        };
        return { map: wrap(col, true), bumpMap: wrap(bump, false), roughnessMap: wrap(rough, false) };
    }

    function createLateriteTextures() {
        const size = 256;
        const rand = seededRand(1150);
        const col = makeCanvas(size, size);
        const bump = makeCanvas(size, size);
        const cCtx = col.getContext('2d');
        const bCtx = bump.getContext('2d');
        cCtx.fillStyle = '#876F58';
        cCtx.fillRect(0, 0, size, size);
        bCtx.fillStyle = '#999';
        bCtx.fillRect(0, 0, size, size);

        // Large foundation blocks + porous laterite pitting + subtle damp moss tint
        for (let r = 0; r < 6; r++) {
            const y = r * (size / 6);
            for (let k = 0; k < 3; k++) {
                const x = k * (size / 3) + (r % 2 ? 18 : 0) - 18;
                const d = (rand() - 0.5) * 20;
                cCtx.fillStyle = `rgb(${Math.round(134 + d)},${Math.round(112 + d * 0.85)},${Math.round(89 + d * 0.75)})`;
                cCtx.fillRect(x + 1, y + 1, size / 3 - 2, size / 6 - 2);
                cCtx.strokeStyle = 'rgba(48,39,30,0.55)';
                cCtx.strokeRect(x, y, size / 3, size / 6);
            }
        }
        // Subtle mossy damp weathering
        for (let i = 0; i < 18; i++) {
            const mx = rand() * size, my = rand() * size, mr = 10 + rand() * 24;
            const mg = cCtx.createRadialGradient(mx, my, 1, mx, my, mr);
            mg.addColorStop(0, 'rgba(84, 98, 72, 0.28)');
            mg.addColorStop(1, 'rgba(84, 98, 72, 0)');
            cCtx.fillStyle = mg;
            cCtx.fillRect(0, 0, size, size);
        }
        // Porous pits
        for (let i = 0; i < 1600; i++) {
            const px = rand() * size, py = rand() * size, pr = 0.8 + rand() * 1.9;
            cCtx.fillStyle = 'rgba(52,40,30,0.22)';
            cCtx.fillRect(px, py, pr, pr);
            bCtx.fillStyle = 'rgba(35,35,35,0.45)';
            bCtx.fillRect(px, py, pr, pr);
        }
        const wrap = (cv, srgb) => {
            const t = new THREE.CanvasTexture(cv);
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(3, 2);
            if (srgb) t.encoding = THREE.sRGBEncoding;
            return t;
        };
        return { map: wrap(col, true), bumpMap: wrap(bump, false) };
    }

    function createRoofTileTextures() {
        const size = 256;
        const rand = seededRand(1201);
        const col = makeCanvas(size, size);
        const bump = makeCanvas(size, size);
        const cCtx = col.getContext('2d');
        const bCtx = bump.getContext('2d');

        cCtx.fillStyle = '#927B62';
        cCtx.fillRect(0, 0, size, size);
        bCtx.fillStyle = '#707070';
        bCtx.fillRect(0, 0, size, size);

        // Carved stone imitation-tile semi-cylindrical vertical ribs
        const ribs = 16;
        const rw = size / ribs;
        for (let i = 0; i < ribs; i++) {
            const x = i * rw;
            const shift = (rand() - 0.5) * 16;
            const g = cCtx.createLinearGradient(x, 0, x + rw, 0);
            g.addColorStop(0, `rgb(${Math.round(108 + shift)},${Math.round(92 + shift)},${Math.round(74 + shift)})`);
            g.addColorStop(0.5, `rgb(${Math.round(166 + shift)},${Math.round(145 + shift)},${Math.round(118 + shift)})`);
            g.addColorStop(1, `rgb(${Math.round(98 + shift)},${Math.round(84 + shift)},${Math.round(68 + shift)})`);
            cCtx.fillStyle = g;
            cCtx.fillRect(x, 0, rw, size);

            const bg = bCtx.createLinearGradient(x, 0, x + rw, 0);
            bg.addColorStop(0, '#303030');
            bg.addColorStop(0.5, '#efefef');
            bg.addColorStop(1, '#303030');
            bCtx.fillStyle = bg;
            bCtx.fillRect(x, 0, rw, size);
        }
        // Horizontal tile lap courses
        for (let y = 0; y < size; y += 32) {
            cCtx.fillStyle = 'rgba(54,48,38,0.42)';
            cCtx.fillRect(0, y, size, 2.5);
            bCtx.fillStyle = '#222';
            bCtx.fillRect(0, y, size, 2.5);
        }
        // Soft weathered gray-green roof lichen
        for (let i = 0; i < 16; i++) {
            const lx = rand() * size, ly = rand() * size, lr = 16 + rand() * 34;
            const lg = cCtx.createRadialGradient(lx, ly, 2, lx, ly, lr);
            lg.addColorStop(0, 'rgba(96, 108, 90, 0.30)');
            lg.addColorStop(1, 'rgba(96, 108, 90, 0)');
            cCtx.fillStyle = lg;
            cCtx.fillRect(0, 0, size, size);
        }
        const wrap = (cv, srgb) => {
            const t = new THREE.CanvasTexture(cv);
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(4, 1);
            if (srgb) t.encoding = THREE.sRGBEncoding;
            return t;
        };
        return { map: wrap(col, true), bumpMap: wrap(bump, false) };
    }

    function createCarvedLintelTexture() {
        const w = 512, h = 192;
        const col = makeCanvas(w, h);
        const bump = makeCanvas(w, h);
        const c = col.getContext('2d');
        const b = bump.getContext('2d');

        c.fillStyle = '#9C8364';
        c.fillRect(0, 0, w, h);
        b.fillStyle = '#555';
        b.fillRect(0, 0, w, h);

        // Beaded upper & lower cornice moldings
        [10, h - 18].forEach(yy => {
            c.fillStyle = '#C9B18E';
            c.fillRect(0, yy, w, 8);
            b.fillStyle = '#dedede';
            b.fillRect(0, yy, w, 8);
            for (let bx = 8; bx < w; bx += 16) {
                c.fillStyle = '#E0CBA9';
                c.beginPath(); c.arc(bx, yy + 4, 3, 0, Math.PI * 2); c.fill();
                b.fillStyle = '#ffffff';
                b.beginPath(); b.arc(bx, yy + 4, 3, 0, Math.PI * 2); b.fill();
            }
        });

        // Symmetrical kbach garland arch & scrolling foliage in carved sandstone
        const drawScroll = (ctx, stroke, lw) => {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = lw;
            ctx.beginPath();
            ctx.moveTo(28, h * 0.56);
            ctx.bezierCurveTo(w * 0.22, h * 0.18, w * 0.36, h * 0.80, w * 0.5, h * 0.42);
            ctx.bezierCurveTo(w * 0.64, h * 0.80, w * 0.78, h * 0.18, w - 28, h * 0.56);
            ctx.stroke();
            for (let side of [-1, 1]) {
                for (let i = 1; i <= 5; i++) {
                    const cx = w * 0.5 + side * i * 42;
                    const cy = h * 0.5 + ((i % 2) ? -14 : 16);
                    ctx.beginPath();
                    ctx.arc(cx, cy, 11, 0, Math.PI * 1.65);
                    ctx.stroke();
                }
            }
            // Central lotus medallion (non-invented abstract rosette)
            ctx.beginPath();
            ctx.arc(w * 0.5, h * 0.48, 22, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(w * 0.5, h * 0.48, 10, 0, Math.PI * 2);
            ctx.stroke();
        };

        drawScroll(c, '#5B4935', 10);
        drawScroll(c, '#CEB592', 5);
        drawScroll(b, '#222', 11);
        drawScroll(b, '#f2f2f2', 5);

        const mt = new THREE.CanvasTexture(col); mt.encoding = THREE.sRGBEncoding;
        const bt = new THREE.CanvasTexture(bump);
        return { map: mt, bumpMap: bt };
    }

    function createWaterBumpTexture() {
        const size = 256;
        const rand = seededRand(802);
        const cv = makeCanvas(size, size);
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, size, size);
        for (let y = 0; y < size; y += 6) {
            ctx.strokeStyle = `rgba(215,215,215,${0.12 + rand() * 0.16})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            for (let x = 0; x <= size; x += 16) {
                const wy = y + Math.sin((x / size) * Math.PI * 4 + y * 0.25) * 2.5;
                if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
            }
            ctx.stroke();
        }
        const t = new THREE.CanvasTexture(cv);
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(8, 8);
        return t;
    }

    /* 4 DISTINCT high-resolution carved sandstone Devata relief textures + deep bump maps
     * Each has distinct headdress, facial geometry, posture, jewelry & weathering state. */
    function createDevataReliefTextures(variant) {
        const w = 384, h = 576;
        const rand = seededRand(4100 + variant * 137);
        const col = makeCanvas(w, h);
        const bump = makeCanvas(w, h);
        const c = col.getContext('2d');
        const b = bump.getContext('2d');

        const isWeathered = variant === 3;
        const cx = w * 0.5;

        // Recessed stone background niche
        c.fillStyle = isWeathered ? '#887A65' : '#7E6B53';
        c.fillRect(0, 0, w, h);
        b.fillStyle = '#282828';
        b.fillRect(0, 0, w, h);

        // Subtle stone ashlar horizontal seams across carved wall
        for (let sy = 96; sy < h; sy += 96) {
            c.fillStyle = 'rgba(42,34,26,0.34)';
            c.fillRect(0, sy, w, 2);
            b.fillStyle = '#181818';
            b.fillRect(0, sy, w, 2);
        }

        // Decorative Khmer niche frame (pilasters + pointed ogival arch)
        const drawNicheFrame = (ctx, outerColor, innerColor, beadColor) => {
            ctx.strokeStyle = outerColor;
            ctx.lineWidth = 24;
            ctx.strokeRect(18, 22, w - 36, h - 44);
            ctx.strokeStyle = innerColor;
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.moveTo(46, h - 38);
            ctx.lineTo(46, 175);
            ctx.quadraticCurveTo(48, 72, cx, 42);
            ctx.quadraticCurveTo(w - 48, 72, w - 46, 175);
            ctx.lineTo(w - 46, h - 38);
            ctx.stroke();

            // Subtle rosette tapestry pattern inside recess (unfinished on variant 3)
            const rosetteStep = isWeathered ? 54 : 38;
            ctx.fillStyle = beadColor;
            for (let ry = 108; ry < h - 55; ry += rosetteStep) {
                for (let rx = 64; rx < w - 58; rx += rosetteStep) {
                    if (Math.abs(rx - cx) < 62 && ry > 120) continue;
                    if (isWeathered && ry > 320 && rand() < 0.6) continue;
                    ctx.beginPath(); ctx.arc(rx, ry, 4.2, 0, Math.PI * 2); ctx.fill();
                }
            }
        };
        drawNicheFrame(c, '#BBA27E', '#CCB592', 'rgba(182,158,125,0.45)');
        drawNicheFrame(b, '#c8c8c8', '#e6e6e6', 'rgba(130,130,130,0.45)');

        // Helper drawing sandstone relief shapes to BOTH color & bump canvases
        const reliefFill = (fn, shadeLight, shadeDark, bumpVal) => {
            const g = c.createLinearGradient(cx - 65, 100, cx + 70, 500);
            g.addColorStop(0, shadeLight);
            g.addColorStop(0.55, shadeDark);
            g.addColorStop(1, '#8D7457');
            c.save();
            c.fillStyle = g;
            c.shadowColor = 'rgba(34,26,18,0.68)';
            c.shadowBlur = isWeathered ? 7 : 11;
            c.shadowOffsetX = 4;
            c.shadowOffsetY = 5;
            fn(c);
            c.fill();
            c.restore();

            b.save();
            b.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
            b.shadowColor = 'rgba(0,0,0,0.7)';
            b.shadowBlur = 8;
            fn(b);
            b.fill();
            b.restore();
        };

        const stoneHi = isWeathered ? '#BFA98B' : '#D5BF9B';
        const stoneMid = isWeathered ? '#A89275' : '#BD9F79';
        const stoneOrn = isWeathered ? '#CAB596' : '#E0CCA8';

        // 1. DISTINCT HEADDRESS / MUKUTA PER VARIANT
        if (variant === 0) {
            // Variant A: Three-pointed flared floral crown
            reliefFill((ctx) => {
                ctx.beginPath();
                ctx.moveTo(cx - 42, 168);
                ctx.lineTo(cx - 58, 108); ctx.lineTo(cx - 24, 134);
                ctx.lineTo(cx, 74);
                ctx.lineTo(cx + 24, 134); ctx.lineTo(cx + 58, 108);
                ctx.lineTo(cx + 42, 168);
                ctx.closePath();
            }, stoneOrn, stoneMid, 222);
        } else if (variant === 1) {
            // Variant B: High central chignon + twin lateral braided hair loops
            reliefFill((ctx) => {
                ctx.beginPath();
                ctx.ellipse(cx, 118, 22, 34, 0, 0, Math.PI * 2);
                ctx.ellipse(cx - 48, 154, 18, 28, -0.35, 0, Math.PI * 2);
                ctx.ellipse(cx + 48, 154, 18, 28, 0.35, 0, Math.PI * 2);
            }, stoneOrn, stoneMid, 218);
        } else if (variant === 2) {
            // Variant C: Five-lobed tiered diadem crown
            reliefFill((ctx) => {
                ctx.beginPath();
                ctx.moveTo(cx - 50, 170);
                [-52, -26, 0, 26, 52].forEach((dx, i) => {
                    const topY = i === 2 ? 78 : (i === 1 || i === 3 ? 98 : 122);
                    ctx.lineTo(cx + dx, topY);
                    ctx.lineTo(cx + dx + (dx < 52 ? 13 : 0), 144);
                });
                ctx.lineTo(cx + 50, 170);
                ctx.closePath();
            }, stoneOrn, stoneMid, 228);
        } else {
            // Variant D: Softer weathered conical crest
            reliefFill((ctx) => {
                ctx.beginPath();
                ctx.moveTo(cx - 38, 168);
                ctx.quadraticCurveTo(cx - 24, 112, cx, 88);
                ctx.quadraticCurveTo(cx + 24, 112, cx + 38, 168);
                ctx.closePath();
            }, stoneHi, stoneMid, 178);
        }

        // Diadem forehead band with beaded texture
        reliefFill((ctx) => {
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(cx - 38, 156, 76, 13, 5) : ctx.rect(cx - 38, 156, 76, 13);
        }, stoneOrn, stoneMid, 235);

        // 2. ELONGATED EARLOBES & HEAVY TEARDROP EARRINGS
        [-1, 1].forEach(side => {
            reliefFill((ctx) => {
                ctx.beginPath();
                ctx.ellipse(cx + side * 38, 206, 7, 22, side * 0.08, 0, Math.PI * 2);
            }, stoneOrn, stoneMid, 208);
        });

        // 3. DISTINCT CARVED SANDSTONE FACE (varied oval width & jawline!)
        const faceW = [31, 28, 33, 30][variant];
        const faceH = [38, 40, 36, 39][variant];
        const faceY = 198;
        reliefFill((ctx) => {
            ctx.beginPath();
            ctx.ellipse(cx, faceY, faceW, faceH, 0, 0, Math.PI * 2);
        }, stoneHi, stoneMid, 232);

        // Carved Khmer facial contours (brow ridge, almond eyes, nose bridge, serene mouth, chin)
        const drawFaceDetail = (ctx, dark, light, alpha) => {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.lineCap = 'round';
            // Arched brow ridge (distinct gentle arch per variant)
            const browDip = variant === 1 ? 2 : (variant === 2 ? -2 : 0);
            ctx.strokeStyle = dark;
            ctx.lineWidth = isWeathered ? 2.8 : 3.4;
            ctx.beginPath();
            ctx.moveTo(cx - 21, faceY - 9);
            ctx.quadraticCurveTo(cx - 10, faceY - 16 + browDip, cx - 2, faceY - 8);
            ctx.quadraticCurveTo(cx + 10, faceY - 16 + browDip, cx + 21, faceY - 9);
            ctx.stroke();

            // Almond-shaped carved eyelids (serene downward gaze)
            [-1, 1].forEach(s => {
                ctx.fillStyle = light;
                ctx.beginPath();
                ctx.ellipse(cx + s * 11, faceY - 2, 7.2, 3.6, s * -0.06, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = dark;
                ctx.lineWidth = 1.9;
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(cx + s * 4.5, faceY - 1.5);
                ctx.lineTo(cx + s * 17.5, faceY - 2.2);
                ctx.stroke();
            });

            // Carved nose bridge & broad nostrils
            ctx.fillStyle = light;
            ctx.beginPath();
            ctx.moveTo(cx - 3.2, faceY - 8);
            ctx.lineTo(cx + 3.2, faceY - 8);
            ctx.lineTo(cx + 6.2, faceY + 10);
            ctx.lineTo(cx - 6.2, faceY + 10);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = dark;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(cx - 6.5, faceY + 10.5);
            ctx.quadraticCurveTo(cx, faceY + 13.5, cx + 6.5, faceY + 10.5);
            ctx.stroke();

            // Double-outlined Khmer serene stone lips
            const smile = variant === 2 ? -2.2 : (variant === 0 ? -1.4 : -0.6);
            ctx.fillStyle = light;
            ctx.beginPath();
            ctx.ellipse(cx, faceY + 21, 9.5, 4.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = dark;
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.moveTo(cx - 10, faceY + 21 + smile);
            ctx.quadraticCurveTo(cx, faceY + 22.5, cx + 10, faceY + 21 + smile);
            ctx.stroke();

            // Subtle chin contour shadow
            ctx.beginPath();
            ctx.arc(cx, faceY + 30, 8, 0.25, Math.PI - 0.25);
            ctx.stroke();
            ctx.restore();
        };
        drawFaceDetail(c, 'rgba(62,48,34,0.78)', '#E3CFAF', isWeathered ? 0.58 : 0.96);
        drawFaceDetail(b, '#404040', '#ffffff', isWeathered ? 0.55 : 0.98);

        // 4. NECK, BROAD ORNATE COLLAR NECKLACE & TORSO
        reliefFill((ctx) => { ctx.beginPath(); ctx.rect(cx - 13, 232, 26, 22); }, stoneMid, '#997E5D', 198);
        // Shoulders & sculpted upper torso
        const hipShift = variant === 1 ? 8 : (variant === 2 ? -6 : 0);
        reliefFill((ctx) => {
            ctx.beginPath();
            ctx.moveTo(cx - 56, 256);
            ctx.quadraticCurveTo(cx, 244, cx + 56, 256);
            ctx.lineTo(cx + 32 + hipShift * 0.4, 344);
            ctx.lineTo(cx - 32 + hipShift * 0.4, 344);
            ctx.closePath();
        }, stoneHi, stoneMid, 216);

        // Broad scalloped Khmer pectoral collar
        reliefFill((ctx) => {
            ctx.beginPath();
            ctx.moveTo(cx - 48, 254);
            ctx.quadraticCurveTo(cx, 294, cx + 48, 254);
            ctx.lineTo(cx + 36, 246);
            ctx.quadraticCurveTo(cx, 272, cx - 36, 246);
            ctx.closePath();
        }, stoneOrn, stoneMid, 238);

        // 5. VARIED ARMS, BANGLES & LOTUS GESTURES
        const armPoses = [
            { lx: cx - 54, ly: 320, lhx: cx - 28, lhy: 302, rx: cx + 58, ry: 326, rhx: cx + 52, rhy: 378 },
            { lx: cx - 60, ly: 326, lhx: cx - 52, lhy: 376, rx: cx + 54, ry: 318, rhx: cx + 28, rhy: 298 },
            { lx: cx - 56, ly: 316, lhx: cx - 34, lhy: 290, rx: cx + 56, ry: 316, rhx: cx + 34, rhy: 290 },
            { lx: cx - 52, ly: 328, lhx: cx - 44, lhy: 368, rx: cx + 52, ry: 328, rhx: cx + 44, rhy: 368 }
        ][variant];
        [
            [cx - 48, 264, armPoses.lx, armPoses.ly, armPoses.lhx, armPoses.lhy],
            [cx + 48, 264, armPoses.rx, armPoses.ry, armPoses.rhx, armPoses.rhy]
        ].forEach(([sx, sy, ex, ey, hx, hy]) => {
            [c, b].forEach((ctx, isB) => {
                ctx.save();
                ctx.strokeStyle = isB ? '#d8d8d8' : stoneHi;
                ctx.lineWidth = 17;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.beginPath();
                ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy);
                ctx.stroke();
                ctx.restore();
            });
            // Lotus bud in raised hand
            if (hy < 312) {
                reliefFill((ctx) => {
                    ctx.beginPath();
                    ctx.ellipse(hx, hy - 14, 7, 13, 0, 0, Math.PI * 2);
                }, stoneOrn, stoneMid, 240);
            }
        });

        // 6. PLEATED SAMPOT GARMENT, JEWELED BELT & CENTRAL FISHTAIL SASH
        reliefFill((ctx) => {
            ctx.beginPath();
            ctx.moveTo(cx - 34 + hipShift * 0.4, 340);
            ctx.lineTo(cx + 34 + hipShift * 0.4, 340);
            ctx.lineTo(cx + 52 + hipShift * 0.2, 504);
            ctx.lineTo(cx - 52 + hipShift * 0.2, 504);
            ctx.closePath();
        }, stoneHi, stoneMid, 214);

        // Beaded waist belt
        reliefFill((ctx) => {
            ctx.beginPath();
            ctx.rect(cx - 37 + hipShift * 0.4, 336, 74, 14);
        }, stoneOrn, stoneMid, 238);

        // Central triangular sash + vertical drapery pleats
        for (let px = -40; px <= 40; px += 10) {
            c.strokeStyle = 'rgba(68,54,39,0.45)';
            c.lineWidth = 1.6;
            c.beginPath();
            c.moveTo(cx + px * 0.72 + hipShift * 0.4, 352);
            c.lineTo(cx + px + hipShift * 0.2, 502);
            c.stroke();
            b.strokeStyle = '#606060';
            b.lineWidth = 1.6;
            b.beginPath();
            b.moveTo(cx + px * 0.72 + hipShift * 0.4, 352);
            b.lineTo(cx + px + hipShift * 0.2, 502);
            b.stroke();
        }
        // Ankles & outward-turned Khmer profile feet on lotus plinth
        reliefFill((ctx) => { ctx.beginPath(); ctx.rect(cx - 64, 512, 128, 22); }, stoneOrn, stoneMid, 222);

        // 7. NATURAL SANDSTONE GRAIN + WEATHERING PATINA
        for (let i = 0; i < (isWeathered ? 4200 : 2600); i++) {
            const gx = rand() * w, gy = rand() * h;
            c.fillStyle = rand() > 0.5 ? 'rgba(56,46,34,0.16)' : 'rgba(235,218,190,0.11)';
            c.fillRect(gx, gy, 1.5, 1.5);
        }
        if (isWeathered) {
            for (let i = 0; i < 14; i++) {
                const lx = rand() * w, ly = rand() * h, lr = 18 + rand() * 44;
                const lg = c.createRadialGradient(lx, ly, 2, lx, ly, lr);
                lg.addColorStop(0, 'rgba(92,106,82,0.34)');
                lg.addColorStop(1, 'rgba(92,106,82,0)');
                c.fillStyle = lg;
                c.fillRect(0, 0, w, h);
            }
        }

        const map = new THREE.CanvasTexture(col);
        map.encoding = THREE.sRGBEncoding;
        map.anisotropy = 4;
        const bumpMap = new THREE.CanvasTexture(bump);
        bumpMap.anisotropy = 4;
        return { map, bumpMap };
    }

    /* 5 Bespoke Narrative Bas-Relief Wall Panel Textures (1024 x 320) + Deep Bump Maps */
    function createBasReliefTextures(panelKey) {
        const w = 1024, h = 320;
        const seedMap = { milk: 701, surya: 702, kuru: 703, yama: 704, lanka: 705 };
        const rand = seededRand(seedMap[panelKey] || 700);
        const col = makeCanvas(w, h);
        const bump = makeCanvas(w, h);
        const c = col.getContext('2d');
        const b = bump.getContext('2d');

        // Darkened carved sandstone background recess
        c.fillStyle = '#75634D';
        c.fillRect(0, 0, w, h);
        b.fillStyle = '#303030';
        b.fillRect(0, 0, w, h);

        // Horizontal ashlar stone joints across gallery wall
        for (let y = 64; y < h; y += 64) {
            c.fillStyle = 'rgba(38,31,24,0.34)';
            c.fillRect(0, y, w, 2);
            b.fillStyle = '#141414';
            b.fillRect(0, y, w, 2);
        }

        // Upper & lower carved foliate borders
        [0, h - 28].forEach(by => {
            c.fillStyle = '#B89E7A';
            c.fillRect(0, by, w, 28);
            b.fillStyle = '#c2c2c2';
            b.fillRect(0, by, w, 28);
            for (let x = 12; x < w; x += 24) {
                c.fillStyle = '#D2BA96';
                c.beginPath(); c.arc(x, by + 14, 6, 0, Math.PI * 2); c.fill();
                b.fillStyle = '#f0f0f0';
                b.beginPath(); b.arc(x, by + 14, 6, 0, Math.PI * 2); b.fill();
            }
        });

        const drawBoth = (fn) => {
            fn(c, '#CBB38F', '#DFC9A6', '#564532');
            fn(b, '#cecece', '#ffffff', '#222222');
        };

        if (panelKey === 'milk') {
            // CHURNING OF THE OCEAN OF MILK — 3-register axial symmetry
            drawBoth((ctx, mid, hi, dark) => {
                // Lower register: churning ocean waves & aquatic shapes
                ctx.strokeStyle = mid; ctx.lineWidth = 5;
                for (let x = 20; x < w - 20; x += 48) {
                    ctx.beginPath();
                    ctx.arc(x, h - 56, 20, Math.PI * 0.1, Math.PI * 0.9);
                    ctx.stroke();
                    ctx.fillStyle = hi;
                    ctx.beginPath();
                    ctx.ellipse(x + 14, h - 46, 12, 5, 0.15, 0, Math.PI * 2);
                    ctx.fill();
                }
                // Central pivot: Kurma tortoise + Mount Mandara pillar + multi-armed Vishnu
                ctx.fillStyle = hi;
                ctx.beginPath(); ctx.ellipse(w * 0.5, h - 72, 42, 16, 0, Math.PI, Math.PI * 2); ctx.fill();
                ctx.fillStyle = mid;
                ctx.fillRect(w * 0.5 - 18, 56, 36, 185);
                // Vishnu four-armed figure
                ctx.fillStyle = hi;
                ctx.beginPath(); ctx.arc(w * 0.5, 118, 15, 0, Math.PI * 2); ctx.fill();
                ctx.fillRect(w * 0.5 - 14, 134, 28, 54);
                ctx.strokeStyle = hi; ctx.lineWidth = 7;
                ctx.beginPath();
                ctx.moveTo(w * 0.5 - 48, 120); ctx.lineTo(w * 0.5, 148); ctx.lineTo(w * 0.5 + 48, 120);
                ctx.moveTo(w * 0.5 - 52, 164); ctx.lineTo(w * 0.5 + 52, 164);
                ctx.stroke();

                // Horizontal undulating serpent Vasuki rope
                ctx.strokeStyle = dark; ctx.lineWidth = 18;
                ctx.beginPath();
                ctx.moveTo(36, 178); ctx.lineTo(w - 36, 178); ctx.stroke();
                ctx.strokeStyle = hi; ctx.lineWidth = 10;
                ctx.beginPath();
                ctx.moveTo(36, 178);
                for (let x = 36; x <= w - 36; x += 28) {
                    ctx.lineTo(x, 178 + Math.sin(x * 0.08) * 6);
                }
                ctx.stroke();

                // Asuras (left, crested helmets) & Devas (right, conical mukutas) in rhythmic lean
                for (let i = 0; i < 16; i++) {
                    const lx = 58 + i * 25;
                    const isBoss = (i === 2 || i === 8 || i === 13);
                    const sc = isBoss ? 1.32 : 1.0;
                    ctx.fillStyle = hi;
                    // Leaning left torso + crested helmet
                    ctx.beginPath(); ctx.ellipse(lx - 4, 144 - (sc - 1) * 18, 7 * sc, 9 * sc, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillRect(lx - 9 * sc, 130 - (sc - 1) * 24, 16 * sc, 7 * sc);
                    ctx.fillStyle = mid;
                    ctx.fillRect(lx - 6 * sc, 154 - (sc - 1) * 14, 13 * sc, 64 * sc);

                    const rx = w - 58 - i * 25;
                    ctx.fillStyle = hi;
                    // Leaning right torso + conical mukuta
                    ctx.beginPath();
                    ctx.moveTo(rx - 6 * sc, 136 - (sc - 1) * 18);
                    ctx.lineTo(rx, 114 - (sc - 1) * 28);
                    ctx.lineTo(rx + 6 * sc, 136 - (sc - 1) * 18);
                    ctx.fill();
                    ctx.beginPath(); ctx.ellipse(rx + 3, 144 - (sc - 1) * 18, 7 * sc, 9 * sc, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = mid;
                    ctx.fillRect(rx - 6 * sc, 154 - (sc - 1) * 14, 13 * sc, 64 * sc);
                }

                // Upper register: floating dancing apsara frieze
                for (let x = 44; x < w - 40; x += 38) {
                    if (Math.abs(x - w * 0.5) < 42) continue;
                    ctx.fillStyle = hi;
                    ctx.beginPath(); ctx.arc(x, 58, 5, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = mid; ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.moveTo(x - 10, 64); ctx.quadraticCurveTo(x, 76, x + 12, 62);
                    ctx.moveTo(x, 66); ctx.lineTo(x - 6, 86);
                    ctx.stroke();
                }
            });
        } else if (panelKey === 'surya') {
            // PROCESSION OF SURYAVARMAN II — marching ranks, parasols & war elephants
            drawBoth((ctx, mid, hi, dark) => {
                // Horizontal register divider
                ctx.fillStyle = dark; ctx.fillRect(0, 158, w, 6);
                ctx.fillStyle = mid; ctx.fillRect(0, 160, w, 3);
                // Tiered royal parasols & mounted sovereign center-left
                [210, 470, 740].forEach((px, idx) => {
                    const big = idx === 1;
                    // Stylized elephant silhouette
                    ctx.fillStyle = hi;
                    ctx.beginPath(); ctx.ellipse(px, 218, big ? 44 : 30, big ? 28 : 20, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillRect(px - (big ? 32 : 20), 232, 10, 42);
                    ctx.fillRect(px + (big ? 18 : 10), 232, 10, 42);
                    // Parasols fanning behind
                    for (let u = -2; u <= 2; u++) {
                        ctx.strokeStyle = mid; ctx.lineWidth = 2.5;
                        ctx.beginPath(); ctx.moveTo(px + u * 16, 178); ctx.lineTo(px + u * 22, 72 + Math.abs(u) * 14); ctx.stroke();
                        ctx.fillStyle = hi;
                        ctx.beginPath(); ctx.ellipse(px + u * 22, 68 + Math.abs(u) * 14, 18, 6, 0, Math.PI, Math.PI * 2); ctx.fill();
                    }
                    // Seated royal/commander figure
                    ctx.fillStyle = hi;
                    ctx.beginPath(); ctx.arc(px, 128, big ? 13 : 9, 0, Math.PI * 2); ctx.fill();
                    ctx.fillRect(px - (big ? 10 : 7), 141, big ? 20 : 14, 34);
                });
                // Rhythmic marching ranks with diagonal spears
                for (let x = 28; x < w - 24; x += 22) {
                    if (Math.abs(x - 470) < 52) continue;
                    ctx.fillStyle = mid;
                    ctx.beginPath(); ctx.arc(x, 198, 5.5, 0, Math.PI * 2); ctx.fill();
                    ctx.fillRect(x - 4, 205, 8, 48);
                    ctx.strokeStyle = hi; ctx.lineWidth = 2.2;
                    ctx.beginPath(); ctx.moveTo(x + 2, 234); ctx.lineTo(x + 24, 168); ctx.stroke();
                }
            });
        } else if (panelKey === 'yama') {
            // JUDGMENT OF YAMA — 3 clear horizontal bands (37 heavens / middle / 32 hells)
            drawBoth((ctx, mid, hi, dark) => {
                [112, 200].forEach(ry => {
                    ctx.fillStyle = dark; ctx.fillRect(0, ry, w, 10);
                    ctx.fillStyle = hi; ctx.fillRect(0, ry + 3, w, 4);
                });
                // Upper band: serene palatial pavilions with pillars & seated figures
                for (let x = 40; x < w - 40; x += 96) {
                    ctx.strokeStyle = hi; ctx.lineWidth = 4;
                    ctx.strokeRect(x, 42, 76, 66);
                    ctx.beginPath(); ctx.moveTo(x - 6, 46); ctx.lineTo(x + 38, 28); ctx.lineTo(x + 82, 46); ctx.stroke();
                    ctx.fillStyle = mid;
                    ctx.beginPath(); ctx.arc(x + 38, 72, 8, 0, Math.PI * 2); ctx.fill();
                    ctx.fillRect(x + 26, 82, 24, 22);
                }
                // Middle band: procession toward Yama
                for (let x = 24; x < w - 24; x += 30) {
                    ctx.fillStyle = hi;
                    ctx.beginPath(); ctx.arc(x, 140, 6, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = mid;
                    ctx.fillRect(x - 6, 148, 12, 46);
                }
                // Lower band: dense dynamic carved relief compartments
                for (let x = 22; x < w - 22; x += 24) {
                    const tilt = ((x / 24) % 2 ? 6 : -6);
                    ctx.strokeStyle = mid; ctx.lineWidth = 6;
                    ctx.beginPath(); ctx.moveTo(x, 274); ctx.lineTo(x + tilt, 224); ctx.stroke();
                    ctx.fillStyle = hi;
                    ctx.beginPath(); ctx.arc(x + tilt, 218, 5, 0, Math.PI * 2); ctx.fill();
                }
            });
        } else {
            // BATTLE OF KURUKSHETRA / BATTLE OF LANKA — converging chariots, bows & melee
            drawBoth((ctx, mid, hi, dark) => {
                // Spoked chariot wheels
                [180, 390, 620, 840].forEach(wx => {
                    ctx.strokeStyle = hi; ctx.lineWidth = 5;
                    ctx.beginPath(); ctx.arc(wx, 228, 34, 0, Math.PI * 2); ctx.stroke();
                    for (let a = 0; a < 8; a++) {
                        const ang = (a / 8) * Math.PI * 2;
                        ctx.beginPath(); ctx.moveTo(wx, 228); ctx.lineTo(wx + Math.cos(ang) * 32, 228 + Math.sin(ang) * 32); ctx.stroke();
                    }
                    // Archer drawing great bow above chariot
                    ctx.fillStyle = hi;
                    ctx.beginPath(); ctx.arc(wx, 120, 11, 0, Math.PI * 2); ctx.fill();
                    ctx.fillRect(wx - 9, 132, 18, 52);
                    ctx.strokeStyle = hi; ctx.lineWidth = 4;
                    const dir = wx < w * 0.5 ? 1 : -1;
                    ctx.beginPath(); ctx.arc(wx + dir * 18, 134, 42, dir > 0 ? -1.1 : Math.PI - 1.1, dir > 0 ? 1.1 : Math.PI + 1.1); ctx.stroke();
                });
                // Converging diagonal warriors/figures across central clash
                for (let i = 0; i < 40; i++) {
                    const x = 28 + i * 24.5;
                    const lean = x < w * 0.5 ? 12 : -12;
                    const ry = 100 + (i % 3) * 52;
                    ctx.strokeStyle = (i % 2) ? mid : hi;
                    ctx.lineWidth = 6.5;
                    ctx.beginPath(); ctx.moveTo(x, ry + 54); ctx.lineTo(x + lean, ry); ctx.stroke();
                    ctx.fillStyle = hi;
                    ctx.beginPath(); ctx.arc(x + lean, ry - 7, 5.5, 0, Math.PI * 2); ctx.fill();
                    // Spears / arrows
                    ctx.strokeStyle = dark; ctx.lineWidth = 1.8;
                    ctx.beginPath(); ctx.moveTo(x - lean, ry + 26); ctx.lineTo(x + lean * 2.6, ry - 22); ctx.stroke();
                }
            });
        }

        // Authentic sandstone wear & subtle rain patina over carved relief
        for (let i = 0; i < 4800; i++) {
            const gx = rand() * w, gy = rand() * h;
            c.fillStyle = rand() > 0.5 ? 'rgba(54,44,32,0.14)' : 'rgba(232,216,188,0.10)';
            c.fillRect(gx, gy, 1.8, 1.8);
        }
        const map = new THREE.CanvasTexture(col);
        map.encoding = THREE.sRGBEncoding;
        map.anisotropy = 4;
        const bumpMap = new THREE.CanvasTexture(bump);
        bumpMap.anisotropy = 4;
        return { map, bumpMap };
    }

    /* ------------------------------------------------------------------------
     * 3. REUSABLE REDENTED KHMER PRASAT SHAPE & CORBEL ROOF PROFILE
     * ------------------------------------------------------------------------ */
    /** Creates a normalized 20-vertex redented cruciform Khmer prasat footprint
     *  (matches authentic multi-recessed corners that catch vertical shadow lines). */
    function createRedentedTierGeometry() {
        const s = new THREE.Shape();
        const pts = [
            [-0.22,  0.50], [ 0.22,  0.50],
            [ 0.22,  0.41], [ 0.34,  0.41],
            [ 0.34,  0.34], [ 0.41,  0.34],
            [ 0.41,  0.22], [ 0.50,  0.22],
            [ 0.50, -0.22], [ 0.41, -0.22],
            [ 0.41, -0.34], [ 0.34, -0.34],
            [ 0.34, -0.41], [ 0.22, -0.41],
            [ 0.22, -0.50], [-0.22, -0.50],
            [-0.22, -0.41], [-0.34, -0.41],
            [-0.34, -0.34], [-0.41, -0.34],
            [-0.41, -0.22], [-0.50, -0.22],
            [-0.50,  0.22], [-0.41,  0.22],
            [-0.41,  0.34], [-0.34,  0.34],
            [-0.34,  0.41], [-0.22,  0.41]
        ];
        s.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
        s.closePath();

        const geo = new THREE.ExtrudeGeometry(s, {
            depth: 1,
            bevelEnabled: true,
            bevelThickness: 0.04,
            bevelSize: 0.014,
            bevelSegments: 1
        });
        geo.rotateX(-Math.PI * 0.5); // extrudes vertically along +Y [0..1]
        geo.translate(0, -0.5, 0);
        geo.computeVertexNormals();
        return geo;
    }

    /** Creates curved corbel-vaulted Khmer gallery roof profile (unit length 1 along Z) */
    function createCorbelRoofGeometry() {
        const s = new THREE.Shape();
        s.moveTo(-0.52, 0);
        s.lineTo(-0.52, 0.08);
        s.quadraticCurveTo(-0.42, 0.56, -0.10, 0.90);
        s.lineTo(-0.05, 1.00);
        s.lineTo( 0.05, 1.00);
        s.lineTo( 0.10, 0.90);
        s.quadraticCurveTo( 0.42, 0.56,  0.52, 0.08);
        s.lineTo( 0.52, 0);
        s.closePath();

        const geo = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 8 });
        geo.translate(0, 0, -0.5);
        geo.computeVertexNormals();
        return geo;
    }

    /** Ogival triangular Khmer pediment (fronton) with flame-like curved shoulder */
    function createPedimentGeometry() {
        const s = new THREE.Shape();
        s.moveTo(-0.54, 0);
        s.quadraticCurveTo(-0.44, 0.14, -0.34, 0.30);
        s.quadraticCurveTo(-0.18, 0.68, 0, 1.02);
        s.quadraticCurveTo( 0.18, 0.68, 0.34, 0.30);
        s.quadraticCurveTo( 0.44, 0.14, 0.54, 0);
        s.closePath();

        const geo = new THREE.ExtrudeGeometry(s, {
            depth: 1,
            bevelEnabled: true,
            bevelThickness: 0.06,
            bevelSize: 0.025,
            bevelSegments: 1,
            curveSegments: 8
        });
        geo.translate(0, 0, -0.5);
        geo.computeVertexNormals();
        return geo;
    }

    /** Seven-headed Naga terminal hood fan (stylized Khmer architectural balustrade end) */
    function createNagaHoodGeometry() {
        const s = new THREE.Shape();
        s.moveTo(-0.22, 0);
        s.lineTo(-0.26, 0.25);
        s.quadraticCurveTo(-0.56, 0.48, -0.44, 0.78);
        s.quadraticCurveTo(-0.22, 1.02, 0, 1.06);
        s.quadraticCurveTo( 0.22, 1.02, 0.44, 0.78);
        s.quadraticCurveTo( 0.56, 0.48, 0.26, 0.25);
        s.lineTo( 0.22, 0);
        s.closePath();

        const geo = new THREE.ExtrudeGeometry(s, {
            depth: 1,
            bevelEnabled: true,
            bevelThickness: 0.08,
            bevelSize: 0.03,
            bevelSegments: 1,
            curveSegments: 10
        });
        geo.translate(0, 0, -0.5);
        geo.computeVertexNormals();
        return geo;
    }

    /** Builds a localized LOD 2 sculpted 3D sandstone Devata niche (carved INTO stone!) */
    function buildSculptedDevataLOD2(variant, stoneMat, darkRecessMat, texSet) {
        const g = new THREE.Group();
        const w = 0.42, h = 0.64;

        // Backing deep-carved sandstone relief plane (high bump detail)
        const plaqueMat = new THREE.MeshStandardMaterial({
            map: texSet.map,
            bumpMap: texSet.bumpMap,
            bumpScale: 0.038,
            roughness: variant === 3 ? 0.94 : 0.86,
            metalness: 0.02
        });
        const plaque = new THREE.Mesh(new THREE.PlaneGeometry(w, h), plaqueMat);
        plaque.position.z = 0.012;
        g.add(plaque);

        // Recessed sandstone frame pilasters + lintel hood + plinth (real 3D depth)
        const pilGeo = new THREE.BoxGeometry(0.042, h + 0.04, 0.045);
        const lPil = new THREE.Mesh(pilGeo, stoneMat); lPil.position.set(-w * 0.5 - 0.015, 0, 0.022);
        const rPil = new THREE.Mesh(pilGeo, stoneMat); rPil.position.set( w * 0.5 + 0.015, 0, 0.022);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.11, 0.048, 0.06), stoneMat);
        sill.position.set(0, -h * 0.5 - 0.018, 0.028);
        const arch = new THREE.Mesh(createPedimentGeometry(), stoneMat);
        arch.scale.set(w + 0.12, 0.16, 0.045);
        arch.position.set(0, h * 0.5 - 0.01, 0.024);
        g.add(lPil, rPil, sill, arch);

        // Subtle localized 3D sculpted sandstone relief volumes (same stone material — NOT flat!)
        const reliefZ = 0.018;
        const depthScale = variant === 3 ? 0.65 : 1.0;

        // Head oval & carved facial planes (brow ridge, nose ridge, cheekbones, chin)
        const headW = [0.036, 0.033, 0.039, 0.035][variant];
        const head = new THREE.Mesh(new THREE.SphereGeometry(headW, 12, 10), stoneMat);
        head.scale.set(1.0, 1.24, 0.42 * depthScale);
        head.position.set(0, 0.105, reliefZ + 0.008 * depthScale);
        g.add(head);

        // Carved nose ridge & brow bar so oblique sunlight casts crisp sandstone shadow
        const brow = new THREE.Mesh(new THREE.BoxGeometry(headW * 1.28, 0.007, 0.012 * depthScale), stoneMat);
        brow.position.set(0, 0.116, reliefZ + 0.018 * depthScale);
        const nose = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.022, 0.014 * depthScale), stoneMat);
        nose.position.set(0, 0.103, reliefZ + 0.020 * depthScale);
        const lips = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.006, 0.009 * depthScale), stoneMat);
        lips.position.set(0, 0.086, reliefZ + 0.018 * depthScale);
        g.add(brow, nose, lips);

        // Distinct sculpted crown spires per variant
        const crownY = 0.145;
        if (variant === 0) {
            [[-0.032, 0.042, 0.16], [0, 0.068, 0], [0.032, 0.042, -0.16]].forEach(([dx, ch, rz]) => {
                const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.014, ch, 6), stoneMat);
                sp.scale.set(1, 1, 0.42);
                sp.position.set(dx, crownY + ch * 0.46, reliefZ + 0.006);
                sp.rotation.z = rz;
                g.add(sp);
            });
        } else if (variant === 1) {
            const bun = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), stoneMat);
            bun.scale.set(0.95, 1.35, 0.42); bun.position.set(0, crownY + 0.025, reliefZ + 0.008);
            const lLoop = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), stoneMat);
            lLoop.scale.set(0.85, 1.45, 0.36); lLoop.position.set(-0.044, 0.132, reliefZ + 0.005); lLoop.rotation.z = 0.35;
            const rLoop = lLoop.clone(); rLoop.position.x = 0.044; rLoop.rotation.z = -0.35;
            g.add(bun, lLoop, rLoop);
        } else if (variant === 2) {
            [-0.040, -0.020, 0, 0.020, 0.040].forEach((dx, i) => {
                const ch = i === 2 ? 0.064 : (i === 1 || i === 3 ? 0.048 : 0.034);
                const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.010, ch, 6), stoneMat);
                sp.scale.set(1, 1, 0.42);
                sp.position.set(dx, crownY + ch * 0.44, reliefZ + 0.007);
                g.add(sp);
            });
        } else {
            const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.030, 0.048, 8), stoneMat);
            dome.scale.set(1, 1, 0.34);
            dome.position.set(0, crownY + 0.022, reliefZ + 0.005);
            g.add(dome);
        }

        // Elongated earring pendants
        [-1, 1].forEach(s => {
            const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.007, 0.034, 6), stoneMat);
            ear.scale.set(1, 1, 0.45);
            ear.position.set(s * 0.039, 0.095, reliefZ + 0.006);
            g.add(ear);
        });

        // Broad collar, torso & pleated sampot relief volume
        const hipOff = variant === 1 ? 0.008 : (variant === 2 ? -0.006 : 0);
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 6, 12, Math.PI), stoneMat);
        collar.rotation.z = Math.PI;
        collar.scale.set(1.2, 0.72, 0.45 * depthScale);
        collar.position.set(0, 0.048, reliefZ + 0.008);
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.046, 0.098, 10), stoneMat);
        torso.scale.set(1.12, 1, 0.36 * depthScale);
        torso.position.set(hipOff * 0.4, -0.008, reliefZ + 0.006);
        const belt = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.014, 0.016 * depthScale), stoneMat);
        belt.position.set(hipOff * 0.4, -0.060, reliefZ + 0.009);
        const sampot = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.056, 0.185, 10), stoneMat);
        sampot.scale.set(1.06, 1, 0.34 * depthScale);
        sampot.position.set(hipOff * 0.2, -0.158, reliefZ + 0.005);
        g.add(collar, torso, belt, sampot);

        // Raised sculpted arms (different gentle gesture per variant)
        [-1, 1].forEach(s => {
            const raised = (variant === 0 && s === -1) || (variant === 1 && s === 1) || (variant === 2);
            const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.082, 6), stoneMat);
            arm.scale.set(1, 1, 0.5);
            arm.position.set(s * 0.054, -0.006, reliefZ + 0.007);
            arm.rotation.z = s * 0.14;
            g.add(arm);
            const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.054, 6), stoneMat);
            fore.scale.set(1, 1, 0.55);
            fore.position.set(s * (raised ? 0.044 : 0.058), raised ? -0.022 : -0.066, reliefZ + 0.011);
            fore.rotation.z = raised ? s * -0.68 : s * -0.08;
            g.add(fore);
            if (raised) {
                const lotus = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), stoneMat);
                lotus.scale.set(0.8, 1.5, 0.55);
                lotus.position.set(s * 0.034, -0.002, reliefZ + 0.014);
                g.add(lotus);
            }
        });

        // Subtle dark stone shadow edge backing
        const frameShadow = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.03, h + 0.03), darkRecessMat);
        frameShadow.position.z = 0.005;
        g.add(frameShadow);

        return { group: g, plaqueMat };
    }

    /* ------------------------------------------------------------------------
     * 3B. REUSABLE CANONICAL ANGKOR WAT 3D MONUMENT FACTORY
     * Single source of truth shared by angkor-wat-3d.html, cambodia-history.html,
     * and khmer-time-archive.html so every page renders the exact same model.
     * ------------------------------------------------------------------------ */
    function createAngkorWatMonumentModel(options) {
        if (typeof THREE === 'undefined') return null;
        const cfg = Object.assign({
            isMobile: false,
            includeMoat: true,
            includeOuterEnclosure: true,
            includeSubtleGrid: true,
            includeScanPlane: true,
            includeReliefs: true,
            includeDevatas: true,
            includeLod1: true,
            includeLod2: true
        }, options || {});
        const isMobile = Boolean(cfg.isMobile);
        /* --------------------------------------------------------------------
         * 6. REALISTIC WEATHERED SANDSTONE PBR MATERIALS (GOLD ONLY FOR ACCENTS)
         * -------------------------------------------------------------------- */
        const ashlarTex = createAshlarSandstoneTextures();
        const lateriteTex = createLateriteTextures();
        const roofTex = createRoofTileTextures();
        const lintelTex = createCarvedLintelTexture();
        const waterBump = createWaterBumpTexture();

        const sandstoneBaseColor = new THREE.Color(0xD8C7AE);
        const sandstoneWarmColor = new THREE.Color(0xCBB494);
        const sandstoneDarkColor = new THREE.Color(0xA69178);
        const roofStoneColor = new THREE.Color(0xB4A38D);

        const sandstoneMat = new THREE.MeshStandardMaterial({
            color: sandstoneBaseColor.clone(),
            map: ashlarTex.map,
            bumpMap: ashlarTex.bumpMap,
            bumpScale: 0.028,
            roughnessMap: ashlarTex.roughnessMap,
            roughness: 0.90,
            metalness: 0.03,
            transparent: true,
            opacity: 1.0
        });
        const sandstoneWarmMat = new THREE.MeshStandardMaterial({
            color: sandstoneWarmColor.clone(),
            map: ashlarTex.map,
            bumpMap: ashlarTex.bumpMap,
            bumpScale: 0.034,
            roughnessMap: ashlarTex.roughnessMap,
            roughness: 0.88,
            metalness: 0.03,
            transparent: true,
            opacity: 1.0
        });
        const lateriteMat = new THREE.MeshStandardMaterial({
            color: sandstoneDarkColor.clone(),
            map: lateriteTex.map,
            bumpMap: lateriteTex.bumpMap,
            bumpScale: 0.042,
            roughness: 0.94,
            metalness: 0.02,
            transparent: true,
            opacity: 1.0
        });
        const roofTileMat = new THREE.MeshStandardMaterial({
            color: roofStoneColor.clone(),
            map: roofTex.map,
            bumpMap: roofTex.bumpMap,
            bumpScale: 0.035,
            roughness: 0.92,
            metalness: 0.02,
            transparent: true,
            opacity: 1.0
        });
        const carvedLintelMat = new THREE.MeshStandardMaterial({
            color: 0xD2BE9E,
            map: lintelTex.map,
            bumpMap: lintelTex.bumpMap,
            bumpScale: 0.042,
            roughness: 0.87,
            metalness: 0.03,
            transparent: true,
            opacity: 1.0
        });
        const darkOpeningMat = new THREE.MeshStandardMaterial({
            color: 0x261F18,
            roughness: 0.98,
            metalness: 0.0,
            transparent: true,
            opacity: 0.96
        });
        const lawnEarthMat = new THREE.MeshStandardMaterial({
            color: 0xB8B59B,
            roughness: 0.96,
            metalness: 0.0
        });
        const moatWaterMat = new THREE.MeshStandardMaterial({
            color: 0x5E8F93,
            bumpMap: waterBump,
            bumpScale: 0.018,
            roughness: 0.18,
            metalness: 0.26,
            transparent: true,
            opacity: 0.84
        });

        // Subtle architectural drafting wireframes & scan overlays
        const archWireMat = new THREE.LineBasicMaterial({
            color: 0x1D6E73,
            transparent: true,
            opacity: 0.08
        });
        const archGoldWireMat = new THREE.LineBasicMaterial({
            color: 0xD7A84A,
            transparent: true,
            opacity: 0.0
        });
        const hoverWireMat = new THREE.LineBasicMaterial({
            color: 0x29DDE3,
            transparent: true,
            opacity: 0.92
        });
        const holoOverlayMat = new THREE.MeshBasicMaterial({
            color: 0x29DDE3,
            transparent: true,
            opacity: 0.09,
            depthWrite: false
        });
        const scanPlaneMat = new THREE.MeshBasicMaterial({
            color: 0x29DDE3,
            transparent: true,
            opacity: 0.0,
            side: THREE.DoubleSide,
            depthWrite: false
        });

        const dimmableStoneMats = [
            { mat: sandstoneMat, base: sandstoneBaseColor },
            { mat: sandstoneWarmMat, base: sandstoneWarmColor },
            { mat: lateriteMat, base: sandstoneDarkColor },
            { mat: roofTileMat, base: roofStoneColor },
            { mat: carvedLintelMat, base: new THREE.Color(0xD2BE9E) }
        ];

        /* --------------------------------------------------------------------
         * 7. SCENE HIERARCHY & 3-TIER LOD GROUPS
         * -------------------------------------------------------------------- */
        const angkorRoot = new THREE.Group();

        // Subtle horizon architectural base ring + grid (kept secondary to the temple!)
        const subtleGrid = new THREE.GridHelper(28, 28, 0x2C98A0, 0x8BA5A4);
        subtleGrid.position.y = -0.11;
        subtleGrid.material.transparent = true;
        subtleGrid.material.opacity = 0.09;
        angkorRoot.add(subtleGrid);

        // Horizontal cyan archaeological scan plane (visible in ARCHITECTURAL VIEW)
        const scanPlane = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), scanPlaneMat);
        scanPlane.rotation.x = -Math.PI * 0.5;
        scanPlane.position.y = 1.5;
        scanPlane.visible = false;
        angkorRoot.add(scanPlane);

        const sectorGroups = {
            towers: new THREE.Group(),
            galleries: new THREE.Group(),
            causeway: new THREE.Group(),
            gopura: new THREE.Group(),
            libraries: new THREE.Group(),
            moat: new THREE.Group(),
            base: new THREE.Group()
        };
        Object.values(sectorGroups).forEach(g => angkorRoot.add(g));

        // Dedicated LOD 1 (medium architectural detail) & LOD 2 (close sculptural detail) groups
        const lod1Group = new THREE.Group();
        const lod2Group = new THREE.Group();
        angkorRoot.add(lod1Group);
        angkorRoot.add(lod2Group);

        const sectorEdgeLines = {};
        const goldCoreLines = [];
        const sectorHoloMeshes = [];
        const interactiveMeshes = [];
        const reliefHitMeshes = [];
        const reliefRegistry = new Map();

        // Shared unit geometries (massive memory & performance savings)
        const unitBox = new THREE.BoxGeometry(1, 1, 1);
        const unitCyl8 = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
        const unitCyl12 = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
        const redentedGeo = createRedentedTierGeometry();
        const corbelRoofGeo = createCorbelRoofGeometry();
        const pedimentGeo = createPedimentGeometry();
        const nagaHoodGeo = createNagaHoodGeometry();

        const edgeGeoCache = new WeakMap();
        function getEdgeGeo(geo, thresh) {
            let e = edgeGeoCache.get(geo);
            if (!e) {
                e = new THREE.EdgesGeometry(geo, thresh || 28);
                edgeGeoCache.set(geo, e);
            }
            return e;
        }

        function mapSectorToHotspot(key) {
            const m = {
                towers: 'central-sanctuary',
                galleries: 'concentric-galleries',
                causeway: 'causeway-naga',
                gopura: 'western-gopura',
                libraries: 'courtyards-libraries',
                moat: 'surrounding-moat'
            };
            return m[key] || 'central-sanctuary';
        }

        function addPart(sectorKey, geo, mat, pos, scale, rot, opts) {
            const o = opts || {};
            const targetGroup = o.parent || sectorGroups[sectorKey];
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.set(pos[0], pos[1], pos[2]);
            if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
            if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
            mesh.castShadow = !isMobile && o.castShadow !== false;
            mesh.receiveShadow = !isMobile && o.receiveShadow !== false;
            if (o.interactive !== false && sectorKey !== 'base') {
                mesh.userData.sectorKey = sectorKey;
                mesh.userData.hotspotId = mapSectorToHotspot(sectorKey);
                interactiveMeshes.push(mesh);
            }
            targetGroup.add(mesh);

            if (o.wire !== false) {
                const lineMat = o.goldCore ? archGoldWireMat : archWireMat;
                const line = new THREE.LineSegments(getEdgeGeo(geo, o.edgeThresh || 28), lineMat);
                line.position.copy(mesh.position);
                line.scale.copy(mesh.scale).multiplyScalar(1.003);
                line.rotation.copy(mesh.rotation);
                targetGroup.add(line);
                if (o.goldCore) {
                    goldCoreLines.push(line);
                } else {
                    if (!sectorEdgeLines[sectorKey]) sectorEdgeLines[sectorKey] = [];
                    sectorEdgeLines[sectorKey].push(line);
                }
            }
            if (o.holo) {
                const hm = new THREE.Mesh(geo, holoOverlayMat);
                hm.position.copy(mesh.position);
                hm.scale.copy(mesh.scale).multiplyScalar(1.007);
                hm.rotation.copy(mesh.rotation);
                hm.visible = false;
                targetGroup.add(hm);
                sectorHoloMeshes.push({ key: sectorKey, mesh: hm });
            }
            return mesh;
        }

        // Batched InstancedMesh collectors for LOD 1 modular Khmer elements (60fps!)
        const instancedPillars = [];
        const instancedCapitals = [];
        const instancedBalusters = [];
        const instancedSteps = [];
        const instancedAntefixes = [];
        const instancedRoofFinials = [];

        function pushInstance(arr, x, y, z, sx, sy, sz, ry) {
            arr.push({ x, y, z, sx, sy, sz, ry: ry || 0 });
        }

        function commitInstances(arr, geo, mat, parent, cast) {
            if (!arr.length) return null;
            const im = new THREE.InstancedMesh(geo, mat, arr.length);
            const dummy = new THREE.Object3D();
            for (let i = 0; i < arr.length; i++) {
                const d = arr[i];
                dummy.position.set(d.x, d.y, d.z);
                dummy.scale.set(d.sx, d.sy, d.sz);
                dummy.rotation.set(0, d.ry, 0);
                dummy.updateMatrix();
                im.setMatrixAt(i, dummy.matrix);
            }
            im.instanceMatrix.needsUpdate = true;
            im.castShadow = !isMobile && Boolean(cast);
            im.receiveShadow = !isMobile;
            parent.add(im);
            return im;
        }

        /** Reusable authentic multi-tiered stair builder with cheek walls & instanced risers */
        function addSteppedStairway(sectorKey, x, z, baseY, topY, width, runLen, dirX, dirZ, stepCount) {
            const totalH = topY - baseY;
            const isZ = Math.abs(dirZ) > 0.5;
            const sign = isZ ? Math.sign(dirZ) : Math.sign(dirX);
            const midX = x + dirX * runLen * 0.5;
            const midZ = z + dirZ * runLen * 0.5;

            // LOD 0 solid stepped ramp core (so stairs read cleanly from afar)
            const coreSteps = 4;
            for (let i = 0; i < coreSteps; i++) {
                const f = (i + 1) / coreSteps;
                const sh = totalH * (1 / coreSteps);
                const cy = baseY + totalH * (i / coreSteps) + sh * 0.5;
                const fracRun = 1 - i / coreSteps;
                const sx = isZ ? width : runLen * fracRun;
                const sz = isZ ? runLen * fracRun : width;
                const ox = isZ ? x : x + sign * (runLen * fracRun * 0.5);
                const oz = isZ ? z + sign * (runLen * fracRun * 0.5) : z;
                addPart(sectorKey, unitBox, lateriteMat, [ox, cy, oz], [sx, sh, sz], null, { wire: i === 0 });
            }

            // Flanking stepped stone cheek-walls (balustrade stringers)
            const cheekW = 0.085;
            [-1, 1].forEach(side => {
                const cx = isZ ? x + side * (width * 0.5 + cheekW * 0.4) : midX;
                const cz = isZ ? midZ : z + side * (width * 0.5 + cheekW * 0.4);
                const ang = Math.atan2(totalH, runLen);
                const diagLen = Math.hypot(totalH, runLen) * 0.96;
                const sx = isZ ? cheekW : diagLen;
                const sz = isZ ? diagLen : cheekW;
                const rot = isZ ? [sign * ang, 0, 0] : [0, 0, -sign * ang];
                addPart(sectorKey, unitBox, sandstoneWarmMat, [cx, baseY + totalH * 0.52, cz], [sx, 0.14, sz], rot, { wire: false });
            });

            // LOD 1 crisp individual sandstone risers
            const n = stepCount || 12;
            const stepH = totalH / n;
            const stepD = runLen / n;
            for (let i = 0; i < n; i++) {
                const py = baseY + (i + 0.5) * stepH;
                const distFromTop = (n - 1 - i + 0.5) * stepD;
                const sx = isZ ? width * 0.96 : stepD * 1.15;
                const sz = isZ ? stepD * 1.15 : width * 0.96;
                const px = isZ ? x : x + sign * distFromTop;
                const pz = isZ ? z + sign * distFromTop : z;
                pushInstance(instancedSteps, px, py, pz, sx, stepH * 0.96, sz, 0);
            }
        }

        /** Reusable doorway assembly: dark recessed cella opening + lintel + stacked flame pediments */
        function addKhmerPortal(sectorKey, x, y, z, width, height, rotY, addPediment, parent) {
            const p = parent || sectorGroups[sectorKey];
            const g = new THREE.Group();
            g.position.set(x, y, z);
            g.rotation.y = rotY;
            p.add(g);

            // Recessed dark doorway chamber
            const door = new THREE.Mesh(unitBox, darkOpeningMat);
            door.scale.set(width * 0.62, height * 0.78, 0.10);
            door.position.set(0, height * 0.39, 0.01);
            g.add(door);

            // Molded sandstone door jambs
            [-1, 1].forEach(s => {
                const j = new THREE.Mesh(unitBox, sandstoneWarmMat);
                j.scale.set(width * 0.14, height * 0.86, 0.12);
                j.position.set(s * width * 0.36, height * 0.43, 0.02);
                g.add(j);
            });

            // Carved Khmer lintel across doorway top
            const lintel = new THREE.Mesh(unitBox, carvedLintelMat);
            lintel.scale.set(width * 0.98, height * 0.22, 0.15);
            lintel.position.set(0, height * 0.88, 0.035);
            g.add(lintel);

            if (addPediment !== false) {
                const pedOuter = new THREE.Mesh(pedimentGeo, sandstoneWarmMat);
                pedOuter.scale.set(width * 1.28, height * 0.72, 0.14);
                pedOuter.position.set(0, height * 0.94, 0.028);
                g.add(pedOuter);

                const pedInner = new THREE.Mesh(pedimentGeo, carvedLintelMat);
                pedInner.scale.set(width * 0.90, height * 0.50, 0.155);
                pedInner.position.set(0, height * 0.96, 0.042);
                g.add(pedInner);
            }
        }

        /** ===================================================================
         * REUSABLE MULTI-TIERED REDENTED KHMER PRASAT LOTUS-BUD TOWER BUILDER
         * BASE -> STEPPED PLINTH -> CRUCIFORM CELLA & PORTALS -> CORNICE
         *      -> 5..9 PARABOLIC OGIVAL REDENTED TIERS + ANTEFIXES
         *      -> LOTUS-PETAL NECK -> CARVED CROWN FINIAL
         * (Zero smooth cones!)
         * =================================================================== */
        function buildKhmerPrasatTower(spec) {
            const { x, baseY, z, baseW, totalH, tiers, sectorKey, isCentral } = spec;
            const key = sectorKey || 'towers';

            // 1. Stepped molded foundation plinth (3 progressive redented courses)
            const plinthH = totalH * 0.14;
            for (let p = 0; p < 3; p++) {
                const pw = baseW * (1.22 - p * 0.085);
                const ph = plinthH / 3;
                addPart(key, redentedGeo, p === 0 ? lateriteMat : sandstoneWarmMat,
                    [x, baseY + ph * (p + 0.5), z], [pw, ph, pw], null,
                    { wire: p === 0, goldCore: isCentral && p === 0, holo: isCentral && p === 0 });
            }

            // 2. Lower sanctuary body (cruciform cella + 4 projecting cardinal porches)
            const bodyBaseY = baseY + plinthH;
            const bodyH = totalH * 0.21;
            addPart(key, redentedGeo, sandstoneMat,
                [x, bodyBaseY + bodyH * 0.5, z], [baseW * 0.96, bodyH, baseW * 0.96], null,
                { wire: true, goldCore: isCentral, holo: true });

            // 4 cardinal porch vestibules + dark doorways + carved lintels & stacked pediments
            const porchDist = baseW * 0.46;
            const porchW = baseW * 0.42;
            const porchAngles = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
            porchAngles.forEach(ang => {
                const px = x + Math.sin(ang) * porchDist;
                const pz = z + Math.cos(ang) * porchDist;
                addPart(key, unitBox, sandstoneWarmMat,
                    [px, bodyBaseY + bodyH * 0.46, pz], [porchW, bodyH * 0.88, baseW * 0.22], [0, ang, 0],
                    { wire: false });
                // Portal + layered pediments in LOD 1 for crisp medium/close clarity
                addKhmerPortal(key,
                    x + Math.sin(ang) * (porchDist + baseW * 0.11),
                    bodyBaseY,
                    z + Math.cos(ang) * (porchDist + baseW * 0.11),
                    porchW * 0.86, bodyH * 0.78, ang, true,
                    isCentral ? sectorGroups[key] : lod1Group);
            });

            // 3. Projecting overhanging entablature / cornice band
            const corniceY = bodyBaseY + bodyH;
            const corniceH = totalH * 0.036;
            addPart(key, redentedGeo, sandstoneWarmMat,
                [x, corniceY + corniceH * 0.5, z], [baseW * 1.04, corniceH, baseW * 1.04], null,
                { wire: true, goldCore: isCentral });

            // 4. Repeated ascending diminishing redented tiers (authentic curving lotus-bud ogive!)
            const spireBaseY = corniceY + corniceH;
            const spireH = totalH * 0.51;
            let cursorY = spireBaseY;
            for (let i = 0; i < tiers; i++) {
                const t0 = i / tiers;
                // Parabolic bulging ogive curve (wider through mid-body, gracefully pinching inward near summit!)
                const taper = Math.pow(1 - Math.pow(t0, 1.52) * 0.78, 0.92);
                const tw = baseW * 0.90 * taper;
                const th = (spireH / tiers) * (1.18 - t0 * 0.36);

                // Recessed shadow waist between stone courses
                const waistH = th * 0.28;
                addPart(key, redentedGeo, lateriteMat,
                    [x, cursorY + waistH * 0.5, z], [tw * 0.86, waistH, tw * 0.86], null,
                    { wire: false });

                // Main projecting redented lotus tier with subtle alternating sandstone shade
                const bandH = th * 0.72;
                const tierMat = (i % 2 === 0) ? sandstoneMat : sandstoneWarmMat;
                addPart(key, redentedGeo, tierMat,
                    [x, cursorY + waistH + bandH * 0.5, z], [tw, bandH, tw], null,
                    { wire: i % 2 === 0 || isCentral, goldCore: isCentral && i % 3 === 0, holo: isCentral && i % 2 === 0 });

                // Corner & cardinal carved stone antefixes (LOD 1 InstancedMesh — gives unmistakable jagged Khmer silhouette!)
                const afSize = tw * 0.14;
                const afH = th * 1.05;
                const afY = cursorY + waistH + bandH * 0.76;
                const diagR = tw * 0.42;
                for (let cIdx = 0; cIdx < 4; cIdx++) {
                    const ca = cIdx * Math.PI * 0.5 + Math.PI * 0.25;
                    pushInstance(instancedAntefixes,
                        x + Math.cos(ca) * diagR, afY, z + Math.sin(ca) * diagR,
                        afSize, afH, afSize, ca);
                    // Cardinal miniature false-gable antefix
                    const cardA = cIdx * Math.PI * 0.5;
                    pushInstance(instancedAntefixes,
                        x + Math.sin(cardA) * (tw * 0.49), afY, z + Math.cos(cardA) * (tw * 0.49),
                        afSize * 1.32, afH * 0.95, afSize * 0.72, cardA);
                }

                cursorY += th;
            }

            // 5. Narrowing upper neck + double lotus-petal crown (padma) + carved stone kalasha finial
            const crownBaseW = baseW * 0.24;
            const neckH = totalH * 0.032;
            addPart(key, unitCyl12, lateriteMat,
                [x, cursorY + neckH * 0.5, z], [crownBaseW * 0.82, neckH, crownBaseW * 0.82], null, { wire: false });
            addPart(key, redentedGeo, sandstoneWarmMat,
                [x, cursorY + neckH + totalH * 0.025, z], [crownBaseW * 1.08, totalH * 0.036, crownBaseW * 1.08], null,
                { wire: true, goldCore: isCentral });
            addPart(key, unitCyl8, sandstoneMat,
                [x, cursorY + neckH + totalH * 0.056, z], [crownBaseW * 0.72, totalH * 0.038, crownBaseW * 0.72], null,
                { wire: false });
            // Tapered lotus-bud terminal spire
            const budGeo = new THREE.CylinderGeometry(0.08, 0.5, 1, 8);
            addPart(key, budGeo, sandstoneWarmMat,
                [x, cursorY + neckH + totalH * 0.095, z], [crownBaseW * 0.44, totalH * 0.068, crownBaseW * 0.44], null,
                { wire: true, goldCore: isCentral });
        }

        /** Reusable vaulted Khmer gallery wing with outer colonnade OR balustered windows */
        function addGalleryWing(opts) {
            const { sectorKey, x, baseY, z, len, depth, wallH, axis, openColonnade, outerSide, balusters, roofColorMat } = opts;
            const isX = axis === 'x';
            const sx = isX ? len : depth;
            const sz = isX ? depth : len;
            const key = sectorKey || 'galleries';

            // Molded plinth
            addPart(key, unitBox, lateriteMat, [x, baseY + 0.08, z], [sx + 0.08, 0.16, sz + 0.08], null, { wire: false });

            if (openColonnade) {
                // Solid inner bas-relief wall + open outer colonnade half-aisle (classic 3rd Enclosure section!)
                const wallOff = -outerSide * (depth * 0.22);
                const wx = isX ? x : x + wallOff;
                const wz = isX ? z + wallOff : z;
                addPart(key, unitBox, sandstoneMat,
                    [wx, baseY + 0.16 + wallH * 0.5, wz],
                    [isX ? len : depth * 0.28, wallH, isX ? depth * 0.28 : len],
                    null, { wire: true, goldCore: Boolean(opts.goldWall), holo: true });

                // Outer row of instanced square sandstone columns + molded capitals (LOD 1)
                const colCount = Math.max(4, Math.floor(len / 0.44));
                const outerOff = outerSide * (depth * 0.42);
                const midOff = outerSide * (depth * 0.14);
                for (let i = 0; i < colCount; i++) {
                    const t = -0.5 + (i + 0.5) / colCount;
                    const along = t * (len - 0.18);
                    // Main gallery outer pillar
                    const mx = isX ? x + along : x + midOff;
                    const mz = isX ? z + midOff : z + along;
                    pushInstance(instancedPillars, mx, baseY + 0.16 + wallH * 0.48, mz, 0.095, wallH * 0.96, 0.095, 0);
                    pushInstance(instancedCapitals, mx, baseY + 0.16 + wallH * 0.96, mz, 0.135, 0.065, 0.135, 0);
                    // Lower buttressing half-aisle pillar
                    const ox = isX ? x + along : x + outerOff;
                    const oz = isX ? z + outerOff : z + along;
                    pushInstance(instancedPillars, ox, baseY + 0.16 + wallH * 0.34, oz, 0.082, wallH * 0.68, 0.082, 0);
                    pushInstance(instancedCapitals, ox, baseY + 0.16 + wallH * 0.68, oz, 0.118, 0.055, 0.118, 0);
                }

                // Sloping half-vault aisle roof
                const aisleX = isX ? x : x + outerSide * (depth * 0.32);
                const aisleZ = isX ? z + outerSide * (depth * 0.32) : z;
                addPart(key, unitBox, roofColorMat || roofTileMat,
                    [aisleX, baseY + 0.16 + wallH * 0.78, aisleZ],
                    [isX ? len : depth * 0.44, 0.08, isX ? depth * 0.44 : len],
                    isX ? [outerSide * 0.34, 0, 0] : [0, 0, -outerSide * 0.34],
                    { wire: false });
            } else {
                // Enclosed narrow gallery with recessed window openings & turned balusters
                addPart(key, unitBox, sandstoneMat,
                    [x, baseY + 0.16 + wallH * 0.5, z], [sx, wallH, sz], null,
                    { wire: true, holo: true });
                if (balusters) {
                    const winCount = Math.max(2, Math.floor(len / 0.85));
                    for (let i = 0; i < winCount; i++) {
                        const along = (-0.5 + (i + 0.5) / winCount) * (len - 0.45);
                        [-1, 1].forEach(side => {
                            const fOff = side * (depth * 0.505);
                            const fx = isX ? x + along : x + fOff;
                            const fz = isX ? z + fOff : z + along;
                            const darkWin = new THREE.Mesh(unitBox, darkOpeningMat);
                            darkWin.scale.set(isX ? 0.34 : 0.025, wallH * 0.52, isX ? 0.025 : 0.34);
                            darkWin.position.set(fx, baseY + 0.16 + wallH * 0.52, fz);
                            lod1Group.add(darkWin);
                            // 4 turned stone balusters inside each window (timber-carpentry heritage!)
                            for (let bIdx = 0; bIdx < 4; bIdx++) {
                                const bo = -0.11 + bIdx * 0.073;
                                pushInstance(instancedBalusters,
                                    isX ? fx + bo : fx + side * 0.008,
                                    baseY + 0.16 + wallH * 0.52,
                                    isX ? fz + side * 0.008 : fz + bo,
                                    0.022, wallH * 0.50, 0.022, 0);
                            }
                        });
                    }
                }
            }

            // Overhanging cornice molding
            addPart(key, unitBox, sandstoneWarmMat,
                [x, baseY + 0.16 + wallH + 0.04, z], [sx + 0.10, 0.08, sz + 0.10], null, { wire: false });

            // Curved corbel-vaulted roof (iconic Angkor Wat silhouette!)
            const roofH = depth * 0.56;
            const roofRot = isX ? [0, Math.PI * 0.5, 0] : [0, 0, 0];
            addPart(key, corbelRoofGeo, roofColorMat || roofTileMat,
                [x, baseY + 0.16 + wallH + 0.07, z],
                [depth * (openColonnade ? 0.78 : 1.04), roofH, len],
                roofRot, { wire: true });

            // Row of tiny carved ridge crest finials along vault apex (LOD 1)
            const finCount = Math.max(3, Math.floor(len / 0.65));
            for (let f = 0; f < finCount; f++) {
                const along = (-0.5 + (f + 0.5) / finCount) * (len - 0.3);
                pushInstance(instancedRoofFinials,
                    isX ? x + along : x,
                    baseY + 0.16 + wallH + 0.07 + roofH + 0.03,
                    isX ? z : z + along,
                    0.04, 0.08, 0.04, 0);
            }
        }

        /** Reusable Library Pavilion (elevated plinth, barrel vaulted double-tier roof, porches) */
        function addLibraryPavilion(x, baseY, z, scaleF) {
            const sc = scaleF || 1.0;
            const w = 0.76 * sc, d = 1.24 * sc, h = 0.44 * sc;
            // Stepped base plinth
            addPart('libraries', unitBox, lateriteMat, [x, baseY + 0.10 * sc, z], [w * 1.18, 0.20 * sc, d * 1.14], null, { wire: false });
            addPart('libraries', unitBox, sandstoneWarmMat, [x, baseY + 0.24 * sc, z], [w * 1.08, 0.09 * sc, d * 1.06], null, { wire: true });
            // Main rectangular body
            addPart('libraries', unitBox, sandstoneMat, [x, baseY + 0.28 * sc + h * 0.5, z], [w, h, d], null, { wire: true, holo: true });
            // Lower & upper curved stepped barrel roofs
            addPart('libraries', corbelRoofGeo, roofTileMat, [x, baseY + 0.28 * sc + h, z], [w * 1.14, 0.24 * sc, d * 1.08], null, { wire: true });
            addPart('libraries', corbelRoofGeo, roofTileMat, [x, baseY + 0.28 * sc + h + 0.20 * sc, z], [w * 0.74, 0.22 * sc, d * 0.86], null, { wire: false });
            // North & South (+Z/-Z) gabled portals & miniature steps
            addKhmerPortal('libraries', x, baseY + 0.28 * sc, z + d * 0.5, w * 0.65, h * 0.88, 0, true, lod1Group);
            addKhmerPortal('libraries', x, baseY + 0.28 * sc, z - d * 0.5, w * 0.65, h * 0.88, Math.PI, true, lod1Group);
            addSteppedStairway('libraries', x, z + d * 0.57, baseY, baseY + 0.28 * sc, w * 0.38, 0.28 * sc, 0, 1, 5);
        }

        /** Reusable Cruciform Corner Pavilion or Cardinal Gopura */
        function addCornerOrCardinalPavilion(sectorKey, x, baseY, z, w, h, hasMiniSpire, goldCore) {
            addPart(sectorKey, redentedGeo, sandstoneWarmMat, [x, baseY + h * 0.5, z], [w, h, w], null,
                { wire: true, goldCore: Boolean(goldCore), holo: true });
            addPart(sectorKey, corbelRoofGeo, roofTileMat, [x, baseY + h, z], [w * 0.72, h * 0.42, w * 1.24], null, { wire: false });
            addPart(sectorKey, corbelRoofGeo, roofTileMat, [x, baseY + h, z], [w * 0.72, h * 0.42, w * 1.24], [0, Math.PI * 0.5, 0], { wire: false });
            if (hasMiniSpire) {
                for (let t = 0; t < 3; t++) {
                    const tw = w * (0.62 - t * 0.16);
                    addPart(sectorKey, redentedGeo, sandstoneMat,
                        [x, baseY + h + h * (0.28 + t * 0.20), z], [tw, h * 0.20, tw], null,
                        { wire: t === 0, goldCore: Boolean(goldCore && t === 0) });
                }
            }
            // Cardinal pediments (LOD 1)
            [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach(ang => {
                const ped = new THREE.Mesh(pedimentGeo, sandstoneWarmMat);
                ped.scale.set(w * 0.78, h * 0.52, 0.08);
                ped.position.set(x + Math.sin(ang) * (w * 0.58), baseY + h * 0.96, z + Math.cos(ang) * (w * 0.58));
                ped.rotation.y = ang;
                lod1Group.add(ped);
            });
        }

        /* --------------------------------------------------------------------
         * 8. BUILD COMPLETE ARCHITECTURAL RECONSTRUCTION OF ANGKOR WAT
         *    (+Z = WEST approach | -Z = EAST | -X = NORTH | +X = SOUTH)
         * -------------------------------------------------------------------- */
        function buildAngkorWatMonument() {
            // === A. OUTER MOAT (កសិន្ធុ) & LATERITE EMBANKMENTS ===
            if (cfg.includeMoat) {
                const moatFloor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), lateriteMat);
                moatFloor.rotation.x = -Math.PI * 0.5;
                moatFloor.position.y = -0.14;
                sectorGroups.moat.add(moatFloor);

                const moatWater = new THREE.Mesh(new THREE.PlaneGeometry(22.5, 22.5), moatWaterMat);
                moatWater.rotation.x = -Math.PI * 0.5;
                moatWater.position.y = -0.02;
                moatWater.receiveShadow = !isMobile;
                moatWater.userData.sectorKey = 'moat';
                moatWater.userData.hotspotId = 'surrounding-moat';
                sectorGroups.moat.add(moatWater);
                interactiveMeshes.push(moatWater);

                // Stepped inner island embankment & outer moat curb
                addPart('moat', unitBox, lateriteMat, [0, 0.04, -0.3], [12.4, 0.22, 12.2], null, { wire: true, goldCore: true });
                addPart('base', unitBox, lawnEarthMat, [0, 0.16, -0.3], [11.9, 0.06, 11.7], null, { wire: false, interactive: false });

                // Outer moat shoreline rim
                const rimD = 11.35;
                addPart('moat', unitBox, lateriteMat, [0, 0.03, -rimD], [23.1, 0.24, 0.45], null, { wire: false });
                addPart('moat', unitBox, lateriteMat, [-rimD, 0.03, 0], [0.45, 0.24, 23.1], null, { wire: false });
                addPart('moat', unitBox, lateriteMat, [ rimD, 0.03, 0], [0.45, 0.24, 23.1], null, { wire: false });
                addPart('moat', unitBox, lateriteMat, [-6.4, 0.03, rimD], [10.3, 0.24, 0.45], null, { wire: false });
                addPart('moat', unitBox, lateriteMat, [ 6.4, 0.03, rimD], [10.3, 0.24, 0.45], null, { wire: false });
            }

            if (cfg.includeOuterEnclosure) {
            // Outer 4th-enclosure perimeter laterite wall (leaving West axial opening for outer gate)
            const ow = 5.75;
            addPart('base', unitBox, lateriteMat, [0, 0.34, -ow - 0.3], [ow * 2, 0.34, 0.20], null, { wire: false, interactive: false });
            addPart('base', unitBox, lateriteMat, [-ow, 0.34, -0.3], [0.20, 0.34, ow * 2], null, { wire: false, interactive: false });
            addPart('base', unitBox, lateriteMat, [ ow, 0.34, -0.3], [0.20, 0.34, ow * 2], null, { wire: false, interactive: false });
            addPart('base', unitBox, lateriteMat, [-3.65, 0.34, ow - 0.3], [4.35, 0.34, 0.22], null, { wire: false, interactive: false });
            addPart('base', unitBox, lateriteMat, [ 3.65, 0.34, ow - 0.3], [4.35, 0.34, 0.22], null, { wire: false, interactive: false });

            // Compact Outer 4th-Enclosure Western Gate (historically 3 truncated towers + flanking colonnade)
            addPart('gopura', unitBox, sandstoneMat, [0, 0.48, 5.45], [3.0, 0.56, 0.54], null, { wire: true });
            addPart('gopura', corbelRoofGeo, roofTileMat, [0, 0.76, 5.45], [0.56, 0.22, 3.05], [0, Math.PI * 0.5, 0], { wire: false });
            [-1.1, 0, 1.1].forEach((gx, i) => {
                // Truncated historical silhouette on the outer gate towers
                const gw = i === 1 ? 0.62 : 0.46;
                const gh = i === 1 ? 0.52 : 0.36;
                addPart('gopura', redentedGeo, sandstoneWarmMat, [gx, 0.76 + gh * 0.5, 5.45], [gw, gh, gw], null, { wire: true });
            });
            addKhmerPortal('gopura', 0, 0.20, 5.72, 0.52, 0.54, 0, true, lod1Group);

            // === B. WESTERN CAUSEWAY (ស្ពានហាល), REFLECTING POOLS & NAGA BALUSTRADES ===
            // Outer moat sandstone bridge causeway (+Z from 5.6 to 11.2)
            addPart('causeway', unitBox, lateriteMat, [0, 0.12, 8.45], [1.46, 0.24, 5.8], null, { wire: true, goldCore: true });
            addPart('causeway', unitBox, sandstoneMat, [0, 0.26, 8.45], [1.30, 0.08, 5.8], null, { wire: false, holo: true });
            // Inner elevated processional causeway (between outer gate 5.45 and Terrace of Honor 4.65)
            addPart('causeway', unitBox, sandstoneMat, [0, 0.28, 4.95], [1.18, 0.18, 1.4], null, { wire: true });

            // Cruciform Terrace of Honor directly before 3rd-Enclosure Western Gopura
            addPart('causeway', unitBox, lateriteMat, [0, 0.28, 4.48], [1.65, 0.22, 0.92], null, { wire: true });
            addPart('causeway', unitBox, sandstoneWarmMat, [0, 0.32, 4.48], [2.45, 0.18, 0.46], null, { wire: false });

            // Paired Naga serpent balustrades + seven-headed terminal hoods
            [-0.58, 0.58].forEach(nx => {
                // Cylindrical stone serpent rail on low blocks
                addPart('causeway', unitBox, sandstoneWarmMat, [nx, 0.36, 8.45], [0.10, 0.12, 5.5], null, { wire: false });
                // 7-headed Naga hood fan rising at outer western entrance & inner bridge end
                [11.05, 5.95].forEach((nz, idx) => {
                    const hood = new THREE.Mesh(nagaHoodGeo, sandstoneWarmMat);
                    hood.scale.set(0.32, 0.48, 0.10);
                    hood.position.set(nx, 0.34, nz);
                    hood.rotation.y = idx === 0 ? 0 : Math.PI;
                    hood.castShadow = !isMobile;
                    lod1Group.add(hood);
                });
            });

            // Flanking paired reflecting ponds (iconic Angkor Wat twin northern & southern basins!)
            [-2.65, 2.65].forEach(px => {
                addPart('moat', unitBox, lateriteMat, [px, 0.19, 4.65], [1.65, 0.08, 1.05], null, { wire: false });
                const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.84), moatWaterMat);
                pool.rotation.x = -Math.PI * 0.5;
                pool.position.set(px, 0.235, 4.65);
                sectorGroups.moat.add(pool);
            });
            }

            // === C. THIRD ENCLOSURE — GALLERY OF BAS-RELIEFS (187 x 215 m scaled to 8.2 x 8.0) ===
            const e3Y = 0.22;
            const e3Floor = 0.42;
            addPart('base', unitBox, lateriteMat, [0, e3Y + 0.10, -0.05], [8.85, 0.20, 8.65], null, { wire: true });
            addPart('base', unitBox, sandstoneMat, [0, e3Y + 0.21, -0.05], [8.45, 0.06, 8.25], null, { wire: false, interactive: false });

            const e3W = 4.08; // half-span X (North -X, South +X)
            const e3Z = 3.98; // half-span Z (East -Z, West +Z)
            const gDepth = 0.72;
            const gWallH = 0.86;

            // North (-X) & South (+X) open colonnaded bas-relief gallery wings
            addGalleryWing({ sectorKey: 'galleries', x: -e3W, baseY: e3Floor, z: -0.05, len: 7.45, depth: gDepth, wallH: gWallH, axis: 'z', openColonnade: true, outerSide: -1, goldWall: true });
            addGalleryWing({ sectorKey: 'galleries', x:  e3W, baseY: e3Floor, z: -0.05, len: 7.45, depth: gDepth, wallH: gWallH, axis: 'z', openColonnade: true, outerSide:  1, goldWall: true });
            // East (-Z) open colonnaded bas-relief gallery wing (Churning of the Ocean of Milk!)
            addGalleryWing({ sectorKey: 'galleries', x: 0, baseY: e3Floor, z: -e3Z - 0.05, len: 7.65, depth: gDepth, wallH: gWallH, axis: 'x', openColonnade: true, outerSide: -1, goldWall: true });
            // West (+Z) split wings framing the monumental Western Gopura
            addGalleryWing({ sectorKey: 'galleries', x: -2.28, baseY: e3Floor, z: e3Z - 0.05, len: 2.95, depth: gDepth, wallH: gWallH, axis: 'x', openColonnade: true, outerSide: 1, goldWall: true });
            addGalleryWing({ sectorKey: 'galleries', x:  2.28, baseY: e3Floor, z: e3Z - 0.05, len: 2.95, depth: gDepth, wallH: gWallH, axis: 'x', openColonnade: true, outerSide: 1, goldWall: true });

            // 4 Cruciform Corner Pavilions on 3rd Enclosure
            [[-e3W, -e3Z - 0.05], [e3W, -e3Z - 0.05], [-e3W, e3Z - 0.05], [e3W, e3Z - 0.05]].forEach(([cx, cz]) => {
                addCornerOrCardinalPavilion('galleries', cx, e3Floor, cz, 0.96, gWallH + 0.24, true, false);
            });
            // North, East, South Cardinal Gopuras + entry stairways
            addCornerOrCardinalPavilion('galleries', 0, e3Floor, -e3Z - 0.05, 1.04, gWallH + 0.28, true, false);
            addCornerOrCardinalPavilion('galleries', -e3W, e3Floor, -0.05, 0.96, gWallH + 0.26, true, false);
            addCornerOrCardinalPavilion('galleries',  e3W, e3Floor, -0.05, 0.96, gWallH + 0.26, true, false);
            addSteppedStairway('galleries', 0, -e3Z - 0.56, 0.16, e3Floor, 0.68, 0.42, 0, -1, 6);
            addSteppedStairway('galleries', -e3W - 0.48, -0.05, 0.16, e3Floor, 0.64, 0.42, -1, 0, 6);
            addSteppedStairway('galleries',  e3W + 0.48, -0.05, 0.16, e3Floor, 0.64, 0.42,  1, 0, 6);

            // Monumental 3rd-Enclosure Western Entrance Gopura (+Z)
            addPart('gopura', redentedGeo, sandstoneMat, [0, e3Floor + 0.62, e3Z - 0.02], [1.45, 1.24, 1.18], null,
                { wire: true, goldCore: true, holo: true });
            addPart('gopura', corbelRoofGeo, roofTileMat, [0, e3Floor + 1.24, e3Z - 0.02], [1.05, 0.44, 1.65], null, { wire: true });
            addPart('gopura', corbelRoofGeo, roofTileMat, [0, e3Floor + 1.24, e3Z - 0.02], [0.92, 0.40, 2.05], [0, Math.PI * 0.5, 0], { wire: true });
            // Stepped redented mini-tower crowning the western gopura
            for (let gt = 0; gt < 4; gt++) {
                const gw = 0.88 - gt * 0.17;
                addPart('gopura', redentedGeo, gt % 2 ? sandstoneWarmMat : sandstoneMat,
                    [0, e3Floor + 1.48 + gt * 0.18, e3Z - 0.02], [gw, 0.18, gw], null,
                    { wire: gt % 2 === 0, goldCore: gt === 0 });
            }
            addKhmerPortal('gopura', 0, e3Floor, e3Z + 0.58, 0.72, 0.96, 0, true, sectorGroups.gopura);
            addSteppedStairway('gopura', 0, e3Z + 0.60, 0.24, e3Floor, 0.84, 0.36, 0, 1, 6);

            // === D. PREAH POAN CRUCIFORM CLOISTER (ព្រះពាន់) & OUTER PAIRED LIBRARIES ===
            const ppZ = 2.74;
            // Raised cruciform cross-gallery linking 3rd Enclosure West Gopura -> 2nd Enclosure West Gopura
            addPart('libraries', unitBox, sandstoneWarmMat, [0, e3Floor + 0.12, ppZ], [1.92, 0.24, 1.92], null, { wire: true });
            // 4 sunken paved square courtyard basins inside the cross!
            [[-0.56, ppZ - 0.52], [0.56, ppZ - 0.52], [-0.56, ppZ + 0.52], [0.56, ppZ + 0.52]].forEach(([bx, bz]) => {
                addPart('libraries', unitBox, lateriteMat, [bx, e3Floor + 0.18, bz], [0.64, 0.16, 0.56], null, { wire: false });
            });
            // Cross-shaped covered cloister arms
            addGalleryWing({ sectorKey: 'libraries', x: 0, baseY: e3Floor + 0.14, z: ppZ, len: 2.04, depth: 0.46, wallH: 0.58, axis: 'z', openColonnade: false, balusters: true });
            addGalleryWing({ sectorKey: 'libraries', x: 0, baseY: e3Floor + 0.14, z: ppZ, len: 1.98, depth: 0.46, wallH: 0.58, axis: 'x', openColonnade: false, balusters: true });

            // Outer paired symmetrical Library Pavilions (North & South of Preah Poan)
            addLibraryPavilion(-2.45, e3Floor, 2.55, 1.0);
            addLibraryPavilion( 2.45, e3Floor, 2.55, 1.0);

            // === E. SECOND ENCLOSURE (100 x 115 m scaled to 5.4 x 4.9, elevated court) ===
            const e2PlinthH = 0.68;
            const e2Floor = e3Floor + e2PlinthH;
            const e2CenterZ = -0.45;
            // Stepped molded 2nd-enclosure terrace plinth
            addPart('base', unitBox, lateriteMat, [0, e3Floor + e2PlinthH * 0.35, e2CenterZ], [5.80, e2PlinthH * 0.70, 5.15], null, { wire: true });
            addPart('base', unitBox, sandstoneWarmMat, [0, e3Floor + e2PlinthH * 0.86, e2CenterZ], [5.58, e2PlinthH * 0.30, 4.92], null, { wire: true });

            const e2X = 2.66, e2Z = 2.34, e2Depth = 0.46, e2WallH = 0.76;
            // Narrow enclosed galleries with turned window balusters!
            addGalleryWing({ sectorKey: 'galleries', x: -e2X, baseY: e2Floor, z: e2CenterZ, len: 4.55, depth: e2Depth, wallH: e2WallH, axis: 'z', balusters: true });
            addGalleryWing({ sectorKey: 'galleries', x:  e2X, baseY: e2Floor, z: e2CenterZ, len: 4.55, depth: e2Depth, wallH: e2WallH, axis: 'z', balusters: true });
            addGalleryWing({ sectorKey: 'galleries', x: 0, baseY: e2Floor, z: e2CenterZ - e2Z, len: 5.15, depth: e2Depth, wallH: e2WallH, axis: 'x', balusters: true });
            addGalleryWing({ sectorKey: 'galleries', x: 0, baseY: e2Floor, z: e2CenterZ + e2Z, len: 5.15, depth: e2Depth, wallH: e2WallH, axis: 'x', balusters: true });

            // 4 Smaller Stepped Redented Corner Prasat Towers on 2nd Enclosure (authentic Khmer skyline!)
            [[-e2X, e2CenterZ - e2Z], [e2X, e2CenterZ - e2Z], [-e2X, e2CenterZ + e2Z], [e2X, e2CenterZ + e2Z]].forEach(([tx, tz]) => {
                buildKhmerPrasatTower({
                    x: tx, baseY: e2Floor, z: tz,
                    baseW: 0.72, totalH: 2.08, tiers: 5,
                    sectorKey: 'galleries', isCentral: false
                });
            });

            // Cardinal Gopuras + steep stairways ascending to 2nd Enclosure
            addCornerOrCardinalPavilion('galleries', 0, e2Floor, e2CenterZ + e2Z, 0.88, e2WallH + 0.24, true, false);
            addCornerOrCardinalPavilion('galleries', 0, e2Floor, e2CenterZ - e2Z, 0.78, e2WallH + 0.18, false, false);
            addCornerOrCardinalPavilion('galleries', -e2X, e2Floor, e2CenterZ, 0.76, e2WallH + 0.18, false, false);
            addCornerOrCardinalPavilion('galleries',  e2X, e2Floor, e2CenterZ, 0.76, e2WallH + 0.18, false, false);
            addSteppedStairway('galleries', 0, e2CenterZ + e2Z + 0.28, e3Floor + 0.14, e2Floor, 0.62, 0.42, 0, 1, 8);
            addSteppedStairway('galleries', 0, e2CenterZ - e2Z - 0.28, e3Floor, e2Floor, 0.56, 0.48, 0, -1, 8);
            addSteppedStairway('galleries', -e2X - 0.28, e2CenterZ, e3Floor, e2Floor, 0.52, 0.46, -1, 0, 8);
            addSteppedStairway('galleries',  e2X + 0.28, e2CenterZ, e3Floor, e2Floor, 0.52, 0.46,  1, 0, 8);

            // Inner paired smaller Library Pavilions inside 2nd Enclosure western court
            addLibraryPavilion(-1.58, e2Floor, e2CenterZ + 1.48, 0.66);
            addLibraryPavilion( 1.58, e2Floor, e2CenterZ + 1.48, 0.66);

            // === F. FIRST ENCLOSURE — THE BAKAN UPPER SANCTUARY (60 x 60 m, steep pyramid plinth) ===
            const bakanZ = -0.55;
            const bakanH = 1.24;
            const bakanFloor = e2Floor + bakanH;
            const bSpan = 3.22;

            // 4 richly molded stepped sandstone pyramid courses (base -> dado -> waist -> cornice)
            const bCourses = [
                { fracY: 0.00, h: 0.28, s: 1.12, mat: lateriteMat },
                { fracY: 0.28, h: 0.24, s: 1.05, mat: sandstoneWarmMat },
                { fracY: 0.52, h: 0.28, s: 0.99, mat: sandstoneMat },
                { fracY: 0.80, h: 0.20, s: 1.03, mat: sandstoneWarmMat }
            ];
            bCourses.forEach((c, idx) => {
                const ch = bakanH * c.h;
                addPart('towers', unitBox, c.mat,
                    [0, e2Floor + bakanH * c.fracY + ch * 0.5, bakanZ],
                    [bSpan * c.s, ch, bSpan * c.s], null,
                    { wire: idx === 0 || idx === 3, goldCore: idx === 3, holo: idx === 3 });
            });

            // 12 AUTHENTIC STEEP (~70°) STAIRWAYS ascending the Bakan (3 on each of the 4 sides!)
            const stOff = [-1.18, 0, 1.18];
            const bHalf = bSpan * 0.54;
            stOff.forEach(off => {
                const w = off === 0 ? 0.42 : 0.30;
                addSteppedStairway('towers', off, bakanZ + bHalf, e2Floor, bakanFloor, w, 0.54, 0,  1, 12); // West
                addSteppedStairway('towers', off, bakanZ - bHalf, e2Floor, bakanFloor, w, 0.54, 0, -1, 12); // East
                addSteppedStairway('towers', -bHalf, bakanZ + off, e2Floor, bakanFloor, w, 0.54, -1, 0, 12); // North
                addSteppedStairway('towers',  bHalf, bakanZ + off, e2Floor, bakanFloor, w, 0.54,  1, 0, 12); // South
            });

            // Bakan perimeter covered gallery connecting all 4 corner towers & 4 axial gopuras
            const bGal = 1.40;
            addGalleryWing({ sectorKey: 'towers', x: -bGal, baseY: bakanFloor, z: bakanZ, len: 2.75, depth: 0.34, wallH: 0.56, axis: 'z', balusters: true });
            addGalleryWing({ sectorKey: 'towers', x:  bGal, baseY: bakanFloor, z: bakanZ, len: 2.75, depth: 0.34, wallH: 0.56, axis: 'z', balusters: true });
            addGalleryWing({ sectorKey: 'towers', x: 0, baseY: bakanFloor, z: bakanZ - bGal, len: 2.75, depth: 0.34, wallH: 0.56, axis: 'x', balusters: true });
            addGalleryWing({ sectorKey: 'towers', x: 0, baseY: bakanFloor, z: bakanZ + bGal, len: 2.75, depth: 0.34, wallH: 0.56, axis: 'x', balusters: true });

            // Axial cruciform connecting galleries physically uniting the 4 cardinal gopuras to the Central Tower!
            addGalleryWing({ sectorKey: 'towers', x: 0, baseY: bakanFloor + 0.04, z: bakanZ, len: 2.72, depth: 0.40, wallH: 0.64, axis: 'z', balusters: true });
            addGalleryWing({ sectorKey: 'towers', x: 0, baseY: bakanFloor + 0.04, z: bakanZ, len: 2.72, depth: 0.40, wallH: 0.64, axis: 'x', balusters: true });

            // 4 Axial Bakan Entrance Gopura Porches
            [[0, bakanZ + bGal], [0, bakanZ - bGal], [-bGal, bakanZ], [bGal, bakanZ]].forEach(([gx, gz]) => {
                addCornerOrCardinalPavilion('towers', gx, bakanFloor, gz, 0.58, 0.72, true, true);
            });

            // === G. ICONIC FIVE-TOWER CENTRAL QUINCUNX (ប្រាង្គទាំងប្រាំ) ===
            // Raised inner pedestal elevating the Central Sanctuary above its 4 corner companions
            addPart('towers', redentedGeo, sandstoneWarmMat, [0, bakanFloor + 0.16, bakanZ], [1.46, 0.32, 1.46], null,
                { wire: true, goldCore: true });

            // 1. DOMINANT CENTRAL PRASAT TOWER (9 redented parabolic ogive tiers, rising ~65 m equivalent!)
            buildKhmerPrasatTower({
                x: 0,
                baseY: bakanFloor + 0.32,
                z: bakanZ,
                baseW: 1.18,
                totalH: 4.18,
                tiers: 9,
                sectorKey: 'towers',
                isCentral: true
            });

            // 2–5. FOUR CORNER QUINCUNX PRASAT TOWERS (7 redented tiers each)
            [
                [-bGal, bakanZ - bGal],
                [ bGal, bakanZ - bGal],
                [-bGal, bakanZ + bGal],
                [ bGal, bakanZ + bGal]
            ].forEach(([tx, tz]) => {
                buildKhmerPrasatTower({
                    x: tx,
                    baseY: bakanFloor,
                    z: tz,
                    baseW: 0.86,
                    totalH: 3.12,
                    tiers: 7,
                    sectorKey: 'towers',
                    isCentral: false
                });
            });

            // === H. INTERACTIVE NARRATIVE BAS-RELIEF WALL PANELS (3RD ENCLOSURE) ===
            if (cfg.includeReliefs) {
            ANGKOR_RELIEFS.forEach(r => {
                const tex = createBasReliefTextures(r.panelKey);
                const mat = new THREE.MeshStandardMaterial({
                    color: 0xDFD0B8,
                    map: tex.map,
                    bumpMap: tex.bumpMap,
                    bumpScale: 0.036,
                    roughness: 0.88,
                    metalness: 0.02,
                    emissive: new THREE.Color(0x000000),
                    emissiveIntensity: 0
                });
                const g = new THREE.Group();
                g.position.set(r.worldPos[0], r.worldPos[1], r.worldPos[2]);
                // Face outward along gallery direction
                const yaw = Math.atan2(r.normalDir[0], r.normalDir[2]);
                g.rotation.y = yaw;
                sectorGroups.galleries.add(g);

                // Base carved sandstone relief panel (visible LOD 0/1/2, sharper bump up close)
                const panelMesh = new THREE.Mesh(new THREE.PlaneGeometry(r.size[0], r.size[1]), mat);
                panelMesh.position.z = 0.03;
                panelMesh.userData.reliefId = r.id;
                panelMesh.userData.itemRef = r;
                g.add(panelMesh);
                reliefHitMeshes.push(panelMesh);

                // Very thin cyan hover outline + restrained gold inner highlight frame (Requirement 11!)
                const frameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(r.size[0] + 0.06, r.size[1] + 0.06, 0.03));
                const cyanOutline = new THREE.LineSegments(frameGeo, new THREE.LineBasicMaterial({
                    color: 0x29DDE3, transparent: true, opacity: 0.95
                }));
                cyanOutline.position.z = 0.045;
                cyanOutline.visible = false;
                g.add(cyanOutline);

                const goldGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(r.size[0] - 0.05, r.size[1] - 0.08, 0.02));
                const goldOutline = new THREE.LineSegments(goldGeo, new THREE.LineBasicMaterial({
                    color: 0xE2BA64, transparent: true, opacity: 0.85
                }));
                goldOutline.position.z = 0.052;
                goldOutline.visible = false;
                g.add(goldOutline);

                // LOD 2 localized 3D relief depth layer (carved framing cornice, register rails & subtle raised sculptural masses)
                if (cfg.includeLod2) {
                const detailG = new THREE.Group();
                detailG.position.copy(g.position);
                detailG.rotation.copy(g.rotation);
                const topMold = new THREE.Mesh(new THREE.BoxGeometry(r.size[0] + 0.08, 0.042, 0.055), carvedLintelMat);
                topMold.position.set(0, r.size[1] * 0.5 + 0.015, 0.032);
                const botMold = topMold.clone();
                botMold.position.y = -r.size[1] * 0.5 - 0.015;
                detailG.add(topMold, botMold);
                // Side framing pilasters
                [-1, 1].forEach(s => {
                    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.055, r.size[1] + 0.07, 0.06), sandstoneWarmMat);
                    pil.position.set(s * (r.size[0] * 0.5 + 0.02), 0, 0.035);
                    detailG.add(pil);
                });
                // Localized shallow sculpted relief figure ridges catching raking light
                const figCount = r.panelKey === 'milk' ? 14 : 11;
                for (let fi = 0; fi < figCount; fi++) {
                    const fx = (-0.44 + (fi / (figCount - 1)) * 0.88) * r.size[0];
                    const isCenter = r.panelKey === 'milk' && Math.abs(fx) < 0.14;
                    const fh = isCenter ? 0.44 : (0.20 + (fi % 3) * 0.05);
                    const fw = isCenter ? 0.10 : 0.052;
                    const fig = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.022), sandstoneWarmMat);
                    fig.position.set(fx, isCenter ? 0.02 : ((fi % 2) ? -0.05 : 0.06), 0.036);
                    fig.rotation.z = r.panelKey === 'milk' ? (fx < 0 ? 0.12 : -0.12) : (fi % 2 ? 0.08 : -0.06);
                    detailG.add(fig);
                }
                lod2Group.add(detailG);
                }

                reliefRegistry.set(r.id, { mat, cyanOutline, goldOutline, item: r });
            });
            }

            // === I. 4 DISTINCT CARVED SANDSTONE DEVATA / APSARA NICHES ===
            if (cfg.includeDevatas) {
            const devataTexSets = [0, 1, 2, 3].map(v => createDevataReliefTextures(v));
            ANGKOR_CARVINGS.forEach(cv => {
                const texSet = devataTexSets[cv.variant];
                const g = new THREE.Group();
                g.position.set(cv.worldPos[0], cv.worldPos[1], cv.worldPos[2]);
                g.rotation.y = cv.rotY;
                sectorGroups.libraries.add(g);

                // LOD 1 medium textured sandstone niche plaque
                const medMat = new THREE.MeshStandardMaterial({
                    map: texSet.map,
                    bumpMap: texSet.bumpMap,
                    bumpScale: 0.028,
                    roughness: 0.89,
                    metalness: 0.02,
                    emissive: new THREE.Color(0x000000),
                    emissiveIntensity: 0
                });
                const hitMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.64), medMat);
                hitMesh.position.z = 0.010;
                hitMesh.userData.reliefId = cv.id;
                hitMesh.userData.itemRef = cv;
                g.add(hitMesh);
                reliefHitMeshes.push(hitMesh);

                // Thin cyan outline + restrained gold sculptural frame on hover
                const cyanOutline = new THREE.LineSegments(
                    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.52, 0.74, 0.05)),
                    new THREE.LineBasicMaterial({ color: 0x29DDE3, transparent: true, opacity: 0.96 })
                );
                cyanOutline.position.z = 0.038;
                cyanOutline.visible = false;
                g.add(cyanOutline);

                const goldOutline = new THREE.LineSegments(
                    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.40, 0.60, 0.04)),
                    new THREE.LineBasicMaterial({ color: 0xE2BA64, transparent: true, opacity: 0.88 })
                );
                goldOutline.position.z = 0.044;
                goldOutline.visible = false;
                g.add(goldOutline);

                // LOD 2 high-detail localized sculpted 3D sandstone face, crown, jewelry & garment!
                let plaqueMat = null;
                if (cfg.includeLod2) {
                    const sculpted = buildSculptedDevataLOD2(cv.variant, sandstoneWarmMat, darkOpeningMat, texSet);
                    sculpted.group.position.copy(g.position);
                    sculpted.group.rotation.copy(g.rotation);
                    lod2Group.add(sculpted.group);
                    plaqueMat = sculpted.plaqueMat;
                }

                reliefRegistry.set(cv.id, {
                    mat: medMat,
                    plaqueMat,
                    cyanOutline,
                    goldOutline,
                    item: cv
                });
            });

            // Additional decorative devata relief bands along 2nd-enclosure east/north/south pilasters (LOD 1, varied types)
            const extraDevataSpots = [
                [-1.95, 2.02, 2.02, 0, 0], [1.95, 2.02, 2.02, 0, 1],
                [-2.92, 2.02, 0.65, -Math.PI * 0.5, 2], [-2.92, 2.02, -1.35, -Math.PI * 0.5, 0],
                [ 2.92, 2.02, 0.65,  Math.PI * 0.5, 1], [ 2.92, 2.02, -1.35,  Math.PI * 0.5, 3],
                [-1.25, 2.02, -2.92, Math.PI, 2], [1.25, 2.02, -2.92, Math.PI, 0]
            ];
            extraDevataSpots.forEach(([dx, dy, dz, dry, vIdx]) => {
                const ts = devataTexSets[vIdx];
                const pm = new THREE.MeshStandardMaterial({
                    map: ts.map, bumpMap: ts.bumpMap, bumpScale: 0.025, roughness: 0.90, metalness: 0.02
                });
                const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.58), pm);
                pl.position.set(dx, dy, dz);
                pl.rotation.y = dry;
                lod1Group.add(pl);
            });
            }

            // === J. COMMIT ALL INSTANCED MODULAR KHMER DETAILS (LOD 1) ===
            if (cfg.includeLod1) {
                commitInstances(instancedPillars, unitBox, sandstoneMat, lod1Group, true);
                commitInstances(instancedCapitals, unitBox, sandstoneWarmMat, lod1Group, false);
                commitInstances(instancedBalusters, unitCyl8, sandstoneWarmMat, lod1Group, false);
                commitInstances(instancedSteps, unitBox, sandstoneWarmMat, lod1Group, false);
                const antefixGeo = new THREE.CylinderGeometry(0.06, 0.45, 1, 6);
                commitInstances(instancedAntefixes, antefixGeo, sandstoneWarmMat, lod1Group, false);
                commitInstances(instancedRoofFinials, antefixGeo, sandstoneMat, lod1Group, false);
            }
        }

        buildAngkorWatMonument();

        if (subtleGrid) subtleGrid.visible = Boolean(cfg.includeSubtleGrid);
        if (!cfg.includeScanPlane && scanPlane) scanPlane.visible = false;
        if (!cfg.includeLod1 && lod1Group) lod1Group.visible = false;
        if (!cfg.includeLod2 && lod2Group) lod2Group.visible = false;

        function applyPalette(theme) {
            const isLight = theme === 'light';
            sandstoneMat.color.setHex(isLight ? 0xD1BC9E : 0xDBC8AC);
            sandstoneWarmMat.color.setHex(isLight ? 0xC1A682 : 0xCFB692);
            lateriteMat.color.setHex(isLight ? 0x8F7960 : 0xA28C72);
            roofTileMat.color.setHex(isLight ? 0x9F8E78 : 0xB8A68E);
            carvedLintelMat.color.setHex(isLight ? 0xC8B190 : 0xDAC6A6);
            lawnEarthMat.color.setHex(isLight ? 0x9FA57F : 0x3D4C3E);
            moatWaterMat.color.setHex(isLight ? 0x4E838A : 0x1F4D59);
            archWireMat.color.setHex(isLight ? 0x0F6E75 : 0x29DDE3);
            archGoldWireMat.color.setHex(isLight ? 0xB88228 : 0xDFB35C);
        }

        function dispose() {
            const seenGeo = new Set();
            const seenMat = new Set();
            const seenTex = new Set();
            const texProps = ['map', 'bumpMap', 'roughnessMap', 'normalMap', 'metalnessMap', 'emissiveMap', 'alphaMap'];
            const disposeMat = (m) => {
                if (!m || seenMat.has(m)) return;
                seenMat.add(m);
                texProps.forEach(p => {
                    if (m[p] && typeof m[p].dispose === 'function' && !seenTex.has(m[p])) {
                        seenTex.add(m[p]);
                        m[p].dispose();
                    }
                });
                if (typeof m.dispose === 'function') m.dispose();
            };
            angkorRoot.traverse(obj => {
                if (obj.geometry && typeof obj.geometry.dispose === 'function' && !seenGeo.has(obj.geometry)) {
                    seenGeo.add(obj.geometry);
                    obj.geometry.dispose();
                }
                if (obj.material) {
                    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                    mats.forEach(disposeMat);
                }
            });
            [unitBox, unitCyl8, unitCyl12, redentedGeo, corbelRoofGeo, pedimentGeo, nagaHoodGeo].forEach(g => {
                if (g && typeof g.dispose === 'function' && !seenGeo.has(g)) {
                    seenGeo.add(g);
                    g.dispose();
                }
            });
            [
                sandstoneMat, sandstoneWarmMat, lateriteMat, roofTileMat, carvedLintelMat,
                darkOpeningMat, lawnEarthMat, moatWaterMat, archWireMat, archGoldWireMat,
                hoverWireMat, holoOverlayMat, scanPlaneMat
            ].forEach(disposeMat);
        }

        return {
            angkorRoot,
            sectorGroups,
            waterBump,
            sandstoneMat,
            sandstoneWarmMat,
            lateriteMat,
            roofTileMat,
            carvedLintelMat,
            darkOpeningMat,
            lawnEarthMat,
            moatWaterMat,
            archWireMat,
            archGoldWireMat,
            hoverWireMat,
            holoOverlayMat,
            scanPlaneMat,
            dimmableStoneMats,
            subtleGrid,
            scanPlane,
            lod1Group,
            lod2Group,
            sectorEdgeLines,
            goldCoreLines,
            sectorHoloMeshes,
            interactiveMeshes,
            reliefHitMeshes,
            reliefRegistry,
            applyPalette,
            dispose
        };
    }

    /* ------------------------------------------------------------------------
     * 4. MAIN INITIALIZER — ANGKOR WAT 3D HERITAGE RECONSTRUCTION EXPLORER
     * ------------------------------------------------------------------------ */
    function initAngkorWatExplorer() {
        const canvas = document.getElementById('angkorWatCanvas');
        const shell = document.getElementById('angkor3dViewportShell');
        const fallbackPanel = document.getElementById('angkorFallbackPanel');
        const markersLayer = document.getElementById('angkorHotspotMarkersLayer');
        const heritageLayer = document.getElementById('angkorHeritageMarkersLayer');
        const reliefLayer = document.getElementById('angkorReliefMarkersLayer');
        const cardEl = document.getElementById('angkorHotspotCard');
        const sideDrawer = document.getElementById('angkorSideDrawer');
        const tourBar = document.getElementById('guidedTourBar');
        const uxHints = document.getElementById('angkorUxHints');
        const connectorLine = document.getElementById('hotspotConnectorLine');
        const connectorDot = document.getElementById('hotspotConnectorDot');
        const lodReadout = document.getElementById('angkorLodReadout');
        const compassNeedle = document.getElementById('angkorCompassNeedle');

        if (!canvas || !shell) return;

        const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const isMobile = (window.innerWidth || 1024) < 768;

        // Shared theme key (cmc-theme)
        let currentTheme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';

        // Populate 2D SVG schematic fallback buttons (always works without WebGL!)
        const fallbackBtns = document.getElementById('fallbackHotspotButtons');
        if (fallbackBtns) {
            fallbackBtns.innerHTML = '';
            ANGKOR_HOTSPOTS.forEach(hs => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'archive-instrument-btn px-3 py-1.5 rounded-lg text-[11px] font-bold transition';
                b.textContent = hs.title.split('(')[0].trim();
                b.addEventListener('click', () => {
                    openCard(hs, true, null);
                    populateSideDrawer(hs);
                });
                fallbackBtns.appendChild(b);
            });
        }
        // Make interactive regions inside the 2D SVG schematic clickable
        shell.querySelectorAll('[data-fallback-hotspot]').forEach(el => {
            el.addEventListener('click', () => {
                const id = el.getAttribute('data-fallback-hotspot');
                const hs = ANGKOR_HOTSPOTS.find(h => h.id === id) || ANGKOR_RELIEFS.find(r => r.id === id);
                if (hs) {
                    openCard(hs, true, null);
                    populateSideDrawer(hs);
                }
            });
        });

        // Card & Dossier Drawer helpers (wired before WebGL check so fallback works 100%!)
        let activeCardItem = null;
        let lockedItem = null;
        let hoveredItem = null;
        let closeHoverTimer = null;
        let lastAnchorPoint = null;
        let activeScale = 'distant';
        let showHotspots = true;
        let showHeritageMode = false;
        let isArchView = false;
        let isExploreMode = false;
        let tourActive = false;
        let tourIndex = 0;

        function positionCardNearPoint(pt) {
            if (!pt || !cardEl || cardEl.classList.contains('hidden')) return;
            lastAnchorPoint = pt;
            if ((window.innerWidth || 1024) < 768) {
                if (connectorLine) connectorLine.setAttribute('opacity', '0');
                if (connectorDot) connectorDot.setAttribute('opacity', '0');
                return;
            }
            const w = shell.clientWidth || 960;
            const h = shell.clientHeight || 600;
            const cardW = cardEl.offsetWidth || 320;
            const cardH = cardEl.offsetHeight || 250;

            let left = pt.x + 24;
            if (left + cardW > w - 16) left = pt.x - cardW - 24;
            left = Math.max(16, Math.min(w - cardW - 16, left));
            let top = pt.y - cardH * 0.42;
            top = Math.max(70, Math.min(Math.max(70, h - cardH - 58), top));

            cardEl.style.left = `${left}px`;
            cardEl.style.top = `${top}px`;

            if (connectorLine && connectorDot) {
                const targetX = left < pt.x ? left + cardW : left;
                const targetY = top + 34;
                connectorLine.setAttribute('x1', pt.x.toFixed(1));
                connectorLine.setAttribute('y1', pt.y.toFixed(1));
                connectorLine.setAttribute('x2', targetX.toFixed(1));
                connectorLine.setAttribute('y2', targetY.toFixed(1));
                connectorLine.setAttribute('stroke', currentTheme === 'dark' ? '#48C3C5' : '#1D6E73');
                connectorLine.setAttribute('opacity', '0.78');
                connectorDot.setAttribute('cx', pt.x.toFixed(1));
                connectorDot.setAttribute('cy', pt.y.toFixed(1));
                connectorDot.setAttribute('opacity', '0.92');
            }
        }

        function openCard(item, isLocked, pt) {
            if (!item || !cardEl) return;
            activeCardItem = item;
            if (isLocked) lockedItem = item;

            const isReliefOrCarving = item.type === 'relief' || item.type === 'carving';
            const isHeritage = Boolean(item.num);

            const catEl = document.getElementById('hcCategory');
            const titleEl = document.getElementById('hcTitle');
            const khEl = document.getElementById('hcKhmerTitle');
            const certEl = document.getElementById('hcCertaintyBadge');
            const descEl = document.getElementById('hcShortDesc');
            const sigLabelEl = document.getElementById('hcSigLabel');
            const sigEl = document.getElementById('hcSignificance');
            const symLabelEl = document.getElementById('hcSymLabel');
            const symEl = document.getElementById('hcSymbolism');
            const perEl = document.getElementById('hcPeriod');
            const ctaEl = document.getElementById('exploreAreaBtn');

            if (catEl) catEl.textContent = isHeritage ? `WHY ANGKOR MATTERS • ${item.num} / ${item.category}` : item.category;
            if (titleEl) titleEl.textContent = item.title;
            if (khEl) khEl.textContent = item.wing ? `${item.khmerTitle} • ${item.wing}` : (item.khmerTitle || '');
            if (certEl) {
                certEl.textContent = item.certainty || 'Educational Note';
                certEl.className = 'inline-block text-[9px] font-bold tracking-[0.12em] uppercase px-2 py-0.5 rounded-full mt-1 border ' +
                    (item.certainty === 'Active Debate / Uncertain' ? 'cert-debated' : 'cert-verified');
            }
            if (descEl) descEl.textContent = item.summary || item.shortDescription || '';
            if (sigLabelEl) sigLabelEl.textContent = isHeritage ? 'Wider Angkor Park Context' : 'Historical Significance';
            if (sigEl) sigEl.textContent = isHeritage ? item.context : (item.historicalSignificance || '');
            if (symLabelEl) symLabelEl.textContent = isHeritage ? 'Primary Source' : 'Symbolism';
            if (symEl) symEl.textContent = isHeritage ? item.source : (item.symbolism || '');
            if (perEl) perEl.textContent = item.period || 'UNESCO Ref. #668';
            if (ctaEl) {
                ctaEl.textContent = item.type === 'relief'
                    ? 'EXPLORE RELIEF →'
                    : item.type === 'carving'
                        ? 'INSPECT CARVING →'
                        : 'EXPLORE THIS AREA →';
            }

            cardEl.classList.remove('hidden');
            if (pt) positionCardNearPoint(pt);
        }

        function hideCard() {
            if (cardEl) cardEl.classList.add('hidden');
            if (connectorLine) connectorLine.setAttribute('opacity', '0');
            if (connectorDot) connectorDot.setAttribute('opacity', '0');
        }

        function populateSideDrawer(item) {
            if (!sideDrawer) return;
            const d = item || lockedItem || activeCardItem || ANGKOR_HOTSPOTS[0];
            const dCat = document.getElementById('drawerCategory');
            const dTitle = document.getElementById('drawerTitle');
            const dBody = document.getElementById('drawerBody');
            const isHeritage = Boolean(d.num);
            if (dCat) dCat.textContent = isHeritage ? `HERITAGE CRITERION ${d.num} • ${d.category}` : d.category;
            if (dTitle) dTitle.textContent = d.title;

            const citationsHtml = (d.citations && d.citations.length)
                ? '<ul class="list-disc pl-4 space-y-1 text-[11px] mt-1">' + d.citations.map(c => `<li>${c}</li>`).join('') + '</ul>'
                : `<p class="text-[11px] mt-1">${d.source || 'UNESCO / APSARA National Authority'}</p>`;

            const reconHtml = d.reconstructionNote
                ? `<div class="p-3 rounded-xl border text-[11px]" style="border-color: var(--arch-border); background: var(--arch-surface-alt);">
                       <div class="text-[9px] font-bold tracking-[0.16em] uppercase mb-1" style="color: var(--arch-ink-subtle);">Reconstruction vs. Verified Record</div>
                       <p>${d.reconstructionNote}</p>
                   </div>`
                : '';

            const quickJumpsHtml = `
                <div class="pt-2 border-t" style="border-color: var(--arch-border);">
                    <div class="text-[9px] font-bold tracking-[0.16em] uppercase mb-2" style="color: var(--arch-gold);">Close-Up Reliefs &amp; Devata Carvings (LOD 2)</div>
                    <div class="flex flex-wrap gap-1.5" id="drawerQuickReliefBtns">
                        ${ANGKOR_RELIEFS.slice(0, 3).map(r =>
                            `<button type="button" data-jump-relief="${r.id}" class="archive-instrument-btn px-2 py-1 rounded-lg text-[10px] font-bold">${r.title.split('(')[0].trim()}</button>`
                        ).join('')}
                        ${ANGKOR_CARVINGS.slice(0, 2).map(cv =>
                            `<button type="button" data-jump-carving="${cv.id}" class="archive-instrument-btn px-2 py-1 rounded-lg text-[10px] font-bold">${cv.title.split('•')[1].trim()}</button>`
                        ).join('')}
                    </div>
                </div>`;

            if (dBody) {
                dBody.innerHTML = `
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="text-xs font-bold" style="color: var(--arch-gold);">${d.khmerTitle || ''}${d.period ? ' • ' + d.period : ''}</span>
                        <span class="text-[9px] font-bold tracking-[0.12em] uppercase px-2 py-0.5 rounded-full border ${d.certainty === 'Active Debate / Uncertain' ? 'cert-debated' : 'cert-verified'}">${d.certainty || 'Verified'}</span>
                    </div>
                    ${d.wing ? `<div class="text-[11px] font-semibold" style="color: var(--arch-cyan);">${d.wing}</div>` : ''}
                    <p>${d.summary || d.shortDescription || ''}</p>
                    <div class="p-3 rounded-xl border" style="background: var(--arch-surface-alt); border-color: var(--arch-border);">
                        <div class="text-[10px] font-bold tracking-[0.16em] uppercase mb-1" style="color: var(--arch-gold);">${isHeritage ? 'Broader Angkor Landscape Context' : 'Historical Significance'}</div>
                        <p class="text-xs">${isHeritage ? d.context : d.historicalSignificance}</p>
                    </div>
                    ${!isHeritage ? `
                    <div class="p-3 rounded-xl border" style="background: var(--arch-cyan-soft); border-color: var(--arch-glass-border);">
                        <div class="text-[10px] font-bold tracking-[0.16em] uppercase mb-1" style="color: var(--arch-cyan);">Symbolism &amp; Spatial Role</div>
                        <p class="text-xs">${d.symbolism}</p>
                    </div>` : ''}
                    ${d.deeperNotes ? `<p class="text-xs" style="color: var(--arch-ink-muted);">${d.deeperNotes}</p>` : ''}
                    ${reconHtml}
                    <div class="pt-2 border-t" style="border-color: var(--arch-border); color: var(--arch-ink-muted);">
                        <div class="text-[9px] font-bold tracking-[0.16em] uppercase" style="color: var(--arch-cyan);">Verified Source References</div>
                        ${citationsHtml}
                    </div>
                    ${quickJumpsHtml}
                `;

                dBody.querySelectorAll('[data-jump-relief]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const r = ANGKOR_RELIEFS.find(x => x.id === btn.getAttribute('data-jump-relief'));
                        if (r) focusOnItem(r, true);
                    });
                });
                dBody.querySelectorAll('[data-jump-carving]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const cv = ANGKOR_CARVINGS.find(x => x.id === btn.getAttribute('data-jump-carving'));
                        if (cv) focusOnItem(cv, true);
                    });
                });
            }
            sideDrawer.classList.remove('hidden');
            const infoBtn = document.getElementById('toggleInfoDrawerBtn');
            if (infoBtn) infoBtn.setAttribute('aria-pressed', 'true');
        }

        // Solar Cycle & Camera Presets state (UI wired before WebGL init so 2D fallback stays responsive)
        const ANGKOR_SUN_PRESETS = {
            dawn:   { hour: 6.2,   label: 'DAWN EQUINOX', note: 'Equinox dawn (~06:12): sun rises directly behind the eastern central tower along Angkor Wat’s West-facing axis.' },
            midday: { hour: 12.0,  label: 'MIDDAY',       note: 'Tropical zenith (12:00): high vertical sunlight crisp across all three concentric sandstone enclosures.' },
            golden: { hour: 17.25, label: 'GOLDEN HOUR',  note: 'Western afternoon (17:15): low amber sunlight rakes directly across the West Gopura, causeway & bas-reliefs.' },
            night:  { hour: 20.75, label: 'NIGHT FLOOD',  note: 'Night archive floodlighting highlights the 5 quincunx towers along the West-facing axis.' }
        };
        const ANGKOR_SUN_ORDER = ['dawn', 'midday', 'golden', 'night'];
        const ANGKOR_PRESET_ORDER = ['hero', 'equinox', 'aerial', 'bakan', 'causeway', 'relief'];

        let sunHourTarget = currentTheme === 'dark' ? ANGKOR_SUN_PRESETS.night.hour : ANGKOR_SUN_PRESETS.golden.hour;
        let sunHourCurrent = sunHourTarget;
        let activeSunPreset = currentTheme === 'dark' ? 'night' : 'golden';
        let activeCameraPreset = 'hero';
        let sunAutoCycle = false;
        let sceneSolarBackdropUpdater = null;
        let scenePresetApplier = null;

        const sunSliderEl = document.getElementById('angkorSunSlider');
        const sunReadoutEl = document.getElementById('angkorSunReadout');
        const solarNoteEl = document.getElementById('angkorSolarNote');
        const sunCycleBtn = document.getElementById('angkorSunCycleBtn');
        const sunPresetBtns = Array.from(document.querySelectorAll('.angkor-sun-btn'));
        const camPresetBtns = Array.from(document.querySelectorAll('.angkor-preset-btn'));

        function formatSolarHour(h) {
            const clamped = Math.max(5.5, Math.min(21.5, Number(h) || 12));
            const hh = Math.floor(clamped);
            const mm = Math.round((clamped - hh) * 60);
            const finalH = mm === 60 ? hh + 1 : hh;
            const finalM = mm === 60 ? 0 : mm;
            return `${String(finalH).padStart(2, '0')}:${String(finalM).padStart(2, '0')}`;
        }

        function nearestSunPhase(h) {
            if (h < 8.4) return 'dawn';
            if (h < 15.2) return 'midday';
            if (h < 18.8) return 'golden';
            return 'night';
        }

        function updateSolarBackdrop(h) {
            if (!shell) return;
            if (h < 8.4) {
                shell.style.backgroundImage = 'radial-gradient(ellipse 90% 58% at 50% 42%, rgba(255, 168, 102, 0.34) 0%, rgba(168, 92, 118, 0.24) 45%, rgba(18, 28, 42, 0.92) 100%)';
            } else if (h < 15.2) {
                shell.style.backgroundImage = currentTheme === 'dark'
                    ? 'radial-gradient(ellipse 95% 65% at 50% 22%, rgba(154, 198, 214, 0.26) 0%, rgba(44, 82, 98, 0.22) 55%, rgba(12, 22, 26, 0.86) 100%)'
                    : 'radial-gradient(ellipse 95% 65% at 50% 22%, rgba(255, 251, 240, 0.82) 0%, rgba(214, 228, 232, 0.56) 55%, rgba(235, 226, 208, 0.92) 100%)';
            } else if (h < 18.8) {
                shell.style.backgroundImage = currentTheme === 'dark'
                    ? 'radial-gradient(ellipse 90% 60% at 50% 48%, rgba(242, 152, 68, 0.30) 0%, rgba(114, 72, 58, 0.24) 52%, rgba(12, 18, 24, 0.94) 100%)'
                    : 'radial-gradient(ellipse 90% 60% at 50% 48%, rgba(255, 212, 148, 0.58) 0%, rgba(236, 198, 152, 0.44) 55%, rgba(224, 208, 184, 0.94) 100%)';
            } else {
                shell.style.backgroundImage = 'radial-gradient(ellipse 85% 60% at 50% 28%, rgba(42, 128, 138, 0.16) 0%, rgba(10, 20, 26, 0.82) 55%, rgba(5, 10, 13, 0.98) 100%)';
            }
        }

        function setSunHour(hour, explicitPresetKey, snapImmediate) {
            sunHourTarget = Math.max(5.5, Math.min(21.5, Number(hour)));
            if (snapImmediate || reducedMotion) sunHourCurrent = sunHourTarget;
            const phase = explicitPresetKey && ANGKOR_SUN_PRESETS[explicitPresetKey]
                ? explicitPresetKey
                : nearestSunPhase(sunHourTarget);
            activeSunPreset = phase;
            const meta = ANGKOR_SUN_PRESETS[phase];
            if (sunSliderEl) sunSliderEl.value = String(Number(sunHourTarget.toFixed(2)));
            if (sunReadoutEl) sunReadoutEl.textContent = `${formatSolarHour(sunHourTarget)} • ${meta.label}`;
            if (solarNoteEl) solarNoteEl.textContent = meta.note;
            sunPresetBtns.forEach(b => {
                b.setAttribute('aria-pressed', String(b.getAttribute('data-sun-preset') === phase));
            });
            updateSolarBackdrop(sunHourTarget);
            if (typeof sceneSolarBackdropUpdater === 'function') sceneSolarBackdropUpdater(sunHourTarget);
        }

        function setSunAutoCycle(on) {
            sunAutoCycle = Boolean(on);
            if (sunCycleBtn) {
                sunCycleBtn.setAttribute('aria-pressed', String(sunAutoCycle));
                sunCycleBtn.textContent = sunAutoCycle ? '⏸ PAUSE' : '▶ AUTO';
            }
        }

        function selectAngkorCameraPreset(key) {
            if (!ANGKOR_PRESET_ORDER.includes(key)) return;
            activeCameraPreset = key;
            camPresetBtns.forEach(b => {
                b.setAttribute('aria-pressed', String(b.getAttribute('data-angkor-preset') === key));
            });
            if (typeof scenePresetApplier === 'function') scenePresetApplier(key);
        }

        sunPresetBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                setSunAutoCycle(false);
                const key = btn.getAttribute('data-sun-preset');
                const preset = ANGKOR_SUN_PRESETS[key];
                if (preset) setSunHour(preset.hour, key, false);
            });
        });
        if (sunSliderEl) {
            sunSliderEl.addEventListener('input', () => {
                setSunAutoCycle(false);
                setSunHour(parseFloat(sunSliderEl.value), null, true);
            });
        }
        if (sunCycleBtn) {
            sunCycleBtn.addEventListener('click', () => setSunAutoCycle(!sunAutoCycle));
        }
        camPresetBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const key = btn.getAttribute('data-angkor-preset');
                selectAngkorCameraPreset(key);
            });
        });

        // Theme synchronization (works even without WebGL)
        let sceneThemeUpdater = null;
        function applyTheme(theme) {
            currentTheme = theme === 'dark' ? 'dark' : 'light';
            document.documentElement.dataset.theme = currentTheme;
            document.body.setAttribute('data-archive-theme', currentTheme);
            const tBtn = document.getElementById('angkorThemeToggleBtn');
            if (tBtn) {
                tBtn.setAttribute('aria-pressed', String(currentTheme === 'dark'));
                tBtn.textContent = currentTheme === 'dark' ? '☾ NIGHT ARCHIVE' : '☀ DAYLIGHT ARCHIVE';
            }
            try { localStorage.setItem('cmc-theme', currentTheme); } catch (_) {}
            setSunAutoCycle(false);
            const linkedKey = currentTheme === 'dark' ? 'night' : 'golden';
            setSunHour(ANGKOR_SUN_PRESETS[linkedKey].hour, linkedKey, false);
            if (typeof sceneThemeUpdater === 'function') sceneThemeUpdater(currentTheme);
        }

        const themeBtn = document.getElementById('angkorThemeToggleBtn');
        if (themeBtn) {
            themeBtn.addEventListener('click', () => applyTheme(currentTheme === 'dark' ? 'light' : 'dark'));
        }
        window.addEventListener('storage', (e) => {
            if (e && e.key === 'cmc-theme' && (e.newValue === 'dark' || e.newValue === 'light')) {
                applyTheme(e.newValue);
            }
        });
        applyTheme(currentTheme);

        // Close buttons wired before WebGL init so fallback cards/drawer close properly
        const closeCardBtn = document.getElementById('closeHotspotCardBtn');
        const closeDrawerBtn = document.getElementById('closeSideDrawerBtn');
        const infoDrawerBtn = document.getElementById('toggleInfoDrawerBtn');
        const exploreAreaBtn = document.getElementById('exploreAreaBtn');

        let focusOnItem = function (item, openDrawerAlso) {
            openCard(item, true, null);
            if (openDrawerAlso) populateSideDrawer(item);
        };
        let clearHighlight = function () {};

        if (closeCardBtn) {
            closeCardBtn.addEventListener('click', () => {
                lockedItem = null;
                hideCard();
                clearHighlight();
            });
        }
        if (closeDrawerBtn) {
            closeDrawerBtn.addEventListener('click', () => {
                sideDrawer.classList.add('hidden');
                if (infoDrawerBtn) infoDrawerBtn.setAttribute('aria-pressed', 'false');
            });
        }
        if (infoDrawerBtn) {
            infoDrawerBtn.addEventListener('click', () => {
                if (sideDrawer.classList.contains('hidden')) {
                    populateSideDrawer(lockedItem || activeCardItem || ANGKOR_HOTSPOTS[0]);
                } else {
                    sideDrawer.classList.add('hidden');
                    infoDrawerBtn.setAttribute('aria-pressed', 'false');
                }
            });
        }
        if (exploreAreaBtn) {
            exploreAreaBtn.addEventListener('click', () => {
                const target = activeCardItem || lockedItem || ANGKOR_HOTSPOTS[0];
                if (target.type === 'relief' || target.type === 'carving') {
                    focusOnItem(target, true);
                } else {
                    focusOnItem(target, true);
                }
            });
        }

        // Safely initialize Three.js WebGL renderer
        let renderer, scene, camera;
        let webglAvailable = false;
        try {
            if (typeof THREE === 'undefined') throw new Error('Three.js not loaded');
            renderer = new THREE.WebGLRenderer({
                canvas,
                antialias: !isMobile,
                alpha: true,
                powerPreference: 'high-performance'
            });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
            renderer.setSize(Math.max(1, shell.clientWidth), Math.max(1, shell.clientHeight));
            renderer.outputEncoding = THREE.sRGBEncoding;
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.0;
            renderer.shadowMap.enabled = !isMobile;
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            scene = new THREE.Scene();
            camera = new THREE.PerspectiveCamera(
                35,
                Math.max(1, shell.clientWidth) / Math.max(1, shell.clientHeight),
                0.08,
                160
            );
            webglAvailable = true;
            canvas.addEventListener('webglcontextlost', (event) => {
                event.preventDefault();
                if (fallbackPanel) fallbackPanel.classList.remove('hidden');
            });
        } catch (err) {
            webglAvailable = false;
        }

        if (!webglAvailable) {
            if (fallbackPanel) fallbackPanel.classList.remove('hidden');
            canvas.classList.add('hidden');
            if (lodReadout) lodReadout.textContent = '2D SCHEMATIC PLAN';
            return;
        }

        /* --------------------------------------------------------------------
         * 5. LIGHTING (WARM RAKING SUNLIGHT + SKY HEMISPHERE + SUBTLE CYAN RIM)
         * -------------------------------------------------------------------- */
        const hemiLight = new THREE.HemisphereLight(0xFFF9EE, 0x7A664F, 0.92);
        scene.add(hemiLight);

        // Raking directional sunlight reveals sandstone tier steps, balusters & relief depth
        const keySun = new THREE.DirectionalLight(0xFFE7C2, 1.55);
        keySun.position.set(13, 15, 16);
        keySun.castShadow = !isMobile;
        keySun.shadow.mapSize.set(2048, 2048);
        keySun.shadow.bias = -0.00045;
        keySun.shadow.camera.near = 2;
        keySun.shadow.camera.far = 52;
        const sd = 13.5;
        keySun.shadow.camera.left = -sd;
        keySun.shadow.camera.right = sd;
        keySun.shadow.camera.top = sd;
        keySun.shadow.camera.bottom = -sd;
        scene.add(keySun);

        const bounceFill = new THREE.DirectionalLight(0xE8D8BE, 0.42);
        bounceFill.position.set(-12, 7, 10);
        scene.add(bounceFill);

        const cyanRim = new THREE.DirectionalLight(0x29DDE3, 0.30);
        cyanRim.position.set(-11, 9, -13);
        scene.add(cyanRim);

        // Subtle local raking spotlight that activates during close LOD 2 relief inspection
        const reliefLight = new THREE.PointLight(0xFFF0D4, 0, 5.5, 1.6);
        scene.add(reliefLight);

        // Warm architectural floodlight on the 5 central quincunx towers at dusk / night
        const towerUplight = new THREE.PointLight(0xFFD699, 0.0, 22, 1.4);
        towerUplight.position.set(0, 5.4, 2.2);
        scene.add(towerUplight);

        // Visible 3D Solar Disc & Equinox Glow Halo tracing true East (-Z) -> Zenith -> West (+Z)
        const sunOrbMat = new THREE.MeshBasicMaterial({ color: 0xFFE3A8, transparent: true, opacity: 0.92, fog: false });
        const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(1.15, 20, 16), sunOrbMat);
        sunOrb.visible = false;
        scene.add(sunOrb);

        let sunHaloMat = null;
        let sunHalo = null;
        try {
            const hc = document.createElement('canvas');
            hc.width = 128; hc.height = 128;
            const hctx = hc.getContext('2d');
            if (hctx) {
                const grad = hctx.createRadialGradient(64, 64, 4, 64, 64, 64);
                grad.addColorStop(0.0, 'rgba(255, 244, 210, 0.95)');
                grad.addColorStop(0.28, 'rgba(255, 192, 112, 0.52)');
                grad.addColorStop(0.65, 'rgba(255, 138, 78, 0.16)');
                grad.addColorStop(1.0, 'rgba(255, 120, 64, 0.0)');
                hctx.fillStyle = grad;
                hctx.fillRect(0, 0, 128, 128);
                sunHaloMat = new THREE.SpriteMaterial({
                    map: new THREE.CanvasTexture(hc),
                    color: 0xFFE0B2,
                    transparent: true,
                    opacity: 0.0,
                    depthWrite: false,
                    blending: THREE.AdditiveBlending
                });
                sunHalo = new THREE.Sprite(sunHaloMat);
                sunHalo.scale.set(11.5, 11.5, 1);
                sunHalo.visible = false;
                scene.add(sunHalo);
            }
        } catch (_) {}

        const monumentModel = createAngkorWatMonumentModel({
            isMobile,
            includeMoat: true,
            includeOuterEnclosure: true,
            includeSubtleGrid: true,
            includeScanPlane: true,
            includeReliefs: true,
            includeDevatas: true,
            includeLod1: true,
            includeLod2: true
        });
        const {
            angkorRoot,
            waterBump,
            sandstoneMat,
            sandstoneWarmMat,
            lateriteMat,
            roofTileMat,
            carvedLintelMat,
            lawnEarthMat,
            moatWaterMat,
            archWireMat,
            archGoldWireMat,
            hoverWireMat,
            holoOverlayMat,
            scanPlaneMat,
            dimmableStoneMats,
            subtleGrid,
            scanPlane,
            lod1Group,
            lod2Group,
            sectorEdgeLines,
            sectorHoloMeshes,
            interactiveMeshes,
            reliefHitMeshes,
            reliefRegistry
        } = monumentModel;
        scene.add(angkorRoot);

        /* --------------------------------------------------------------------
         * 9. CAMERA STATE, 3-SCALE EXPLORATION & THEME LIGHTING ADAPTER
         * -------------------------------------------------------------------- */
        const DEFAULT_CAM = {
            theta: 0.52,
            phi: 1.09,
            radius: 17.6,
            target: new THREE.Vector3(0, 1.85, 0.35)
        };
        const camState = {
            theta: DEFAULT_CAM.theta,
            phi: DEFAULT_CAM.phi,
            radius: DEFAULT_CAM.radius,
            targetTheta: DEFAULT_CAM.theta,
            targetPhi: DEFAULT_CAM.phi,
            targetRadius: DEFAULT_CAM.radius,
            target: DEFAULT_CAM.target.clone(),
            desiredTarget: DEFAULT_CAM.target.clone()
        };

        function applyCamera() {
            const sinPhi = Math.sin(camState.phi);
            const x = camState.target.x + camState.radius * sinPhi * Math.sin(camState.theta);
            const y = Math.max(0.45, camState.target.y + camState.radius * Math.cos(camState.phi));
            const z = camState.target.z + camState.radius * sinPhi * Math.cos(camState.theta);
            camera.position.set(x, y, z);
            camera.lookAt(camState.target);
        }
        applyCamera();

        // Continuous Solar-Cycle Lighting Keyframes (East -Z sunrise -> Zenith -> West +Z sunset -> Night flood)
        const SOLAR_STOPS = [
            { h: 5.5,  sunCol: 0xFF8A5C, sunInt: 0.95, hemiSky: 0x6E5678, hemiGnd: 0x1E1A22, hemiInt: 0.46, fillCol: 0x7E6B8F, fillInt: 0.28, rimCol: 0xFFA26B, rimInt: 0.65, moatCol: 0x293242, lawnCol: 0x35312D, uplight: 0.85, orbCol: 0xFF9C66, orbOp: 0.72 },
            { h: 6.2,  sunCol: 0xFFB06E, sunInt: 1.48, hemiSky: 0xFFCFB3, hemiGnd: 0x4E3F38, hemiInt: 0.68, fillCol: 0xB898A8, fillInt: 0.36, rimCol: 0xFFD29B, rimInt: 0.72, moatCol: 0x5B6970, lawnCol: 0x6E6655, uplight: 0.42, orbCol: 0xFFC27A, orbOp: 0.96 },
            { h: 9.2,  sunCol: 0xFFE8C6, sunInt: 1.62, hemiSky: 0xF7F9FF, hemiGnd: 0x7A6C58, hemiInt: 0.90, fillCol: 0xDCE6EE, fillInt: 0.44, rimCol: 0x64C7CE, rimInt: 0.32, moatCol: 0x5A8D93, lawnCol: 0xABA98E, uplight: 0.0,  orbCol: 0xFFF3D4, orbOp: 0.75 },
            { h: 12.0, sunCol: 0xFFF6E8, sunInt: 1.72, hemiSky: 0xFFFFFF, hemiGnd: 0x86745E, hemiInt: 1.02, fillCol: 0xE6EEF2, fillInt: 0.50, rimCol: 0x3CC8D0, rimInt: 0.24, moatCol: 0x58959B, lawnCol: 0xBEB99D, uplight: 0.0,  orbCol: 0xFFFDF2, orbOp: 0.65 },
            { h: 15.5, sunCol: 0xFFE2B4, sunInt: 1.62, hemiSky: 0xFFF2DC, hemiGnd: 0x78624B, hemiInt: 0.88, fillCol: 0xE6D3B8, fillInt: 0.42, rimCol: 0x31C8CE, rimInt: 0.32, moatCol: 0x547F85, lawnCol: 0xA89C7F, uplight: 0.0,  orbCol: 0xFFE8B0, orbOp: 0.80 },
            { h: 17.25,sunCol: 0xFFAC5E, sunInt: 1.68, hemiSky: 0xFFCC99, hemiGnd: 0x543E2C, hemiInt: 0.74, fillCol: 0xC99872, fillInt: 0.38, rimCol: 0x2CD1D8, rimInt: 0.48, moatCol: 0x4E646B, lawnCol: 0x7E6B52, uplight: 0.32, orbCol: 0xFFB462, orbOp: 0.95 },
            { h: 18.6, sunCol: 0xD98B6C, sunInt: 0.92, hemiSky: 0x3C4B64, hemiGnd: 0x1A2024, hemiInt: 0.52, fillCol: 0x4E5D74, fillInt: 0.30, rimCol: 0x38D5DA, rimInt: 0.72, moatCol: 0x1D3B44, lawnCol: 0x2F3631, uplight: 1.05, orbCol: 0xFF8C54, orbOp: 0.25 },
            { h: 20.75,sunCol: 0xF0CFA0, sunInt: 1.28, hemiSky: 0x2B4D54, hemiGnd: 0x10181B, hemiInt: 0.56, fillCol: 0x3D6268, fillInt: 0.34, rimCol: 0x38D5DA, rimInt: 0.88, moatCol: 0x12383D, lawnCol: 0x1E2925, uplight: 1.45, orbCol: 0xF0CFA0, orbOp: 0.0 },
            { h: 21.5, sunCol: 0xD8C4A0, sunInt: 1.18, hemiSky: 0x213E46, hemiGnd: 0x0C1316, hemiInt: 0.50, fillCol: 0x32525A, fillInt: 0.32, rimCol: 0x38D5DA, rimInt: 0.92, moatCol: 0x0E2F34, lawnCol: 0x18221F, uplight: 1.55, orbCol: 0xD8C4A0, orbOp: 0.0 }
        ];
        const _scA = new THREE.Color();
        const _scB = new THREE.Color();
        function lerpColorHex(target, hexA, hexB, f) {
            _scA.setHex(hexA);
            _scB.setHex(hexB);
            target.copy(_scA).lerp(_scB, f);
        }

        function applySolarLighting(hour) {
            const h = THREE.MathUtils.clamp(hour, 5.5, 21.5);
            let a = SOLAR_STOPS[0], b = SOLAR_STOPS[SOLAR_STOPS.length - 1];
            for (let i = 0; i < SOLAR_STOPS.length - 1; i++) {
                if (h >= SOLAR_STOPS[i].h && h <= SOLAR_STOPS[i + 1].h) {
                    a = SOLAR_STOPS[i]; b = SOLAR_STOPS[i + 1]; break;
                }
            }
            const span = Math.max(0.001, b.h - a.h);
            const f = THREE.MathUtils.clamp((h - a.h) / span, 0, 1);

            lerpColorHex(keySun.color, a.sunCol, b.sunCol, f);
            keySun.intensity = THREE.MathUtils.lerp(a.sunInt, b.sunInt, f);
            lerpColorHex(hemiLight.color, a.hemiSky, b.hemiSky, f);
            lerpColorHex(hemiLight.groundColor, a.hemiGnd, b.hemiGnd, f);
            hemiLight.intensity = THREE.MathUtils.lerp(a.hemiInt, b.hemiInt, f);
            lerpColorHex(bounceFill.color, a.fillCol, b.fillCol, f);
            bounceFill.intensity = THREE.MathUtils.lerp(a.fillInt, b.fillInt, f);
            lerpColorHex(cyanRim.color, a.rimCol, b.rimCol, f);
            cyanRim.intensity = THREE.MathUtils.lerp(a.rimInt, b.rimInt, f);
            lerpColorHex(moatWaterMat.color, a.moatCol, b.moatCol, f);
            lerpColorHex(lawnEarthMat.color, a.lawnCol, b.lawnCol, f);
            towerUplight.intensity = THREE.MathUtils.lerp(a.uplight, b.uplight, f);

            // True East (-Z) to West (+Z) equinox solar arc (Angkor Wat faces West +Z!)
            const dayT = THREE.MathUtils.clamp((h - 5.7) / 12.6, 0, 1);
            if (h <= 18.6) {
                const elevAngle = dayT * Math.PI; // 0 = East horizon (-Z), PI/2 = Zenith, PI = West horizon (+Z)
                const arcR = 26;
                const sunZ = -Math.cos(elevAngle) * arcR;
                const sunY = Math.max(3.6, Math.sin(elevAngle) * 23.5 + 1.8);
                // Slight southern seasonal offset away from exact 06:12 equinox so midday relief shadows stay sculptural
                const equinoxFactor = Math.max(0, 1 - Math.abs(h - 6.2) / 1.8);
                const sunX = (1 - equinoxFactor) * Math.sin(elevAngle) * 9.5;
                keySun.position.set(sunX, sunY, sunZ);

                const orbOp = THREE.MathUtils.lerp(a.orbOp, b.orbOp, f);
                const orbDist = 42;
                const ox = (1 - equinoxFactor) * Math.sin(elevAngle) * 14.0;
                const oy = Math.max(2.6, Math.sin(elevAngle) * 32.0 + 3.4);
                const oz = -Math.cos(elevAngle) * orbDist;
                sunOrb.position.set(ox, oy, oz);
                sunOrb.visible = orbOp > 0.04;
                lerpColorHex(sunOrbMat.color, a.orbCol, b.orbCol, f);
                sunOrbMat.opacity = orbOp;
                if (sunHalo && sunHaloMat) {
                    sunHalo.position.set(ox, oy, oz);
                    sunHalo.visible = orbOp > 0.04;
                    sunHaloMat.color.copy(sunOrbMat.color);
                    sunHaloMat.opacity = orbOp * (0.55 + equinoxFactor * 0.4);
                    const s = 10.5 + equinoxFactor * 5.5;
                    sunHalo.scale.set(s, s, 1);
                }
            } else {
                // Soft moonlight key from elevated West-North-West so sandstone details remain crisp at night
                keySun.position.set(11, 15.5, 14);
                sunOrb.visible = false;
                if (sunHalo) sunHalo.visible = false;
            }
        }

        // Daylight Archive <-> Night Archive wireframe/grid accent sync
        sceneThemeUpdater = function (theme) {
            const dark = theme === 'dark';
            archWireMat.color.setHex(dark ? 0x38D5DA : 0x1D6E73);
            archGoldWireMat.color.setHex(dark ? 0xE5C170 : 0xB8872B);
            subtleGrid.material.opacity = dark ? 0.14 : 0.09;
            updateSolarBackdrop(sunHourTarget);
        };
        sceneThemeUpdater(currentTheme);
        applySolarLighting(sunHourCurrent);

        scenePresetApplier = function (key) {
            tourActive = false;
            if (tourBar) tourBar.classList.add('hidden');
            if (key === 'relief') {
                focusOnItem(ANGKOR_RELIEFS[0], false);
                return;
            }
            clearHighlight();
            lockedItem = null;
            hoveredItem = null;
            hideCard();
            if (key === 'hero') {
                camState.targetTheta = DEFAULT_CAM.theta;
                camState.targetPhi = DEFAULT_CAM.phi;
                camState.targetRadius = DEFAULT_CAM.radius;
                camState.desiredTarget.copy(DEFAULT_CAM.target);
            } else if (key === 'equinox') {
                // Frame the 5 lotus towers dead-center down the Western causeway looking East (-Z)
                camState.targetTheta = 0.0;
                camState.targetPhi = 1.40;
                camState.targetRadius = 17.6;
                camState.desiredTarget.set(0, 2.45, -0.55);
            } else if (key === 'aerial') {
                camState.targetTheta = 0.0;
                camState.targetPhi = 0.29;
                camState.targetRadius = 21.8;
                camState.desiredTarget.set(0, 0.35, 0.25);
            } else if (key === 'bakan') {
                camState.targetTheta = 0.48;
                camState.targetPhi = 1.18;
                camState.targetRadius = 9.2;
                camState.desiredTarget.set(0, 3.35, -0.55);
            } else if (key === 'causeway') {
                camState.targetTheta = 0.22;
                camState.targetPhi = 1.26;
                camState.targetRadius = 11.4;
                camState.desiredTarget.set(0, 1.15, 4.35);
            }
        };

        /* --------------------------------------------------------------------
         * 10. HIGHLIGHTING & RELIEF DISCOVERY FEEDBACK (REQUIREMENT 11)
         * -------------------------------------------------------------------- */
        let highlightedSectorKey = null;
        let focusedReliefId = null;
        let surroundingDimTarget = 1.0;
        let surroundingDim = 1.0;

        function setHighlightedSector(sectorKey) {
            highlightedSectorKey = sectorKey;
            Object.keys(sectorEdgeLines).forEach(k => {
                const active = k === sectorKey;
                sectorEdgeLines[k].forEach(l => {
                    l.material = active ? hoverWireMat : archWireMat;
                });
            });
            sectorHoloMeshes.forEach(({ key, mesh }) => {
                mesh.visible = isArchView || (key === sectorKey);
            });
        }

        function setHighlightedRelief(reliefId) {
            focusedReliefId = reliefId;
            surroundingDimTarget = reliefId ? 0.68 : 1.0; // slightly darken surrounding sandstone!
            reliefRegistry.forEach((entry, id) => {
                const active = id === reliefId;
                entry.cyanOutline.visible = active;
                entry.goldOutline.visible = active;
                const emissiveHex = active ? 0x9E7424 : 0x000000;
                const emissiveInt = active ? 0.24 : 0.0; // restrained gold highlight on carved forms
                entry.mat.emissive.setHex(emissiveHex);
                entry.mat.emissiveIntensity = emissiveInt;
                if (entry.plaqueMat) {
                    entry.plaqueMat.emissive.setHex(emissiveHex);
                    entry.plaqueMat.emissiveIntensity = emissiveInt;
                }
                if (active) {
                    const p = entry.item.worldPos;
                    const n = entry.item.normalDir || [0, 0, 1];
                    reliefLight.position.set(p[0] + n[0] * 1.1 + 0.55, p[1] + 0.65, p[2] + n[2] * 1.1 + 0.45);
                }
            });
        }

        clearHighlight = function () {
            setHighlightedSector(null);
            setHighlightedRelief(null);
        };

        focusOnItem = function (item, openDrawerAlso) {
            if (!item) return;
            lockedItem = item;
            if (item.cameraTarget) {
                camState.desiredTarget.set(item.cameraTarget[0], item.cameraTarget[1], item.cameraTarget[2]);
            }
            if (typeof item.cameraDist === 'number') camState.targetRadius = item.cameraDist;
            if (typeof item.cameraTheta === 'number') {
                // Shortest angular path around Y axis (no wild spinning!)
                let diff = item.cameraTheta - camState.targetTheta;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                camState.targetTheta += diff;
            }
            if (typeof item.cameraPhi === 'number') camState.targetPhi = item.cameraPhi;

            if (item.type === 'relief' || item.type === 'carving') {
                setHighlightedSector(null);
                setHighlightedRelief(item.id);
            } else {
                setHighlightedRelief(null);
                setHighlightedSector(item.highlightKey || null);
            }
            openCard(item, true, null);
            if (openDrawerAlso) populateSideDrawer(item);
        };

        function transitionToScale(scaleKey) {
            activeScale = scaleKey;
            document.querySelectorAll('.scale-view-btn').forEach(b => {
                const on = b.getAttribute('data-scale') === scaleKey;
                b.setAttribute('aria-pressed', String(on));
            });
            if (scaleKey === 'distant') {
                clearHighlight();
                lockedItem = null;
                hideCard();
                camState.targetTheta = DEFAULT_CAM.theta;
                camState.targetPhi = DEFAULT_CAM.phi;
                camState.targetRadius = 18.2;
                camState.desiredTarget.copy(DEFAULT_CAM.target);
            } else if (scaleKey === 'architectural') {
                camState.targetTheta = 0.56;
                camState.targetPhi = 1.08;
                camState.targetRadius = 10.6;
                camState.desiredTarget.set(0, 2.95, -0.35);
            } else if (scaleKey === 'detail') {
                // Smoothly focus featured Devata carving niche for immediate face/relief inspection
                focusOnItem(ANGKOR_CARVINGS[0], false);
            }
        }

        document.querySelectorAll('.scale-view-btn').forEach(btn => {
            btn.addEventListener('click', () => transitionToScale(btn.getAttribute('data-scale')));
        });

        /* --------------------------------------------------------------------
         * 11. PROJECTED 3D MARKERS (HOTSPOTS, HERITAGE 01–08, RELIEF DISCOVERY)
         * -------------------------------------------------------------------- */
        const hotspotEls = new Map();
        ANGKOR_HOTSPOTS.forEach(hs => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.setAttribute('aria-label', `Inspect ${hs.title}`);
            btn.className = 'pointer-events-auto group absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-8 h-8 rounded-full focus:outline-none transition-transform duration-200';
            btn.innerHTML =
                '<span class="hotspot-ring-pulse absolute inset-1 rounded-full border" style="border-color: var(--arch-cyan);"></span>' +
                '<span class="relative w-2.5 h-2.5 rounded-full border shadow-sm group-hover:scale-125 transition-transform" style="background: var(--arch-gold); border-color: #FFFDF8;"></span>';
            btn.addEventListener('mouseenter', () => {
                if (closeHoverTimer) { clearTimeout(closeHoverTimer); closeHoverTimer = null; }
                hoveredItem = hs;
                setHighlightedSector(hs.highlightKey);
                if (!lockedItem) {
                    const r = btn.getBoundingClientRect(), sr = shell.getBoundingClientRect();
                    openCard(hs, false, { x: r.left - sr.left + r.width * 0.5, y: r.top - sr.top + r.height * 0.5 });
                }
            });
            btn.addEventListener('mouseleave', () => {
                hoveredItem = null;
                closeHoverTimer = setTimeout(() => {
                    if (!lockedItem && !hoveredItem && !tourActive) {
                        hideCard();
                        clearHighlight();
                    }
                }, 200);
            });
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                focusOnItem(hs, false);
            });
            if (markersLayer) markersLayer.appendChild(btn);
            hotspotEls.set(hs.id, btn);
        });

        // Numbered archive markers (01–08) for optional "WHY ANGKOR MATTERS" mode (Requirement 14)
        const heritageEls = new Map();
        HERITAGE_MARKERS.forEach(hm => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.setAttribute('aria-label', `Why Angkor Matters ${hm.num}: ${hm.title}`);
            btn.className = 'heritage-num-marker pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-6 h-6 rounded-full text-[9px] font-extrabold tracking-tight transition-transform hover:scale-125 focus:outline-none';
            btn.textContent = hm.num;
            btn.addEventListener('mouseenter', () => {
                if (closeHoverTimer) { clearTimeout(closeHoverTimer); closeHoverTimer = null; }
                hoveredItem = hm;
                setHighlightedSector(hm.highlightKey);
                if (!lockedItem) {
                    const r = btn.getBoundingClientRect(), sr = shell.getBoundingClientRect();
                    openCard(hm, false, { x: r.left - sr.left + r.width * 0.5, y: r.top - sr.top + r.height * 0.5 });
                }
            });
            btn.addEventListener('mouseleave', () => {
                hoveredItem = null;
                closeHoverTimer = setTimeout(() => {
                    if (!lockedItem && !hoveredItem && !tourActive) {
                        hideCard();
                        clearHighlight();
                    }
                }, 200);
            });
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                focusOnItem(hm, true);
            });
            if (heritageLayer) heritageLayer.appendChild(btn);
            heritageEls.set(hm.id, btn);
        });

        // Subtle diamond micro-markers for Reliefs & Devata Carvings (revealed at medium/close distance!)
        const reliefMarkerItems = [...ANGKOR_RELIEFS, ...ANGKOR_CARVINGS];
        const reliefEls = new Map();
        reliefMarkerItems.forEach(item => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.setAttribute('aria-label', `Inspect ${item.title}`);
            btn.className = 'pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8px] font-bold tracking-[0.12em] uppercase archive-glass-card transition-transform hover:scale-110';
            btn.innerHTML = `<span class="w-1.5 h-1.5 rotate-45 inline-block" style="background: ${item.type === 'relief' ? 'var(--arch-cyan)' : 'var(--arch-gold)'};"></span><span>${item.type === 'relief' ? 'RELIEF' : 'DEVATA'}</span>`;
            btn.addEventListener('mouseenter', () => {
                if (closeHoverTimer) { clearTimeout(closeHoverTimer); closeHoverTimer = null; }
                hoveredItem = item;
                setHighlightedRelief(item.id);
                if (!lockedItem) {
                    const r = btn.getBoundingClientRect(), sr = shell.getBoundingClientRect();
                    openCard(item, false, { x: r.left - sr.left + r.width * 0.5, y: r.top - sr.top + r.height * 0.5 });
                }
            });
            btn.addEventListener('mouseleave', () => {
                hoveredItem = null;
                closeHoverTimer = setTimeout(() => {
                    if (!lockedItem && !hoveredItem && !tourActive) {
                        hideCard();
                        clearHighlight();
                    }
                }, 220);
            });
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                focusOnItem(item, false);
            });
            if (reliefLayer) reliefLayer.appendChild(btn);
            reliefEls.set(item.id, btn);
        });

        const tmpVec = new THREE.Vector3();
        function projectList(list, map, visibleCheck, w, h) {
            list.forEach(item => {
                const btn = map.get(item.id);
                if (!btn) return;
                if (!visibleCheck(item)) {
                    btn.style.display = 'none';
                    return;
                }
                const p = item.position3D || item.worldPos;
                tmpVec.set(p[0], p[1], p[2]).project(camera);
                const onScreen = tmpVec.z > -1 && tmpVec.z < 1;
                if (!onScreen) {
                    btn.style.display = 'none';
                    return;
                }
                const sx = (tmpVec.x * 0.5 + 0.5) * w;
                const sy = (-tmpVec.y * 0.5 + 0.5) * h;
                if (sx < 14 || sx > w - 14 || sy < 54 || sy > h - 38) {
                    btn.style.display = 'none';
                    return;
                }
                btn.style.display = 'flex';
                btn.style.left = `${sx.toFixed(1)}px`;
                btn.style.top = `${sy.toFixed(1)}px`;

                if ((lockedItem && lockedItem.id === item.id) || (hoveredItem && hoveredItem.id === item.id)) {
                    positionCardNearPoint({ x: sx, y: sy });
                }
            });
        }

        /* --------------------------------------------------------------------
         * 12. POINTER ORBIT, ZOOM, PAN, TOUCH PINCH & RELIEF RAYCASTING
         * -------------------------------------------------------------------- */
        const raycaster = new THREE.Raycaster();
        const pointerNDC = new THREE.Vector2();
        let dragMode = null;
        let lastX = 0, lastY = 0, downX = 0, downY = 0;
        let pinchDist = 0;

        canvas.addEventListener('pointerdown', (e) => {
            lastX = downX = e.clientX;
            lastY = downY = e.clientY;
            dragMode = (e.button === 2 || e.shiftKey) ? 'pan' : 'rotate';
        });

        window.addEventListener('pointermove', (e) => {
            const rect = canvas.getBoundingClientRect();
            if (!dragMode) {
                if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
                    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
                    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
                    raycaster.setFromCamera(pointerNDC, camera);

                    // Priority 1: Direct hover over narrative bas-relief panels & Devata niches!
                    const rHits = raycaster.intersectObjects(reliefHitMeshes, false);
                    if (rHits.length > 0 && rHits[0].distance < 15.5) {
                        const rItem = rHits[0].object.userData.itemRef;
                        if (rItem) {
                            canvas.style.cursor = 'pointer';
                            if (closeHoverTimer) { clearTimeout(closeHoverTimer); closeHoverTimer = null; }
                            if (!lockedItem && (!hoveredItem || hoveredItem.id !== rItem.id)) {
                                hoveredItem = rItem;
                                setHighlightedRelief(rItem.id);
                                const sr = shell.getBoundingClientRect();
                                openCard(rItem, false, { x: e.clientX - sr.left, y: e.clientY - sr.top });
                            }
                            return;
                        }
                    }

                    // Priority 2: Hover over temple sector massing
                    const hits = raycaster.intersectObjects(interactiveMeshes, false);
                    if (hits.length > 0 && hits[0].object.userData.sectorKey) {
                        canvas.style.cursor = 'pointer';
                        if (!lockedItem && !tourActive) {
                            setHighlightedRelief(null);
                            setHighlightedSector(hits[0].object.userData.sectorKey);
                        }
                        return;
                    }
                }
                canvas.style.cursor = 'grab';
                if (!lockedItem && !tourActive && !hoveredItem) {
                    clearHighlight();
                }
                return;
            }

            const dx = e.clientX - lastX;
            const dy = e.clientY - lastY;
            lastX = e.clientX;
            lastY = e.clientY;

            if (dragMode === 'rotate') {
                camState.targetTheta -= dx * 0.0062;
                camState.targetPhi = THREE.MathUtils.clamp(camState.targetPhi - dy * 0.0052, 0.24, 1.48);
            } else if (dragMode === 'pan') {
                const panFactor = camState.radius * 0.0014;
                const rightVec = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
                camState.desiredTarget.addScaledVector(rightVec, -dx * panFactor);
                camState.desiredTarget.y = THREE.MathUtils.clamp(camState.desiredTarget.y + dy * panFactor, 0.2, 6.2);
                camState.desiredTarget.x = THREE.MathUtils.clamp(camState.desiredTarget.x, -6.5, 6.5);
                camState.desiredTarget.z = THREE.MathUtils.clamp(camState.desiredTarget.z, -6.5, 9.5);
            }
        });

        window.addEventListener('pointerup', (e) => {
            if (dragMode === 'rotate' && Math.hypot(e.clientX - downX, e.clientY - downY) < 5) {
                // Short click on a bas-relief or Devata carving smoothly glides into close-up!
                const rect = canvas.getBoundingClientRect();
                if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
                    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
                    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
                    raycaster.setFromCamera(pointerNDC, camera);
                    const rHits = raycaster.intersectObjects(reliefHitMeshes, false);
                    if (rHits.length > 0 && rHits[0].object.userData.itemRef) {
                        focusOnItem(rHits[0].object.userData.itemRef, false);
                    }
                }
            }
            dragMode = null;
        });

        canvas.addEventListener('contextmenu', e => e.preventDefault());

        // Wide zoom range supports DISTANT (28) -> ARCHITECTURAL (10) -> close DETAIL carving view (1.75)!
        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const step = camState.targetRadius < 5 ? 0.0035 : 0.010;
            camState.targetRadius = THREE.MathUtils.clamp(camState.targetRadius + e.deltaY * step, 1.75, 29.0);
        }, { passive: false });

        canvas.addEventListener('dblclick', (e) => {
            const rect = canvas.getBoundingClientRect();
            pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(pointerNDC, camera);
            const rHits = raycaster.intersectObjects(reliefHitMeshes, false);
            if (rHits.length > 0 && rHits[0].object.userData.itemRef) {
                focusOnItem(rHits[0].object.userData.itemRef, true);
                return;
            }
            const hits = raycaster.intersectObjects(interactiveMeshes, false);
            if (hits.length > 0 && hits[0].object.userData.hotspotId) {
                const hs = ANGKOR_HOTSPOTS.find(h => h.id === hits[0].object.userData.hotspotId);
                if (hs) focusOnItem(hs, false);
            }
        });

        // Two-finger mobile pinch zoom & pan
        canvas.addEventListener('touchstart', (e) => {
            if (e.touches.length === 2) {
                dragMode = 'pan';
                pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
                lastX = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
                lastY = (e.touches[0].clientY + e.touches[1].clientY) * 0.5;
            }
        }, { passive: true });
        canvas.addEventListener('touchmove', (e) => {
            if (e.touches.length === 2) {
                const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
                if (pinchDist > 0) {
                    camState.targetRadius = THREE.MathUtils.clamp(camState.targetRadius + (pinchDist - d) * 0.024, 1.75, 29.0);
                }
                pinchDist = d;
                const mx = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
                const my = (e.touches[0].clientY + e.touches[1].clientY) * 0.5;
                const rv = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
                camState.desiredTarget.addScaledVector(rv, -(mx - lastX) * 0.008);
                camState.desiredTarget.y = THREE.MathUtils.clamp(camState.desiredTarget.y + (my - lastY) * 0.008, 0.2, 6.2);
                lastX = mx; lastY = my;
            }
        }, { passive: true });

        /* --------------------------------------------------------------------
         * 13. EXPLORER TOOLBAR BUTTONS & GUIDED TOUR
         * -------------------------------------------------------------------- */
        function resizeViewport() {
            const w = Math.max(1, shell.clientWidth);
            const h = Math.max(1, shell.clientHeight);
            renderer.setSize(w, h);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            if (lastAnchorPoint) positionCardNearPoint(lastAnchorPoint);
        }

        const exploreModeBtn = document.getElementById('exploreAngkorModeBtn');
        if (exploreModeBtn) {
            exploreModeBtn.addEventListener('click', () => {
                isExploreMode = !isExploreMode;
                shell.classList.toggle('angkor-stage-expanded', isExploreMode);
                exploreModeBtn.textContent = isExploreMode ? 'EXIT FULL STAGE' : 'EXPLORE ANGKOR →';
                if (isExploreMode) {
                    camState.targetRadius = 13.4;
                    shell.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
                }
                setTimeout(resizeViewport, 320);
            });
        }

        const resetBtn = document.getElementById('resetViewBtn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                tourActive = false;
                if (tourBar) tourBar.classList.add('hidden');
                lockedItem = null;
                hoveredItem = null;
                hideCard();
                clearHighlight();
                camState.targetTheta = DEFAULT_CAM.theta;
                camState.targetPhi = DEFAULT_CAM.phi;
                camState.targetRadius = isExploreMode ? 14.0 : DEFAULT_CAM.radius;
                camState.desiredTarget.copy(DEFAULT_CAM.target);
                activeCameraPreset = 'hero';
                camPresetBtns.forEach(b => b.setAttribute('aria-pressed', String(b.getAttribute('data-angkor-preset') === 'hero')));
            });
        }

        const hotspotsBtn = document.getElementById('toggleHotspotsBtn');
        if (hotspotsBtn) {
            hotspotsBtn.addEventListener('click', () => {
                showHotspots = !showHotspots;
                hotspotsBtn.setAttribute('aria-pressed', String(showHotspots));
            });
        }

        const archBtn = document.getElementById('architecturalViewBtn');
        if (archBtn) {
            archBtn.addEventListener('click', () => {
                isArchView = !isArchView;
                archBtn.setAttribute('aria-pressed', String(isArchView));
                scanPlane.visible = isArchView;
                sectorHoloMeshes.forEach(({ key, mesh }) => {
                    mesh.visible = isArchView || (key === highlightedSectorKey);
                });
            });
        }

        const heritageBtn = document.getElementById('whyAngkorMattersBtn');
        const heritageBanner = document.getElementById('whyAngkorBanner');
        if (heritageBtn) {
            heritageBtn.addEventListener('click', () => {
                showHeritageMode = !showHeritageMode;
                heritageBtn.setAttribute('aria-pressed', String(showHeritageMode));
                if (heritageBanner) heritageBanner.classList.toggle('hidden', !showHeritageMode);
                if (!showHeritageMode && lockedItem && lockedItem.num) {
                    lockedItem = null;
                    hideCard();
                    clearHighlight();
                }
            });
        }

        // Guided Tour (cycles cleanly through the 6 architectural hotspots + 2 featured relief/carving close-ups)
        const TOUR_STOPS = [
            ANGKOR_HOTSPOTS[0],
            ANGKOR_HOTSPOTS[1],
            ANGKOR_RELIEFS[0],     // Churning of the Ocean of Milk close-up
            ANGKOR_CARVINGS[0],    // Devata facial carving close-up
            ANGKOR_HOTSPOTS[4],
            ANGKOR_HOTSPOTS[3],
            ANGKOR_HOTSPOTS[2],
            ANGKOR_HOTSPOTS[5]
        ];

        function updateTourStep() {
            const stop = TOUR_STOPS[tourIndex];
            const counter = document.getElementById('tourCounter');
            if (counter) {
                counter.textContent = `${String(tourIndex + 1).padStart(2, '0')} / ${String(TOUR_STOPS.length).padStart(2, '0')}`;
            }
            focusOnItem(stop, false);
        }

        const startTourBtn = document.getElementById('startGuidedTourBtn');
        if (startTourBtn) {
            startTourBtn.addEventListener('click', () => {
                tourActive = true;
                tourIndex = 0;
                if (tourBar) tourBar.classList.remove('hidden');
                updateTourStep();
            });
        }
        const tourNext = document.getElementById('tourNextBtn');
        const tourPrev = document.getElementById('tourPrevBtn');
        const tourExit = document.getElementById('tourExitBtn');
        if (tourNext) tourNext.addEventListener('click', () => { tourIndex = (tourIndex + 1) % TOUR_STOPS.length; updateTourStep(); });
        if (tourPrev) tourPrev.addEventListener('click', () => { tourIndex = (tourIndex - 1 + TOUR_STOPS.length) % TOUR_STOPS.length; updateTourStep(); });
        if (tourExit) {
            tourExit.addEventListener('click', () => {
                tourActive = false;
                if (tourBar) tourBar.classList.add('hidden');
                lockedItem = null;
                hideCard();
                clearHighlight();
            });
        }

        // Support deep-link URL hashes (#why-angkor-matters, #relief-milk-ocean, #devata-tri-crest, etc.)
        function applyAngkorHash() {
            const hash = (window.location && window.location.hash ? window.location.hash.slice(1) : '').toLowerCase();
            if (hash === 'why-angkor-matters' && heritageBtn) {
                if (heritageBtn.getAttribute('aria-pressed') !== 'true') heritageBtn.click();
            } else if (hash) {
                const match = [...ANGKOR_HOTSPOTS, ...ANGKOR_RELIEFS, ...ANGKOR_CARVINGS, ...HERITAGE_MARKERS]
                    .find(x => x.id === hash);
                if (match) {
                    if (match.num && heritageBtn && heritageBtn.getAttribute('aria-pressed') !== 'true') heritageBtn.click();
                    setTimeout(() => focusOnItem(match, false), 150);
                }
            }
        }
        applyAngkorHash();
        window.addEventListener('hashchange', applyAngkorHash);

        window.addEventListener('keydown', (event) => {
            if (event.metaKey || event.ctrlKey || event.altKey) return;
            if (event.key === 'Escape') {
                if (sideDrawer && !sideDrawer.classList.contains('hidden')) {
                    sideDrawer.classList.add('hidden');
                    if (infoDrawerBtn) infoDrawerBtn.setAttribute('aria-pressed', 'false');
                }
                if (tourActive) {
                    tourActive = false;
                    if (tourBar) tourBar.classList.add('hidden');
                }
                lockedItem = null;
                hideCard();
                clearHighlight();
                return;
            }
            const tag = (event.target && event.target.tagName) || '';
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
            if (event.key === 'ArrowRight' && tourActive) {
                event.preventDefault();
                tourIndex = (tourIndex + 1) % TOUR_STOPS.length;
                updateTourStep();
            } else if (event.key === 'ArrowLeft' && tourActive) {
                event.preventDefault();
                tourIndex = (tourIndex - 1 + TOUR_STOPS.length) % TOUR_STOPS.length;
                updateTourStep();
            } else if (event.key === 'l' || event.key === 'L') {
                setSunAutoCycle(false);
                const nextIdx = (ANGKOR_SUN_ORDER.indexOf(activeSunPreset) + 1) % ANGKOR_SUN_ORDER.length;
                const nextKey = ANGKOR_SUN_ORDER[nextIdx];
                setSunHour(ANGKOR_SUN_PRESETS[nextKey].hour, nextKey, false);
            } else if (event.key === 'r' || event.key === 'R') {
                selectAngkorCameraPreset('hero');
            } else if (event.key >= '1' && event.key <= '6') {
                const pKey = ANGKOR_PRESET_ORDER[Number(event.key) - 1];
                if (pKey) selectAngkorCameraPreset(pKey);
            }
        });

        if (uxHints) {
            setTimeout(() => { uxHints.style.opacity = '0.32'; }, 7500);
        }
        window.addEventListener('resize', resizeViewport);

        /* --------------------------------------------------------------------
         * 14. ANIMATION LOOP — DAMPED CAMERA, 3-TIER LOD & DIGITAL ARCH SCAN
         * -------------------------------------------------------------------- */
        let archProgress = 0;
        let lastLodLabel = '';

        function animate() {
            requestAnimationFrame(animate);
            if (document.hidden) return;
            const t = performance.now() * 0.001;
            const damp = reducedMotion ? 1.0 : 0.078;

            // Smooth camera damping (never teleports!)
            camState.theta += (camState.targetTheta - camState.theta) * damp;
            camState.phi += (camState.targetPhi - camState.phi) * damp;
            camState.radius += (camState.targetRadius - camState.radius) * damp;
            camState.target.lerp(camState.desiredTarget, damp);
            applyCamera();

            // Smooth continuous Solar-Cycle lighting interpolation (+ optional gentle Auto-Cycle)
            if (sunAutoCycle && !reducedMotion) {
                const nextH = sunHourTarget + 0.018;
                setSunHour(nextH > 21.5 ? 5.5 : nextH, null, true);
            }
            sunHourCurrent += (sunHourTarget - sunHourCurrent) * (reducedMotion ? 1.0 : 0.075);
            applySolarLighting(sunHourCurrent);

            // Subtle relief-discovery darkening of surrounding sandstone
            surroundingDim += (surroundingDimTarget - surroundingDim) * (reducedMotion ? 1.0 : 0.10);
            for (let i = 0; i < dimmableStoneMats.length; i++) {
                const entry = dimmableStoneMats[i];
                entry.mat.color.copy(entry.base).multiplyScalar(surroundingDim);
            }
            reliefLight.intensity += ((focusedReliefId ? 0.85 : 0.0) - reliefLight.intensity) * 0.1;

            // Digital Archaeological Scan (ARCHITECTURAL VIEW)
            const targetArch = isArchView ? 1.0 : 0.0;
            archProgress += (targetArch - archProgress) * (reducedMotion ? 1.0 : 0.06);
            const wave = reducedMotion ? 0.5 : (0.5 + 0.5 * Math.sin(t * 0.9));
            const stoneOp = Math.max(0.30, 1.0 - archProgress * 0.64);
            sandstoneMat.opacity = stoneOp;
            sandstoneWarmMat.opacity = Math.max(0.36, 1.0 - archProgress * 0.58);
            lateriteMat.opacity = Math.max(0.44, 1.0 - archProgress * 0.48);
            roofTileMat.opacity = Math.max(0.26, 1.0 - archProgress * 0.68);
            carvedLintelMat.opacity = Math.max(0.42, 1.0 - archProgress * 0.52);

            archWireMat.opacity = 0.06 + archProgress * (0.62 + 0.16 * wave);
            archGoldWireMat.opacity = archProgress * 0.88;
            holoOverlayMat.opacity = isArchView ? (0.06 + 0.07 * wave) : 0.11;
            if (scanPlane.visible) {
                scanPlane.position.y = 0.35 + ((t * 0.85) % 6.2);
                scanPlaneMat.opacity = archProgress * (0.08 + 0.05 * wave);
            }

            // Gentle animated water ripples
            if (!reducedMotion) {
                waterBump.offset.x = t * 0.014;
                waterBump.offset.y = Math.sin(t * 0.25) * 0.04;
            }

            // === TRUE 3-TIER DISTANCE LOD ===
            const dist = camState.radius;
            const showLod1 = dist <= 16.5;
            const showLod2 = dist <= 8.4;
            lod1Group.visible = showLod1;
            lod2Group.visible = showLod2;

            // Progressively heighten stone bump depth at closer distance
            sandstoneMat.bumpScale = showLod2 ? 0.042 : (showLod1 ? 0.030 : 0.020);

            const lodLabel = showLod2
                ? 'LOD 2 • CARVED DETAIL'
                : showLod1
                    ? 'LOD 1 • ARCHITECTURE'
                    : 'LOD 0 • SILHOUETTE';
            if (lodLabel !== lastLodLabel) {
                lastLodLabel = lodLabel;
                if (lodReadout) lodReadout.textContent = lodLabel;
                const scaleNow = showLod2 ? 'detail' : (showLod1 ? 'architectural' : 'distant');
                if (scaleNow !== activeScale) {
                    activeScale = scaleNow;
                    document.querySelectorAll('.scale-view-btn').forEach(b => {
                        b.setAttribute('aria-pressed', String(b.getAttribute('data-scale') === scaleNow));
                    });
                }
            }

            // Rotate subtle compass indicator (+Z = West in world space)
            if (compassNeedle) {
                const deg = (camState.theta * 180) / Math.PI;
                compassNeedle.style.transform = `rotate(${deg.toFixed(1)}deg)`;
            }

            // Project 3D markers
            const w = shell.clientWidth;
            const h = shell.clientHeight;
            projectList(ANGKOR_HOTSPOTS, hotspotEls, () => showHotspots && !showHeritageMode, w, h);
            projectList(HERITAGE_MARKERS, heritageEls, () => showHeritageMode, w, h);
            projectList(reliefMarkerItems, reliefEls, (item) => {
                if (!showHotspots || showHeritageMode) return false;
                return item.type === 'relief' ? dist <= 13.8 : dist <= 10.5;
            }, w, h);

            renderer.render(scene, camera);
        }

        animate();
    }

    // Export for tests & page boot
    global.ANGKOR_ARCHIVE_DATA = {
        hotspots: ANGKOR_HOTSPOTS,
        reliefs: ANGKOR_RELIEFS,
        carvings: ANGKOR_CARVINGS,
        heritageMarkers: HERITAGE_MARKERS
    };
    global.createAngkorWatMonumentModel = createAngkorWatMonumentModel;
    global.initAngkorWatExplorer = initAngkorWatExplorer;

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initAngkorWatExplorer);
        } else {
            initAngkorWatExplorer();
        }
    }
})(typeof window !== 'undefined' ? window : globalThis);
