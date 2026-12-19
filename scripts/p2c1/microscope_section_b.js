
            function drawMicroscopeSpecimen() {
                if (!state.microscopeOpen) return;
                if (!microEnsureCanvas()) return;
                const now = performance.now();
                if (micro.lastDraw && now - micro.lastDraw < 31) return; // cap eyepiece at ~30 FPS
                const dtMs = micro.lastDraw ? Math.min(120, now - micro.lastDraw) : 16;
                micro.lastDraw = now;
                const dt = dtMs / 1000;
                const t = now * 0.001;
                const size = micro.size;
                const canvas = document.getElementById('microscope-canvas');
                const ctx = canvas.getContext('2d');

                // Smooth transitions: objective "zoom" toward the new field of
                // view and a rack-focus feel for the blur radius.
                const targetFov = MICRO_FOV_UM[state.microMag] || 5000;
                micro.fovUm += (targetFov - micro.fovUm) * Math.min(1, dt * 9);
                const pxPerUm = size / micro.fovUm;
                const defocusUm = state.microFocus - microSurfaceZUm(state.microStageX, state.microStageY);
                const targetBlur = Math.min(MICRO_BLUR_MAX_PX, Math.abs(defocusUm) * pxPerUm * 1.15);
                micro.blurPx += (targetBlur - micro.blurPx) * Math.min(1, dt * 7);

                const dof = MICRO_DOF_UM[state.microMag] || 26;
                const focusRatio = Math.abs(defocusUm) / dof;
                const sharp = focusRatio < 0.3;
                if (sharp && state.microMag === 40) completeMicroTask('focus_low');

                // 1. Render the specimen into the offscreen buffer.
                const R = { ctx: micro.bufCtx, pxPerUm, viewCx: state.microStageX, viewCy: state.microStageY, size, t, dt };
                const bctx = micro.bufCtx;
                bctx.setTransform(1, 0, 0, 1, 0, 0);
                bctx.fillStyle = '#dfe7ea'; // empty glass slide around the leaf
                bctx.fillRect(0, 0, size, size);
                microDrawLeafBase(R);
                for (let i = 0; i < micro.cells.length; i++) microDrawCell(R, micro.cells[i]);
                microDrawStoma(R);

                // 2. Composite into the visible eyepiece canvas.
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.fillStyle = '#000000';
                ctx.fillRect(0, 0, size, size);
                ctx.save();
                ctx.beginPath();
                ctx.arc(size / 2, size / 2, size / 2 - 1, 0, 6.283);
                ctx.clip();
                if (micro.blurPx < 0.5) {
                    ctx.drawImage(micro.buf, 0, 0);
                } else if (micro.filterOK) {
                    ctx.filter = 'blur(' + micro.blurPx.toFixed(1) + 'px)';
                    ctx.drawImage(micro.buf, 0, 0);
                    ctx.filter = 'none';
                } else {
                    // Fallback for browsers without canvas filter support:
                    // downscale then upscale to soften the image.
                    const f = Math.max(0.12, 1 - micro.blurPx / 26);
                    const tw = Math.max(16, Math.round(size * f));
                    if (micro.tmp.width !== tw) { micro.tmp.width = tw; micro.tmp.height = tw; }
                    micro.tmpCtx.imageSmoothingEnabled = true;
                    micro.tmpCtx.drawImage(micro.buf, 0, 0, tw, tw);
                    ctx.imageSmoothingEnabled = true;
                    ctx.drawImage(micro.tmp, 0, 0, size, size);
                }
                microApplyIllumination(ctx, size);
                microDrawVignette(ctx, size);
                microDrawScaleBar(ctx, size, pxPerUm);
                ctx.restore();

                // 3. Throttled HUD text updates.
                if (now - micro.lastHud > 240) {
                    micro.lastHud = now;
                    microUpdateFocusStatus(focusRatio, sharp);
                }
            }

            function microUpdateFocusStatus(focusRatio, sharp) {
                const statusEl = document.getElementById('focus-status');
                if (!statusEl) return;
                let text, cls;
                if (sharp) { text = 'Sharp Focus'; cls = 'text-emerald-400 font-mono-tech'; }
                else if (focusRatio < 1.2) { text = 'Slightly Blurred'; cls = 'text-amber-400 font-mono-tech'; }
                else { text = 'Adjust Focus'; cls = 'text-amber-400 font-mono-tech'; }
                statusEl.textContent = text;
                statusEl.className = cls;
            }

            function updateMicroHud() {
                const mag = state.microMag || 40;
                const dof = MICRO_DOF_UM[mag];
                const fovEl = document.getElementById('micro-fov-info');
                if (fovEl) fovEl.textContent = 'Field of view ' + microFmtUm(MICRO_FOV_UM[mag]) + ' wide · Depth of field ±' + dof + ' µm';
                const magHud = document.getElementById('micro-mag-hud');
                if (magHud) magHud.textContent = mag + 'x';
                const zHud = document.getElementById('micro-z-hud');
                const zRead = document.getElementById('micro-z-readout');
                const zText = 'Z ' + (state.microFocus >= 0 ? '+' : '−') + Math.abs(state.microFocus).toFixed(1) + ' µm';
                if (zHud) zHud.textContent = zText;
                if (zRead) zRead.textContent = zText;
                const stageRead = document.getElementById('micro-stage-readout');
                if (stageRead) stageRead.textContent = 'X ' + microFmtSignedMm(state.microStageX) + ' · Y ' + microFmtSignedMm(state.microStageY);
                const illumRead = document.getElementById('micro-illum-readout');
                if (illumRead) illumRead.textContent = state.microIllumination + '%';
                const brightRead = document.getElementById('micro-bright-readout');
                if (brightRead) brightRead.textContent = (state.microBrightness > 0 ? '+' : '') + state.microBrightness;
                const scaleLine = document.getElementById('micro-scale-line');
                const scaleBar = document.getElementById('micro-scale-bar');
                const lens = canvasLens();
                if (scaleLine && scaleBar && lens) {
                    const cssPxPerUm = lens.clientWidth / (MICRO_FOV_UM[mag] || 5000);
                    const steps = [10, 25, 50, 100, 250, 500, 1000, 2500];
                    const raw = (MICRO_FOV_UM[mag] || 5000) / 4;
                    let barUm = steps[steps.length - 1];
                    for (let i = 0; i < steps.length; i++) {
                        if (steps[i] >= raw) { barUm = steps[i]; break; }
                    }
                    const wPx = Math.round(barUm * cssPxPerUm);
                    if (wPx > 10) {
                        scaleLine.style.width = wPx + 'px';
                        scaleBar.textContent = microFmtUm(barUm);
                    }
                }
            }

            function canvasLens() {
                const canvas = document.getElementById('microscope-canvas');
                return canvas && canvas.parentElement ? canvas.parentElement : null;
            }

            function syncMicroControls() {
                const coarse = document.getElementById('micro-coarse-slider');
                if (coarse) coarse.value = Math.round(state.microFocus);
                const fine = document.getElementById('micro-focus-slider');
                if (fine) fine.value = 0;
                micro.lastFineVal = 0;
                const illum = document.getElementById('micro-illum-slider');
                if (illum) illum.value = state.microIllumination;
                const bright = document.getElementById('micro-bright-slider');
                if (bright) bright.value = state.microBrightness;
            }

            function openMicroscope() {
                if (document.pointerLockElement) {
                    try { document.exitPointerLock(); } catch (err) { /* ignore */ }
                }
                clearActiveInputs();
                state.microscopeOpen = true;
                micro.lastDraw = 0;
                micro.blurPx = 0;
                const modal = document.getElementById('microscope-modal');
                modal.classList.remove('hidden');
                modal.classList.add('flex');
                if (!microEnsureCanvas()) return;
                bindMicroViewportEvents();
                markDiscoveryTask('use_microscope');
                if (state.microFirstOpen) {
                    state.microFirstOpen = false;
                    addJournalEntry('Observed Plant Cells Under Microscope', 'Examined Elodea canadensis leaf cell walls and streaming chloroplasts.');
                }
                renderMicroTaskList();
                setMicroscopeMag(state.microMag || 40);
                syncMicroControls();
                updateMicroHud();
            }

            // Exiting keeps every knob where the student left it.
            function closeMicroscope() {
                state.microscopeOpen = false;
                const modal = document.getElementById('microscope-modal');
                modal.classList.add('hidden');
                modal.classList.remove('flex');
                const idPanel = document.getElementById('micro-identify-panel');
                if (idPanel) idPanel.classList.add('hidden');
                micro.lastDraw = 0;
            }

            function setMicroscopeMag(mag) {
                if (!MICRO_FOV_UM[mag]) mag = 40;
                state.microMag = mag;
                state.microMagSeen.add(mag);
                if (state.microMagSeen.size >= 3) completeMicroTask('compare_mags');
                [40, 100, 400].forEach(m => {
                    const btn = document.getElementById('mag-' + m);
                    if (btn) btn.className = m === mag
                        ? 'flex-1 py-1.5 rounded-lg text-xs font-bold bg-sky-500 text-white cursor-pointer'
                        : 'flex-1 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-slate-300 cursor-pointer';
                });
                // Switching objectives does not move the stage: like a real
                // microscope, the student re-focuses with the knobs.
                micro.lastFineVal = 0;
                const fine = document.getElementById('micro-focus-slider');
                if (fine) fine.value = 0;
                updateMicroHud();
            }

            function updateMicroscopeFocus(val) {
                // Fine knob is relative (like a real micrometer knob): dragging
                // from -100..100 adds at most ±6 µm around the current stage Z.
                const v = Number(val) || 0;
                const delta = (v - micro.lastFineVal) * 0.06;
                micro.lastFineVal = v;
                state.microFocus = microClamp(state.microFocus + delta, -MICRO_Z_LIMIT_UM, MICRO_Z_LIMIT_UM);
                updateMicroHud();
            }

            function setMicroscopeCoarseFocus(val) {
                state.microFocus = microClamp(Number(val) || 0, -MICRO_Z_LIMIT_UM, MICRO_Z_LIMIT_UM);
                updateMicroHud();
            }

            function setMicroscopeIllumination(val) {
                state.microIllumination = microClamp(Math.round(Number(val) || 65), 12, 100);
                updateMicroHud();
            }

            function setMicroscopeBrightness(val) {
                state.microBrightness = microClamp(Math.round(Number(val) || 0), -40, 40);
                updateMicroHud();
            }

            function resetMicroscopeStage() {
                state.microStageX = 0;
                state.microStageY = 0;
                updateMicroHud();
                showToast('Slide centered on the stage.');
            }

            function nudgeMicroslide(dxUm, dyUm) {
                state.microStageX = microClamp(state.microStageX + dxUm, -MICRO_STAGE_LIMIT_X_UM, MICRO_STAGE_LIMIT_X_UM);
                state.microStageY = microClamp(state.microStageY + dyUm, -MICRO_STAGE_LIMIT_Y_UM, MICRO_STAGE_LIMIT_Y_UM);
                state.microMovedTotal += Math.abs(dxUm) + Math.abs(dyUm);
                if (state.microMovedTotal > 350) completeMicroTask('move_slide');
                updateMicroHud();
            }

            function nudgeMicroFocusZ(dzUm) {
                state.microFocus = microClamp(state.microFocus + dzUm, -MICRO_Z_LIMIT_UM, MICRO_Z_LIMIT_UM);
                const coarse = document.getElementById('micro-coarse-slider');
                if (coarse) coarse.value = Math.round(state.microFocus);
                updateMicroHud();
            }

            // -----------------------------------------------------------------
            // Guided observation checklist (ESL wording)
            // -----------------------------------------------------------------
            function renderMicroTaskList() {
                const list = document.getElementById('micro-task-list');
                if (!list) return;
                const countEl = document.getElementById('micro-task-count');
                let done = 0;
                list.innerHTML = MICRO_TASK_DEFS.map(task => {
                    const isDone = !!(state.microTasks && state.microTasks[task.id]);
                    if (isDone) done++;
                    return '<li class="flex items-start gap-2 text-[11px] leading-snug ' + (isDone ? 'text-emerald-300' : 'text-slate-300') + '">' +
                        '<i class="fa-solid ' + (isDone ? 'fa-circle-check text-emerald-400' : 'fa-circle text-slate-600') + ' mt-0.5"></i>' +
                        '<span>' + task.label + '</span></li>';
                }).join('');
                if (countEl) countEl.textContent = done + ' / ' + MICRO_TASK_DEFS.length;
            }

            function completeMicroTask(taskId) {
                if (!state.microTasks || state.microTasks[taskId]) return;
                state.microTasks[taskId] = true;
                renderMicroTaskList();
                const done = MICRO_TASK_DEFS.filter(task => state.microTasks[task.id]).length;
                if (done === MICRO_TASK_DEFS.length) {
                    addJournalEntry('Cellular Microscopy Checklist Complete', 'Finished all six guided observation tasks on the Elodea slide. Careful looking pays off!');
                    showToast('Observation Checklist Complete — great work, scientist!');
                } else {
                    showToast('Checklist: ' + done + ' / ' + MICRO_TASK_DEFS.length + ' done.');
                }
            }

            // -----------------------------------------------------------------
            // Structure identification
            // -----------------------------------------------------------------
            function microStructResult(key) {
                const info = MICRO_STRUCTURE_INFO[key] || MICRO_STRUCTURE_INFO.cytoplasm;
                const tooSmall = info.minMag > (state.microMag || 40);
                return {
                    key, name: info.name, desc: info.desc, minMag: info.minMag,
                    tooSmall, neededMag: info.minMag
                };
            }

            function microIdentifyAtPoint(wx, wy, pxPerUm, tNow) {
                const leaf = micro.leaf;
                const inLeaf = wx > leaf.x && wx < leaf.x + leaf.w && wy > leaf.y && wy < leaf.y + leaf.h;
                if (!inLeaf) return microStructResult('glass');
                // Stoma sits on top of the epidermis cells.
                const st = micro.stoma;
                const sdist = Math.hypot(wx - st.cx, wy - st.cy);
                if (sdist < st.wid * 0.45) return microStructResult('stoma');
                if (sdist < st.len * 0.62) return microStructResult('guard_cell');
                for (let i = 0; i < micro.cells.length; i++) {
                    const cell = micro.cells[i];
                    const hx = Math.abs(wx - cell.cx);
                    const hy = Math.abs(wy - cell.cy);
                    if (hx <= cell.w / 2 && hy <= cell.h / 2) {
                        const insetX = cell.w / 2 - hx;
                        const insetY = cell.h / 2 - hy;
                        const wallUm = 2.6;
                        if (insetX < wallUm || insetY < wallUm) return microStructResult('cell_wall');
                        if (cell.nucleus) {
                            const nx = cell.cx + cell.nucleus.ox + Math.sin(tNow * cell.nucleus.speed + cell.nucleus.phase) * 0.9;
                            const ny = cell.cy + cell.nucleus.oy + Math.cos(tNow * cell.nucleus.speed * 0.8 + cell.nucleus.phase) * 0.6;
                            const nd = Math.hypot(wx - nx, wy - ny);
                            if (nd < cell.nucleus.nuR) return microStructResult('nucleolus');
                            if (nd < cell.nucleus.r) return microStructResult('nucleus');
                        }
                        for (let j = 0; j < cell.chloros.length; j++) {
                            const ch = cell.chloros[j];
                            const a = ch.a0 + ch.speed * tNow;
                            const chx = cell.cx + ch.rx * Math.cos(a) + Math.sin(tNow * 2 + ch.ph) * 0.6;
                            const chy = cell.cy + ch.ry * Math.sin(a) + Math.cos(tNow * 1.6 + ch.ph) * 0.4;
                            if (Math.hypot(wx - chx, wy - chy) < ch.len * 0.6) return microStructResult('chloroplast');
                        }
                        if (hx < cell.w * 0.27 && hy < cell.h * 0.26) return microStructResult('central_vacuole');
                        if (insetX < wallUm + 1.4 || insetY < wallUm + 1.4) return microStructResult('cell_membrane');
                        return microStructResult('cytoplasm');
                    }
                }
                return microStructResult('leaf_edge');
            }

            function identifyMicroscopeStructure(clientX, clientY) {
                const canvas = document.getElementById('microscope-canvas');
                if (!canvas || !micro.specimen || !state.microscopeOpen) return null;
                const rect = canvas.getBoundingClientRect();
                const u = (clientX - rect.left) / rect.width - 0.5;
                const v = (clientY - rect.top) / rect.height - 0.5;
                if (Math.hypot(u, v) * 2 > 1.02) return null;
                const wx = state.microStageX + u * micro.fovUm;
                const wy = state.microStageY + v * micro.fovUm;
                const tNow = performance.now() * 0.001;
                const result = microIdentifyAtPoint(wx, wy, micro.size / micro.fovUm, tNow);
                showMicroIdentify(result);
                return result;
            }

            function showMicroIdentify(result) {
                micro.lastIdentified = result.tooSmall ? null : result.name;
                const panel = document.getElementById('micro-identify-panel');
                if (!panel) return;
                document.getElementById('micro-identify-name').textContent = result.name;
                document.getElementById('micro-identify-desc').textContent = result.desc;
                const warn = document.getElementById('micro-identify-warn');
                if (result.tooSmall) {
                    warn.textContent = 'Too small to identify at ' + state.microMag + 'x — switch to ' + result.neededMag + 'x and try again.';
                    warn.classList.remove('hidden');
                } else {
                    warn.classList.add('hidden');
                    if (result.key === 'chloroplast') completeMicroTask('identify_chloroplast');
                    if (result.key === 'nucleus' || result.key === 'nucleolus') completeMicroTask('identify_nucleus');
                }
                panel.classList.remove('hidden');
            }

            // -----------------------------------------------------------------
            // Slide dragging (mouse + touch via pointer events) on the eyepiece
            // -----------------------------------------------------------------
            function bindMicroViewportEvents() {
                if (micro.bound) return;
                const canvas = document.getElementById('microscope-canvas');
                if (!canvas) return;
                micro.bound = true;
                let dragging = false, movedPx = 0, lastX = 0, lastY = 0, pointerId = null;
                canvas.addEventListener('pointerdown', (e) => {
                    if (!state.microscopeOpen) return;
                    dragging = true;
                    movedPx = 0;
                    lastX = e.clientX;
                    lastY = e.clientY;
                    pointerId = e.pointerId;
                    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
                    e.preventDefault();
                });
                canvas.addEventListener('pointermove', (e) => {
                    if (!dragging || e.pointerId !== pointerId) return;
                    const dx = e.clientX - lastX;
                    const dy = e.clientY - lastY;
                    lastX = e.clientX;
                    lastY = e.clientY;
                    movedPx += Math.abs(dx) + Math.abs(dy);
                    const lens = canvasLens();
                    const cssSize = lens ? lens.clientWidth : 320;
                    const k = cssSize / micro.fovUm;
                    // grabbing the image moves the slide the opposite way
                    nudgeMicroslide(-dx / k, -dy / k);
                });
                const endDrag = (e) => {
                    if (!dragging || e.pointerId !== pointerId) return;
                    dragging = false;
                    if (movedPx < 7) identifyMicroscopeStructure(e.clientX, e.clientY);
                };
                canvas.addEventListener('pointerup', endDrag);
                canvas.addEventListener('pointercancel', () => { dragging = false; });
            }

            // -----------------------------------------------------------------
            // Snapshot + observation recording (journal integration)
            // -----------------------------------------------------------------
            function captureMicroscopeSnapshot() {
                const canvas = document.getElementById('microscope-canvas');
                if (!canvas || !state.microscopeOpen) return;
                let dataUrl = null;
                try { dataUrl = canvas.toDataURL('image/jpeg', 0.86); } catch (err) { return; }
                state.microSnapshots.push(dataUrl);
                if (state.microSnapshots.length > 12) state.microSnapshots.shift();
                addJournalEntry('Microscope Snapshot — ' + state.microMag + 'x',
                    'Captured the Elodea leaf at ' + state.microMag + 'x magnification. Field width ' + microFmtUm(micro.fovUm) +
                    ', stage Z ' + (state.microFocus >= 0 ? '+' : '−') + Math.abs(state.microFocus).toFixed(1) + ' µm, LED ' + state.microIllumination + '%.');
                const entry = state.journalEntries[state.journalEntries.length - 1];
                if (entry) entry.image = dataUrl;
                completeMicroTask('snapshot');
                showToast('Snapshot saved to your Experiment Journal. Click it there to download.');
                if (state.dashboardOpen) renderDashboardContent('journal');
            }

            function recordMicroscopeObservation() {
                if (!state.microscopeOpen) return;
                const idName = micro.lastIdentified;
                const detail = (idName ? 'Identified ' + idName + '. ' : '') +
                    'Magnification ' + state.microMag + 'x, field width ' + microFmtUm(micro.fovUm) +
                    ', stage X ' + microFmtSignedMm(state.microStageX) + ', Y ' + microFmtSignedMm(state.microStageY) +
                    ', Z ' + (state.microFocus >= 0 ? '+' : '−') + Math.abs(state.microFocus).toFixed(1) + ' µm, LED ' + state.microIllumination + '%.';
                addJournalEntry('Microscope Observation — ' + state.microMag + 'x', detail);
                showToast('Observation saved to your Experiment Journal.');
                if (state.dashboardOpen) renderDashboardContent('journal');
            }

            function downloadMicroscopeSnapshot(imgEl) {
                if (!imgEl || !imgEl.src) return;
                const a = document.createElement('a');
                a.href = imgEl.src;
                a.download = 'microscope-snapshot-' + Date.now() + '.jpg';
                document.body.appendChild(a);
                a.click();
                a.remove();
            }
