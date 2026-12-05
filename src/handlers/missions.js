'use strict';

const defs = require('../../definitions/category-missions');

module.exports = function registerMissionsHandlers(router, ctx) {
  const { state, session } = ctx;

  const refreshActiveCount = () => state.set(defs.states.activeCount.id, session.activeMissionIds.size);

  // Al cargar la partida, el evento Missions lista las misiones activas (las aceptadas en sesiones anteriores)
  router.on('Missions', (e) => {
    // el evento lista todas las activas: sustituye al conjunto en vez de sumar
    session.activeMissionIds.clear();
    for (const m of Array.isArray(e.Active) ? e.Active : []) if (m && m.MissionID != null) session.activeMissionIds.add(m.MissionID);
    refreshActiveCount();
  });

  router.on('MissionAccepted', (e) => {
    session.activeMissionIds.add(e.MissionID);
    state.set(defs.states.lastAccepted.id, e.Name_Localised || e.Name);
    refreshActiveCount();
  });

  router.on('MissionCompleted', (e) => {
    session.activeMissionIds.delete(e.MissionID);
    session.missions.completed += 1;
    state.setMany([
      { id: defs.states.lastCompleted.id, value: e.Name_Localised || e.Name },
      { id: defs.states.completedSession.id, value: session.missions.completed },
    ]);
    refreshActiveCount();
  });

  router.on('MissionFailed', (e) => {
    session.activeMissionIds.delete(e.MissionID);
    session.missions.failed += 1;
    state.setMany([
      { id: defs.states.lastFailed.id, value: e.Name_Localised || e.Name },
      { id: defs.states.failedSession.id, value: session.missions.failed },
    ]);
    refreshActiveCount();
  });

  router.on('MissionAbandoned', (e) => {
    session.activeMissionIds.delete(e.MissionID);
    refreshActiveCount();
  });
};
