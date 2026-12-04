'use strict';

// Explicit allowlist: never copy a legacy document or arbitrary fields here.
// This collection is public, including to clients that do not use field masks.
function publicTicker(stats, now) {
  return {
    drillsToday: stats.drillsToday,
    assignmentsWeek: stats.assignmentsWeek,
    updatedAt: new Date(now).toISOString(),
  };
}
module.exports = { publicTicker };
