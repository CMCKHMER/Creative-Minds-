/* Lightweight thermal model for the standalone Science Laboratory (Three.js r128 page). */
(function registerScienceThermalPhysics(root) {
    'use strict';

    const WATER_SPECIFIC_HEAT_J_KG_K = 4180;
    const BOROSILICATE_SPECIFIC_HEAT_J_KG_K = 840;
    const WATER_LATENT_HEAT_J_KG = 2257000;
    const BUNSEN_INPUT_POWER_W = 1550;
    const BUNSEN_CAPTURE_FRACTION = 0.23;
    const VESSEL_HEAT_LOSS_W_K = 1.35;
    const ATMOSPHERIC_BOILING_POINT_C = 100;

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
    }

    /** Advance one open aqueous vessel by dt seconds. Volumes are mL, temperatures °C. */
    function advanceVesselThermalState(vessel, dtSeconds, options) {
        const config = options || {};
        const ambientTempC = Number.isFinite(config.ambientTempC) ? config.ambientTempC : 22;
        const heated = Boolean(config.heated) && vessel.volumeMl > 0.5;
        const dt = clamp(Number.isFinite(dtSeconds) ? dtSeconds : 0, 0, 0.25);
        const densityGPerMl = Number.isFinite(vessel.densityGPerMl) && vessel.densityGPerMl > 0
            ? vessel.densityGPerMl : 0.998;
        const specificHeat = Number.isFinite(vessel.specificHeatJPerKgK) && vessel.specificHeatJPerKgK > 0
            ? vessel.specificHeatJPerKgK : WATER_SPECIFIC_HEAT_J_KG_K;
        const glassMassKg = Math.max(0, Number(vessel.baseMassGrams) || 0) / 1000;
        const glassCapacityJPerK = glassMassKg * BOROSILICATE_SPECIFIC_HEAT_J_KG_K;
        const boilingPointC = Number.isFinite(vessel.boilingPointC)
            ? vessel.boilingPointC : ATMOSPHERIC_BOILING_POINT_C;
        let vaporizedGrams = 0;

        if (dt > 0 && vessel.volumeMl > 0.5) {
            const liquidMassKg = vessel.volumeMl * densityGPerMl / 1000;
            const heatCapacityJPerK = Math.max(1, liquidMassKg * specificHeat + glassCapacityJPerK);
            const burnerPowerW = heated ? BUNSEN_INPUT_POWER_W * BUNSEN_CAPTURE_FRACTION : 0;
            const heatLossW = VESSEL_HEAT_LOSS_W_K * (vessel.tempC - ambientTempC);
            let netHeatJ = (burnerPowerW - heatLossW) * dt;

            if (vessel.tempC >= boilingPointC - 1e-6 && netHeatJ > 0) {
                vaporizedGrams = netHeatJ / WATER_LATENT_HEAT_J_KG * 1000;
                vessel.tempC = boilingPointC;
            } else if (netHeatJ > 0) {
                // A small amount evaporates below boiling; its latent heat is removed from sensible heating.
                const subBoilingEvapKg = Math.max(0, vessel.tempC - ambientTempC - 5) * 2.5e-8 * dt;
                const latentDemandJ = subBoilingEvapKg * WATER_LATENT_HEAT_J_KG;
                netHeatJ -= latentDemandJ;
                const energyToBoilingJ = Math.max(0, (boilingPointC - vessel.tempC) * heatCapacityJPerK);
                if (netHeatJ >= energyToBoilingJ) {
                    netHeatJ -= energyToBoilingJ;
                    vessel.tempC = boilingPointC;
                    vaporizedGrams = subBoilingEvapKg * 1000 + netHeatJ / WATER_LATENT_HEAT_J_KG * 1000;
                } else {
                    vessel.tempC += netHeatJ / heatCapacityJPerK;
                    vaporizedGrams = subBoilingEvapKg * 1000;
                }
            } else {
                vessel.tempC += netHeatJ / heatCapacityJPerK;
                if (vessel.tempC < ambientTempC && ambientTempC - vessel.tempC < 0.02) vessel.tempC = ambientTempC;
                const subBoilingEvapKg = Math.max(0, vessel.tempC - ambientTempC - 5) * 2.5e-8 * dt;
                vaporizedGrams += subBoilingEvapKg * 1000;
            }

            if (vaporizedGrams > 0) {
                vessel.volumeMl = Math.max(0, vessel.volumeMl - vaporizedGrams / densityGPerMl);
            }
        }

        if (!Number.isFinite(vessel.surfaceTempC)) vessel.surfaceTempC = ambientTempC;
        // Glass has thermal inertia; it lags the liquid and can briefly be a cooler condensing surface.
        const surfaceBlend = 1 - Math.exp(-dt / 18);
        vessel.surfaceTempC += (vessel.tempC - vessel.surfaceTempC) * surfaceBlend;

        const boilProgress = clamp((vessel.tempC - (boilingPointC - 5)) / 5, 0, 1);
        const boiling = vessel.tempC >= boilingPointC - 0.02 && heated && vaporizedGrams > 0;
        const steamRateGPerSec = dt > 0 ? vaporizedGrams / dt : 0;
        vessel.boiling = boiling;
        vessel.boilProgress = boilProgress;
        vessel.steamRateGPerSec = steamRateGPerSec;
        vessel.condensationLevel = clamp(Number(vessel.condensationLevel) || 0, 0, 1);

        return {
            boiling,
            boilProgress,
            steamRateGPerSec,
            vaporizedGrams,
            heatCapacityJPerK: vessel.volumeMl * densityGPerMl / 1000 * specificHeat + glassCapacityJPerK
        };
    }

    root.ScienceThermalPhysics = Object.freeze({
        advanceVesselThermalState,
        constants: Object.freeze({
            WATER_SPECIFIC_HEAT_J_KG_K,
            BOROSILICATE_SPECIFIC_HEAT_J_KG_K,
            WATER_LATENT_HEAT_J_KG,
            BUNSEN_INPUT_POWER_W,
            BUNSEN_CAPTURE_FRACTION,
            VESSEL_HEAT_LOSS_W_K,
            ATMOSPHERIC_BOILING_POINT_C
        })
    });
}(globalThis));
