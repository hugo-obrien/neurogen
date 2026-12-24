/**
 * Pure quest state machine for the tavern -> basement -> tavern loop.
 * No Phaser imports here, so the module is unit-testable in plain Node.
 *
 * Flow: notStarted --(offer dialogue)--> accepted --(all rats dead)--> ratsKilled
 *       --(reward dialogue)--> done. The key is received together with the quest,
 *       the ale is served only once, after the rats are dead.
 */

export type QuestStage = 'notStarted' | 'accepted' | 'ratsKilled' | 'done';

/** Marker above the tavernkeeper's head: "!" for a new task, "?" for a reward. */
export type QuestMarker = 'none' | 'exclamation' | 'question';

/** Dialogue the tavernkeeper starts for the current quest stage. */
export type KeeperDialogueId = 'offer' | 'waiting' | 'reward' | 'thanks';

export interface QuestState {
  stage: QuestStage;
  hasKey: boolean;
  hasAle: boolean;
}

export function createQuestState(): QuestState {
  return { stage: 'notStarted', hasKey: false, hasAle: false };
}

export function keeperMarker(quest: QuestState): QuestMarker {
  switch (quest.stage) {
    case 'notStarted':
      return 'exclamation';
    case 'ratsKilled':
      return 'question';
    default:
      return 'none';
  }
}

export function keeperDialogue(quest: QuestState): KeeperDialogueId {
  switch (quest.stage) {
    case 'notStarted':
      return 'offer';
    case 'accepted':
      return 'waiting';
    case 'ratsKilled':
      return 'reward';
    case 'done':
      return 'thanks';
  }
}

/** First conversation: the keeper asks to kill the rats and hands over the basement key. */
export function acceptQuest(quest: QuestState): QuestState {
  if (quest.stage !== 'notStarted') return quest;
  return { ...quest, stage: 'accepted', hasKey: true };
}

/** All rats are dead; no-op unless the quest is active. */
export function markRatsKilled(quest: QuestState): QuestState {
  if (quest.stage !== 'accepted') return quest;
  return { ...quest, stage: 'ratsKilled' };
}

/** Second conversation with the keeper: he praises the hero and serves a mug of ale. */
export function serveAle(quest: QuestState): QuestState {
  if (quest.stage !== 'ratsKilled') return quest;
  return { ...quest, stage: 'done', hasAle: true };
}

/** The basement door opens only with the key the keeper gave for the quest. */
export function canOpenBasementDoor(quest: QuestState): boolean {
  return quest.hasKey;
}
