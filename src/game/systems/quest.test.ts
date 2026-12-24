import { describe, expect, it } from 'vitest';
import {
  acceptQuest,
  canOpenBasementDoor,
  createQuestState,
  keeperDialogue,
  keeperMarker,
  markRatsKilled,
  serveAle,
  type QuestState,
} from './quest';

const accepted: QuestState = { stage: 'accepted', hasKey: true, hasAle: false };
const ratsKilled: QuestState = { stage: 'ratsKilled', hasKey: true, hasAle: false };
const done: QuestState = { stage: 'done', hasKey: true, hasAle: true };

describe('createQuestState', () => {
  it('starts with no key, no ale and the notStarted stage', () => {
    expect(createQuestState()).toEqual({ stage: 'notStarted', hasKey: false, hasAle: false });
  });
});

describe('keeperMarker', () => {
  it('shows "!" before the quest is accepted', () => {
    expect(keeperMarker(createQuestState())).toBe('exclamation');
  });

  it('shows no marker while the quest is in progress or finished', () => {
    expect(keeperMarker(accepted)).toBe('none');
    expect(keeperMarker(done)).toBe('none');
  });

  it('shows "?" after all rats are killed', () => {
    expect(keeperMarker(ratsKilled)).toBe('question');
  });
});

describe('keeperDialogue', () => {
  it('picks the dialogue for every quest stage', () => {
    expect(keeperDialogue(createQuestState())).toBe('offer');
    expect(keeperDialogue(accepted)).toBe('waiting');
    expect(keeperDialogue(ratsKilled)).toBe('reward');
    expect(keeperDialogue(done)).toBe('thanks');
  });
});

describe('acceptQuest', () => {
  it('accepts the quest and gives the basement key', () => {
    expect(acceptQuest(createQuestState())).toEqual(accepted);
  });

  it('is a no-op for any later stage', () => {
    expect(acceptQuest(accepted)).toBe(accepted);
    expect(acceptQuest(ratsKilled)).toBe(ratsKilled);
    expect(acceptQuest(done)).toBe(done);
  });
});

describe('markRatsKilled', () => {
  it('advances an accepted quest to ratsKilled', () => {
    expect(markRatsKilled(accepted)).toEqual(ratsKilled);
  });

  it('is a no-op before the quest is accepted or after it is already done', () => {
    const fresh = createQuestState();
    expect(markRatsKilled(fresh)).toBe(fresh);
    expect(markRatsKilled(ratsKilled)).toBe(ratsKilled);
    expect(markRatsKilled(done)).toBe(done);
  });
});

describe('serveAle', () => {
  it('finishes the quest and serves a mug of ale', () => {
    expect(serveAle(ratsKilled)).toEqual(done);
  });

  it('is a no-op until all rats are killed or after the ale is already served', () => {
    const fresh = createQuestState();
    expect(serveAle(fresh)).toBe(fresh);
    expect(serveAle(accepted)).toBe(accepted);
    expect(serveAle(done)).toBe(done);
  });
});

describe('canOpenBasementDoor', () => {
  it('is false without the key and true after accepting the quest', () => {
    expect(canOpenBasementDoor(createQuestState())).toBe(false);
    expect(canOpenBasementDoor(accepted)).toBe(true);
  });
});

describe('full quest flow', () => {
  it('goes notStarted -> accepted -> ratsKilled -> done', () => {
    let quest = createQuestState();
    quest = acceptQuest(quest);
    expect(quest.hasKey).toBe(true);
    expect(keeperMarker(quest)).toBe('none');
    quest = markRatsKilled(quest);
    expect(keeperMarker(quest)).toBe('question');
    quest = serveAle(quest);
    expect(quest).toEqual(done);
    expect(keeperMarker(quest)).toBe('none');
  });
});
