            // =================================================================
            // 10. OPTICAL MICROSCOPE VIEWPORT — Phase 2C-1
            // -----------------------------------------------------------------
            // Realistic eyepiece simulation for the existing compound microscope:
            //  • deterministic procedural Elodea leaf specimen (cell walls,
            //    membranes, cytoplasm, vacuoles, nuclei, chloroplasts, stoma)
            //  • magnification-correct field of view (FN 20 eyepiece)
            //  • coarse + fine focus with true defocus blur and specimen tilt
            //  • stage travel (drag or arrow keys), LED illumination + brightness
            //  • tap-to-identify structures, snapshots, guided observation tasks
            // Public API names are unchanged (openMicroscope, closeMicroscope,
            // setMicroscopeMag, updateMicroscopeFocus, drawMicroscopeSpecimen).
            // =================================================================
            const MICRO_FOV_UM = { 40: 5000, 100: 2000, 400: 500 };
            const MICRO_DOF_UM = { 40: 26, 100: 7, 400: 1.8 };
            const MICRO_TILT_UM = 5;
            const MICRO_Z_LIMIT_UM = 80;
            const MICRO_STAGE_LIMIT_X_UM = 1900;
            const MICRO_STAGE_LIMIT_Y_UM = 1500;
            const MICRO_BLUR_MAX_PX = 20;

            // ESL-friendly structure descriptions. minMag = lowest magnification
            // at which the structure is resolvable enough to identify.
            const MICRO_STRUCTURE_INFO = {
                cell_wall: { name: 'Cell Wall', minMag: 40, desc: 'The stiff outer wall of the cell. It is made of cellulose and keeps the plant cell strong and box-shaped.' },
                cell_membrane: { name: 'Cell Membrane', minMag: 400, desc: 'A very thin skin just inside the wall. It decides what goes in and out of the cell.' },
                cytoplasm: { name: 'Cytoplasm', minMag: 100, desc: 'The clear jelly inside the cell. Organelles float in it and travel around it.' },
                central_vacuole: { name: 'Central Vacuole', minMag: 100, desc: 'A big bag of water in the middle of the cell. It stores water and keeps the cell firm.' },
                nucleus: { name: 'Nucleus', minMag: 100, desc: 'The control center of the cell. It stores the DNA and sends instructions to the cell.' },
                nucleolus: { name: 'Nucleolus', minMag: 400, desc: 'A dark round spot inside the nucleus. The cell builds its ribosomes here.' },
                chloroplast: { name: 'Chloroplast', minMag: 100, desc: 'A green oval organelle. It catches light to make sugar for the plant (photosynthesis).' },
                granum: { name: 'Granum Stacks', minMag: 400, desc: 'Dark stripes inside a chloroplast. These stacks hold the green chlorophyll.' },
                granule: { name: 'Cytoplasmic Granule', minMag: 400, desc: 'A tiny particle drifting in the cytoplasm — a vesicle or a small mitochondrion.' },
                guard_cell: { name: 'Guard Cell', minMag: 100, desc: 'A kidney-shaped cell around a stoma. Two guard cells open and close the little pore.' },
                stoma: { name: 'Stoma (Pore)', minMag: 100, desc: 'A tiny hole in the leaf skin. The plant breathes in carbon dioxide and releases oxygen and water vapor here.' },
                leaf_edge: { name: 'Leaf Margin', minMag: 40, desc: 'The edge of the Elodea leaf. The leaf is only a few cells thick, so light passes through it easily.' },
                glass: { name: 'Glass Slide', minMag: 40, desc: 'You are looking past the leaf at the empty glass slide. Move the slide back toward the leaf!' }
            };

            const MICRO_TASK_DEFS = [
                { id: 'focus_low', label: 'Focus a clear image at 40x.' },
                { id: 'move_slide', label: 'Move the slide — find the leaf edge or the stoma.' },
                { id: 'identify_chloroplast', label: 'Tap a green chloroplast and identify it.' },
                { id: 'identify_nucleus', label: 'Tap a nucleus and identify it (try 100x).' },
                { id: 'compare_mags', label: 'Use all three objectives: 40x, 100x, 400x.' },
                { id: 'snapshot', label: 'Take one snapshot into the Experiment Journal.' }
            ];

            // Renderer-internal state (buffers, transitions). User progress lives
            // in `state` so exiting the eyepiece never loses it.
            const micro = {
                specimen: false, cells: null, leaf: null, stoma: null,
                size: 448, buf: null, bufCtx: null, tmp: null, tmpCtx: null,
                filterOK: true,
                lastDraw: 0, lastHud: 0,
                blurPx: 0, fovUm: MICRO_FOV_UM[40],
                lastFineVal: 0, bound: false,
                lastIdentified: null
            };

            function microRng(seed) {
                let a = seed >>> 0;
                return function () {
                    a |= 0; a = (a + 0x6D2B79F5) | 0;
                    let t = Math.imul(a ^ (a >>> 15), 1 | a);
                    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
                    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
                };
            }

            function microClamp(v, lo, hi) {
                return v < lo ? lo : (v > hi ? hi : v);
            }

            function microFmtUm(v) {
                return Math.abs(v) >= 1000 ? (v / 1000).toFixed(1) + ' mm' : Math.round(v) + ' µm';
            }

            function microFmtSignedMm(v) {
                const mm = v / 1000;
                return (mm >= 0 ? '+' : '−') + Math.abs(mm).toFixed(3) + ' mm';
            }

            // Specimen surface height (µm): the wet-mount leaf is slightly tilted,
            // so at 400x one side of the field goes subtly out of focus first.
            function microSurfaceZUm(wx, wy) {
                return -(wx / 2600) * MICRO_TILT_UM + (wy / 1900) * MICRO_TILT_UM * 0.6;
            }

            function buildMicroSpecimen() {
                const rng = microRng(0x2C11C1);
                const leaf = { x: -1300, y: -950, w: 2600, h: 1900 };
                const cellW = 150, cellH = 62;
                const cols = Math.floor(leaf.w / cellW);
                const rows = Math.floor(leaf.h / cellH);
                const cells = [];
                for (let r = 0; r < rows; r++) {
                    for (let c = 0; c < cols; c++) {
                        const cx = leaf.x + (c + 0.5) * cellW + (rng() - 0.5) * 16;
                        const cy = leaf.y + (r + 0.5) * cellH + (rng() - 0.5) * 9;
                        const w = cellW * (0.84 + rng() * 0.26);
                        const h = cellH * (0.8 + rng() * 0.3);
                        const isEdge = c === 0 || c === cols - 1 || r === 0 || r === rows - 1;
                        const hasNucleus = !isEdge && rng() < 0.8;
                        const nucleus = hasNucleus ? {
                            ox: (rng() - 0.5) * w * 0.42,
                            oy: h * (rng() < 0.5 ? -0.27 : 0.27),
                            r: 7.5 + rng() * 3.5,
                            nuR: 2.4 + rng() * 1.3,
                            phase: rng() * 6.283,
                            speed: 0.25 + rng() * 0.2
                        } : null;
                        // Chloroplasts ride an elliptical streaming path hugging the
                        // vacuole (cyclosis). Edge cells carry fewer chloroplasts.
                        const chloros = [];
                        const nChloro = isEdge ? Math.round(3 + rng() * 4) : Math.round(10 + rng() * 12);
                        for (let i = 0; i < nChloro; i++) {
                            chloros.push({
                                a0: rng() * 6.283,
                                speed: (0.055 + rng() * 0.075) * (rng() < 0.5 ? 1 : -1),
                                rx: w * (0.31 + rng() * 0.1),
                                ry: h * (0.25 + rng() * 0.09),
                                len: 4.6 + rng() * 2.4,
                                wid: 2.5 + rng() * 1.1,
                                rot: (rng() - 0.5) * 0.7,
                                ph: rng() * 6.283
                            });
                        }
                        const granules = [];
                        const nGran = Math.round(6 + rng() * 8);
                        for (let i = 0; i < nGran; i++) {
                            granules.push({ ox: (rng() - 0.5) * w * 0.5, oy: (rng() - 0.5) * h * 0.48, r: 0.9 + rng() * 0.9, ph: rng() * 6.283 });
                        }
                        cells.push({
                            cx, cy, w, h, isEdge, nucleus, chloros, granules,
                            tint: 0.35 + rng() * 0.3,
                            zOff: (rng() - 0.5) * 4
                        });
                    }
                }
                micro.leaf = leaf;
                micro.cells = cells;
                micro.stoma = { cx: leaf.x + leaf.w * 0.52, cy: leaf.y + leaf.h * 0.34, angle: 0.5, len: 34, wid: 16 };
                micro.specimen = true;
            }

            function microEnsureCanvas() {
                const canvas = document.getElementById('microscope-canvas');
                if (!canvas) return false;
                if (canvas.width !== micro.size) canvas.width = canvas.height = micro.size;
                if (!micro.buf) {
                    micro.buf = document.createElement('canvas');
                    micro.buf.width = micro.size; micro.buf.height = micro.size;
                    micro.bufCtx = micro.buf.getContext('2d');
                    micro.tmp = document.createElement('canvas');
                    micro.tmp.width = micro.size; micro.tmp.height = micro.size;
                    micro.tmpCtx = micro.tmp.getContext('2d');
                    micro.filterOK = typeof micro.bufCtx.filter === 'string';
                }
                if (!micro.specimen) buildMicroSpecimen();
                return true;
            }

            function microRoundRectPath(ctx, x, y, w, h, r) {
                r = Math.min(r, w / 2 - 0.5, h / 2 - 0.5);
                ctx.beginPath();
                ctx.moveTo(x + r, y);
                ctx.lineTo(x + w - r, y);
                ctx.quadraticCurveTo(x + w, y, x + w, y + r);
                ctx.lineTo(x + w, y + h - r);
                ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
                ctx.lineTo(x + r, y + h);
                ctx.quadraticCurveTo(x, y + h, x, y + h - r);
                ctx.lineTo(x, y + r);
                ctx.quadraticCurveTo(x, y, x + r, y);
                ctx.closePath();
            }

            // Level of detail rises with magnification: 40x shows the tissue
            // mosaic, 100x resolves nuclei and chloroplasts, 400x resolves the
            // membrane line, grana stacks and Brownian granules.
            function microCellLod(longPx) {
                if (longPx >= 60) return 3;
                if (longPx >= 30) return 2;
                if (longPx >= 12) return 1;
                return 0;
            }

            function microDrawLeafBase(R) {
                const { ctx, pxPerUm, viewCx, viewCy, size } = R;
                const leaf = micro.leaf;
                const lx = (leaf.x - viewCx) * pxPerUm + size / 2;
                const ly = (leaf.y - viewCy) * pxPerUm + size / 2;
                const lw = leaf.w * pxPerUm, lh = leaf.h * pxPerUm;
                ctx.fillStyle = 'rgba(199, 233, 198, 0.92)';
                ctx.fillRect(lx, ly, lw, lh);
                // leaf margin: dark outline + inner second-layer hint
                ctx.strokeStyle = 'rgba(27, 94, 32, 0.9)';
                ctx.lineWidth = Math.max(1, 3.2 * pxPerUm);
                ctx.strokeRect(lx, ly, lw, lh);
                ctx.strokeStyle = 'rgba(27, 94, 32, 0.35)';
                ctx.lineWidth = Math.max(0.6, 1.6 * pxPerUm);
                ctx.strokeRect(lx + 7 * pxPerUm, ly + 7 * pxPerUm, lw - 14 * pxPerUm, lh - 14 * pxPerUm);
            }

            function microDrawCell(R, cell) {
                const { ctx, pxPerUm, viewCx, viewCy, size, t } = R;
                const sx = (cell.cx - viewCx) * pxPerUm + size / 2;
                const sy = (cell.cy - viewCy) * pxPerUm + size / 2;
                const wPx = cell.w * pxPerUm, hPx = cell.h * pxPerUm;
                if (sx + wPx < 0 || sx - wPx > size || sy + hPx < 0 || sy - hPx > size) return;
                const lod = microCellLod(Math.max(wPx, hPx));
                const x = sx - wPx / 2, y = sy - hPx / 2;
                // cytoplasm fill
                ctx.fillStyle = 'rgba(196, 232, 190, ' + cell.tint.toFixed(2) + ')';
                microRoundRectPath(ctx, x, y, wPx, hPx, Math.min(wPx, hPx) * 0.14);
                ctx.fill();
                // central vacuole
                if (lod >= 1) {
                    ctx.fillStyle = 'rgba(228, 245, 228, 0.5)';
                    microRoundRectPath(ctx, x + wPx * 0.21, y + hPx * 0.2, wPx * 0.58, hPx * 0.6, Math.min(wPx, hPx) * 0.1);
                    ctx.fill();
                }
                // nucleus (slow wobble) + nucleolus
                if (lod >= 1 && cell.nucleus) {
                    const nx = sx + (cell.nucleus.ox + Math.sin(t * cell.nucleus.speed + cell.nucleus.phase) * 0.9) * pxPerUm;
                    const ny = sy + (cell.nucleus.oy + Math.cos(t * cell.nucleus.speed * 0.8 + cell.nucleus.phase) * 0.6) * pxPerUm;
                    const nPx = Math.max(1, cell.nucleus.r * pxPerUm);
                    ctx.fillStyle = 'rgba(104, 78, 132, 0.55)';
                    ctx.beginPath();
                    ctx.arc(nx, ny, nPx, 0, 6.283);
                    ctx.fill();
                    if (lod >= 2) {
                        ctx.fillStyle = 'rgba(60, 42, 84, 0.75)';
                        ctx.beginPath();
                        ctx.arc(nx + nPx * 0.2, ny - nPx * 0.15, Math.max(0.8, cell.nucleus.nuR * pxPerUm), 0, 6.283);
                        ctx.fill();
                    }
                }
                // chloroplasts streaming around the vacuole
                if (lod >= 2) {
                    const cpLen = Math.max(1.6, 5.8 * pxPerUm);
                    const cpWid = Math.max(1.0, 3.0 * pxPerUm);
                    ctx.fillStyle = 'rgba(22, 101, 52, 0.88)';
                    for (let i = 0; i < cell.chloros.length; i++) {
                        const ch = cell.chloros[i];
                        const a = ch.a0 + ch.speed * t;
                        const cxp = sx + (ch.rx * Math.cos(a) + Math.sin(t * 2 + ch.ph) * 0.6) * pxPerUm;
                        const cyp = sy + (ch.ry * Math.sin(a) + Math.cos(t * 1.6 + ch.ph) * 0.4) * pxPerUm;
                        const tang = Math.atan2(ch.ry * Math.cos(a), -ch.rx * Math.sin(a)) + ch.rot;
                        ctx.save();
                        ctx.translate(cxp, cyp);
                        ctx.rotate(tang);
                        ctx.beginPath();
                        ctx.ellipse(0, 0, cpLen * (ch.len / 5.8), cpWid * (ch.wid / 3.0), 0, 0, 6.283);
                        ctx.fill();
                        if (lod >= 3 && cpLen > 7) {
                            // granum stripes at 400x
                            ctx.fillStyle = 'rgba(15, 61, 30, 0.8)';
                            ctx.beginPath();
                            ctx.ellipse(-cpLen * 0.22, 0, cpLen * 0.22, cpWid * 0.55, 0, 0, 6.283);
                            ctx.fill();
                            ctx.beginPath();
                            ctx.ellipse(cpLen * 0.18, 0, cpLen * 0.2, cpWid * 0.5, 0, 0, 6.283);
                            ctx.fill();
                            ctx.fillStyle = 'rgba(22, 101, 52, 0.88)';
                        }
                        ctx.restore();
                    }
                }
                // granules with Brownian jitter
                if (lod >= 3) {
                    ctx.fillStyle = 'rgba(70, 60, 50, 0.45)';
                    for (let i = 0; i < cell.granules.length; i++) {
                        const g = cell.granules[i];
                        const gx = sx + (g.ox + (Math.sin(t * 1.3 + g.ph) + Math.sin(t * 2.7 + g.ph * 1.7)) * 0.6) * pxPerUm;
                        const gy = sy + (g.oy + (Math.cos(t * 1.7 + g.ph) + Math.sin(t * 3.1 + g.ph * 2.3)) * 0.5) * pxPerUm;
                        ctx.beginPath();
                        ctx.arc(gx, gy, Math.max(0.6, g.r * pxPerUm), 0, 6.283);
                        ctx.fill();
                    }
                }
                // cell wall
                ctx.strokeStyle = 'rgba(27, 94, 32, 0.95)';
                ctx.lineWidth = Math.max(0.8, 2.4 * pxPerUm);
                microRoundRectPath(ctx, x, y, wPx, hPx, Math.min(wPx, hPx) * 0.14);
                ctx.stroke();
                // plasma membrane line just inside the wall (resolvable at 400x)
                if (lod >= 3) {
                    ctx.strokeStyle = 'rgba(46, 84, 48, 0.5)';
                    ctx.lineWidth = Math.max(0.5, 0.9 * pxPerUm);
                    microRoundRectPath(ctx, x + 1.6 * pxPerUm, y + 1.6 * pxPerUm, wPx - 3.2 * pxPerUm, hPx - 3.2 * pxPerUm, Math.min(wPx, hPx) * 0.12);
                    ctx.stroke();
                }
            }

            function microDrawStoma(R) {
                const { ctx, pxPerUm, viewCx, viewCy, size, t } = R;
                const st = micro.stoma;
                const stPx = st.len * pxPerUm;
                if (stPx < 4) return;
                const sx = (st.cx - viewCx) * pxPerUm + size / 2;
                const sy = (st.cy - viewCy) * pxPerUm + size / 2;
                if (sx < -60 || sx > size + 60 || sy < -60 || sy > size + 60) return;
                const lenPx = Math.max(3, st.len * pxPerUm);
                const widPx = Math.max(1.6, st.wid * pxPerUm);
                ctx.save();
                ctx.translate(sx, sy);
                ctx.rotate(st.angle);
                // pore
                ctx.fillStyle = 'rgba(10, 31, 14, 0.85)';
                ctx.beginPath();
                ctx.ellipse(0, 0, lenPx * 0.16, widPx * 0.42, 0, 0, 6.283);
                ctx.fill();
                // two kidney guard cells
                ctx.fillStyle = 'rgba(42, 118, 60, 0.85)';
                for (let side = -1; side <= 1; side += 2) {
                    ctx.beginPath();
                    ctx.ellipse(0, side * widPx * 0.55, lenPx * 0.42, widPx * 0.42, 0, 0, 6.283);
                    ctx.fill();
                }
                // dense guard-cell chloroplasts
                ctx.fillStyle = 'rgba(22, 101, 52, 0.95)';
                for (let side = -1; side <= 1; side += 2) {
                    for (let i = 0; i < 5; i++) {
                        const ga = (i / 5) * 6.283 + t * 0.1 * side;
                        const gx = Math.cos(ga) * lenPx * 0.26;
                        const gy = side * widPx * 0.55 + Math.sin(ga) * widPx * 0.24;
                        ctx.beginPath();
                        ctx.arc(gx, gy, Math.max(0.8, 1.7 * pxPerUm), 0, 6.283);
                        ctx.fill();
                    }
                }
                ctx.restore();
            }

            function microApplyIllumination(ctx, size) {
                const illum = state.microIllumination / 100;
                const bright = (state.microBrightness || 0) / 40;
                if (illum < 0.5) {
                    ctx.fillStyle = 'rgba(4, 10, 8, ' + ((0.5 - illum) * 1.15).toFixed(3) + ')';
                    ctx.fillRect(0, 0, size, size);
                }
                if (illum < 0.34) {
                    // shot noise when the lamp is nearly off
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
                    for (let i = 0; i < 90; i++) {
                        ctx.fillRect(Math.random() * size, Math.random() * size, 1.2, 1.2);
                    }
                }
                if (illum > 0.86) {
                    ctx.fillStyle = 'rgba(255, 255, 250, ' + ((illum - 0.86) * 1.6).toFixed(3) + ')';
                    ctx.fillRect(0, 0, size, size);
                }
                if (bright > 0) {
                    ctx.fillStyle = 'rgba(255, 255, 245, ' + (bright * 0.3).toFixed(3) + ')';
                    ctx.fillRect(0, 0, size, size);
                } else if (bright < 0) {
                    ctx.fillStyle = 'rgba(0, 0, 0, ' + (-bright * 0.34).toFixed(3) + ')';
                    ctx.fillRect(0, 0, size, size);
                }
            }

            function microDrawVignette(ctx, size) {
                const R = size / 2;
                const grad = ctx.createRadialGradient(R, R, R * 0.55, R, R, R);
                grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
                grad.addColorStop(0.72, 'rgba(0, 0, 0, 0.12)');
                grad.addColorStop(0.9, 'rgba(0, 0, 0, 0.42)');
                grad.addColorStop(1, 'rgba(0, 0, 0, 0.92)');
                ctx.fillStyle = grad;
                ctx.fillRect(0, 0, size, size);
                ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.arc(R, R, R - 2.5, 0, 6.283);
                ctx.stroke();
            }

            function microDrawScaleBar(ctx, size, pxPerUm) {
                // pick a round number close to a quarter of the field width
                const raw = micro.fovUm / 4;
                const steps = [10, 25, 50, 100, 250, 500, 1000, 2500];
                let barUm = steps[steps.length - 1];
                for (let i = 0; i < steps.length; i++) {
                    if (steps[i] >= raw) { barUm = steps[i]; break; }
                }
                const barPx = barUm * pxPerUm;
                const bx = size / 2 - barPx / 2;
                const by = size * 0.88;
                ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
                ctx.fillRect(bx - 8, by - 16, barPx + 16, 26);
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(bx, by);
                ctx.lineTo(bx + barPx, by);
                ctx.moveTo(bx, by - 4);
                ctx.lineTo(bx, by + 4);
                ctx.moveTo(bx + barPx, by - 4);
                ctx.lineTo(bx + barPx, by + 4);
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.font = '600 11px monospace';
                ctx.textAlign = 'center';
                ctx.fillText(microFmtUm(barUm), size / 2, by - 6);
                return barUm;
            }
