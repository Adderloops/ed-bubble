'use strict';

const defs = require('../../definitions/category-squadron');

const SQUADRON_EVENTS = [
  'SquadronStartup',
  'SquadronCreated',
  'JoinedSquadron',
  'LeftSquadron',
  'KickedFromSquadron',
  'DisbandedSquadron',
  'SquadronPromotion',
  'SquadronDemotion',
  'InvitedToSquadron',
  'AppliedToSquadron',
  'WonATrophyForSquadron',
];

// eventos que dicen a qué escuadrón perteneces (Invited y Applied nombran uno al que aún no perteneces)
const NAME_EVENTS = ['SquadronCreated', 'JoinedSquadron', 'WonATrophyForSquadron'];
const LEAVE_EVENTS = ['LeftSquadron', 'KickedFromSquadron', 'DisbandedSquadron'];

module.exports = function registerSquadronHandlers(router, ctx) {
  const { state } = ctx;

  router.on('SquadronStartup', (e) => {
    state.setMany([
      { id: defs.states.name.id, value: e.SquadronName },
      { id: defs.states.rank.id, value: e.CurrentRank },
    ]);
  });

  for (const eventName of SQUADRON_EVENTS) {
    router.on(eventName, (e) => {
      if (LEAVE_EVENTS.includes(eventName)) {
        // ya no estás en el escuadrón (aunque el evento traiga su nombre): se vacían nombre y rango
        state.pulse(defs.states.lastEvent.id, e.SquadronName ? `${eventName}: ${e.SquadronName}` : eventName, '', 8000);
        state.setMany([{ id: defs.states.name.id, value: '' }, { id: defs.states.rank.id, value: '' }]);
        return;
      }
      const label = e.SquadronName ? `${eventName}: ${e.SquadronName}` : eventName;
      state.pulse(defs.states.lastEvent.id, label, '', 8000);
      if (e.SquadronName && NAME_EVENTS.includes(eventName)) state.set(defs.states.name.id, e.SquadronName);
      if (e.NewRank !== undefined) state.set(defs.states.rank.id, e.NewRank);
    });
  }
};
