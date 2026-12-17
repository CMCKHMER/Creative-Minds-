import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

type Vessel = {
  volumeMl: number;
  tempC: number;
  baseMassGrams: number;
  densityGPerMl: number;
  specificHeatJPerKgK: number;
  boilingPointC: number;
  surfaceTempC: number;
  boiling?: boolean;
  boilProgress?: number;
  steamRateGPerSec?: number;
  condensationLevel?: number;
};

type ThermalResult = {
  boiling: boolean;
  boilProgress: number;
  steamRateGPerSec: number;
  vaporizedGrams: number;
  heatCapacityJPerK: number;
};

const physicsSource = readFileSync(resolve('public/subjects/science-thermal-physics.js'), 'utf8');
const labHtml = readFileSync(resolve('public/subjects/virtual-science-laboratory.html'), 'utf8');
const thermalPhysics = runInNewContext(`${physicsSource}\nScienceThermalPhysics;`) as {
  advanceVesselThermalState: (vessel: Vessel, dt: number, options: { heated: boolean; ambientTempC: number }) => ThermalResult;
  constants: { WATER_SPECIFIC_HEAT_J_KG_K: number; WATER_LATENT_HEAT_J_KG: number; ATMOSPHERIC_BOILING_POINT_C: number };
};

function makeVessel(volumeMl: number, tempC = 22): Vessel {
  return {
    volumeMl,
    tempC,
    baseMassGrams: 176.2,
    densityGPerMl: 0.998,
    specificHeatJPerKgK: thermalPhysics.constants.WATER_SPECIFIC_HEAT_J_KG_K,
    boilingPointC: thermalPhysics.constants.ATMOSPHERIC_BOILING_POINT_C,
    surfaceTempC: 22,
  };
}

function runFor(vessel: Vessel, seconds: number, heated: boolean): ThermalResult {
  let result: ThermalResult | undefined;
  const steps = Math.round(seconds * 10);
  for (let i = 0; i < steps; i += 1) {
    result = thermalPhysics.advanceVesselThermalState(vessel, 0.1, { heated, ambientTempC: 22 });
  }
  return result!;
}

describe('Phase 2B thermal physics', () => {
  it('heats smaller liquid volumes faster using mass, specific heat and vessel thermal mass', () => {
    const small = makeVessel(100);
    const large = makeVessel(500);
    runFor(small, 60, true);
    runFor(large, 60, true);

    expect(small.tempC).toBeGreaterThan(large.tempC + 15);
    expect(small.tempC).toBeLessThan(100);
    expect(large.tempC).toBeLessThan(100);
    expect(thermalPhysics.constants.WATER_SPECIFIC_HEAT_J_KG_K).toBe(4180);
  });

  it('cools gradually toward room temperature after the burner is removed', () => {
    const vessel = makeVessel(500, 80);
    runFor(vessel, 60, false);
    expect(vessel.tempC).toBeLessThan(80);
    expect(vessel.tempC).toBeGreaterThan(22);
    expect(vessel.tempC).toBeCloseTo(77.9, 0);
  });

  it('holds water near its atmospheric boiling point and converts net heat to latent evaporation', () => {
    const vessel = makeVessel(250, 100);
    const result = runFor(vessel, 60, true);
    expect(vessel.tempC).toBe(100);
    expect(vessel.volumeMl).toBeLessThan(250);
    expect(vessel.volumeMl).toBeGreaterThan(240);
    expect(result.boiling).toBe(true);
    expect(result.boilProgress).toBe(1);
    expect(result.steamRateGPerSec).toBeGreaterThan(0.05);
    expect(thermalPhysics.constants.WATER_LATENT_HEAT_J_KG).toBe(2257000);
  });

  it('does not jump instantly to boiling, and only creates vapor above the simulated liquid conditions', () => {
    const vessel = makeVessel(500);
    const result = runFor(vessel, 1, true);
    expect(vessel.tempC).toBeGreaterThan(22);
    expect(vessel.tempC).toBeLessThan(25);
    expect(result.boiling).toBe(false);
    expect(result.steamRateGPerSec).toBe(0);
  });

  it('connects the simulation to the burner vessel, thermometer, steam, bubbles and cooler-glass condensation', () => {
    expect(labHtml).toContain('ScienceThermalPhysics.advanceVesselThermalState');
    expect(labHtml).toContain('activeTripodVessel.tempC');
    expect(labHtml).toContain('updateThermometerDisplay(probeTemp)');
    expect(labHtml).toContain('steamSource.steamRateGPerSec');
    expect(labHtml).toContain('surfaceTemp < steamSource.tempC - 8');
    expect(labHtml).toContain('boilingVessel.boilProgress');
    expect(labHtml).toContain('vessel.condensationLevel');
  });

  it('keeps the five existing discovery experiments and chemistry/pouring paths in the page', () => {
    for (const id of ['boil_water', 'chemical_indicator', 'weigh_vessel', 'use_microscope', 'inspect_safety']) {
      expect(labHtml).toContain(`id: '${id}'`);
    }
    expect(labHtml).toContain('function pourLiquidBetweenVessels(source, target)');
    expect(labHtml).toContain("markDiscoveryTask('chemical_indicator')");
    expect(labHtml).toContain('target.ph = computeMixedPh(oldPh, oldVol, source.ph, transferMl)');
  });
});
