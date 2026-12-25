import { SHEETS } from '../game/art/tileArt';
import { ART_SHEETS, ROLE_KEYS, FLOOR_ROLES, WALL_ROLES } from '../game/content';
import { CHARACTER_IDS, type CharacterId } from '../game/constants';
import { parseContent } from '../game/systems/content';
import { characterStats } from '../game/systems/characters';
import { EDITOR } from '../game/ui/strings';
import type { EditorContext, RoomKey, RoomTool } from './context';
import { button, el, numberInput, row, section, selectEl, textInput } from './dom';
import { roleCanvas } from './preview';

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function buildArtPanel(ctx: EditorContext): HTMLElement {
  const wrap = el('div', 'panel');
  wrap.appendChild(section(EDITOR.art.rolesTitle));

  const role = ctx.state.artRole;
  const spec = ctx.draft.art[role];

  const list = el('div', 'role-list');
  for (const itemRole of ROLE_KEYS) {
    const itemSpec = ctx.draft.art[itemRole];
    const selected = itemRole === role;
    const own = itemSpec.sheet === 'own';
    const item = button(
      '',
      () => {
        ctx.state.artRole = itemRole;
        ctx.rerender();
      },
      { className: `role-item${selected ? ' active' : ''}`, testId: `role-${itemRole}` },
    );
    const preview = roleCanvas(ctx.sheets, ctx.draft.art, itemRole);
    const thumb = el('canvas', 'role-thumb');
    thumb.width = preview.width;
    thumb.height = preview.height;
    thumb.getContext('2d')?.drawImage(preview, 0, 0);
    item.append(
      thumb,
      el('span', 'role-name', EDITOR.art.roleLabels[itemRole]),
      el(
        'span',
        'role-coords',
        `${own ? `${EDITOR.art.ownArtBadge} · ` : ''}r${itemSpec.tile.row}c${itemSpec.tile.col}`,
      ),
    );
    list.appendChild(item);
  }
  wrap.appendChild(list);

  for (const sheetId of ART_SHEETS) {
    const sheet = SHEETS[sheetId];
    const sheetImage = ctx.sheets[sheetId];
    const details = el('details', 'sheet-accordion') as HTMLDetailsElement;
    details.dataset.testid = `sheet-${sheetId}`;
    details.open = ctx.state.artSheetsOpen[sheetId];
    const summary = el('summary');
    summary.appendChild(
      el('span', undefined, sheetId === 'own' ? EDITOR.art.sheetOwn : EDITOR.art.sheetKenney),
    );
    if (spec.sheet === sheetId) {
      summary.appendChild(el('span', 'sheet-current', EDITOR.art.sheetCurrent));
    }
    details.appendChild(summary);
    details.addEventListener('toggle', () => {
      ctx.state.artSheetsOpen[sheetId] = details.open;
    });
    if (sheetId === 'own') details.appendChild(el('div', 'hint', EDITOR.art.ownArtHint));

    const grid = el('div', 'tile-grid');
    grid.style.gridTemplateColumns = `repeat(${sheet.cols}, 32px)`;
    for (let rowIndex = 0; rowIndex < sheet.rows; rowIndex++) {
      for (let colIndex = 0; colIndex < sheet.cols; colIndex++) {
        const selected =
          spec.sheet === sheetId && spec.tile.col === colIndex && spec.tile.row === rowIndex;
        const tile = button(
          '',
          () => {
            spec.sheet = sheetId;
            spec.tile = { col: colIndex, row: rowIndex };
            ctx.rerender();
          },
          {
            className: `tile-btn${selected ? ' active' : ''}`,
            testId: `tile-${sheetId}-r${rowIndex}c${colIndex}`,
            title: `r${rowIndex}c${colIndex}`,
          },
        );
        const canvas = el('canvas');
        canvas.width = 32;
        canvas.height = 32;
        const c = canvas.getContext('2d');
        if (c) {
          c.imageSmoothingEnabled = false;
          c.drawImage(sheetImage, colIndex * 16, rowIndex * 16, 16, 16, 0, 0, 32, 32);
        }
        tile.appendChild(canvas);
        grid.appendChild(tile);
      }
    }
    details.appendChild(grid);
    wrap.appendChild(details);
  }

  wrap.appendChild(section(EDITOR.art.tintTitle));
  const enabled = el('input');
  enabled.type = 'checkbox';
  enabled.checked = Boolean(spec.tint);
  enabled.dataset.testid = 'tint-enabled';
  const color = el('input', 'color-input');
  color.type = 'color';
  color.value = spec.tint ?? '#c48b56';
  color.dataset.testid = 'tint-color';
  const alpha = el('input');
  alpha.type = 'range';
  alpha.min = '0';
  alpha.max = '1';
  alpha.step = '0.05';
  alpha.value = String(spec.tintAlpha ?? 0.45);
  alpha.dataset.testid = 'tint-alpha';
  const alphaValue = el('span', 'hint', Number(alpha.value).toFixed(2));

  const applyTint = (): void => {
    if (!enabled.checked) {
      delete spec.tint;
      delete spec.tintAlpha;
    } else {
      spec.tint = color.value;
      spec.tintAlpha = Number(alpha.value);
    }
    color.disabled = !enabled.checked;
    alpha.disabled = !enabled.checked;
    alphaValue.textContent = Number(alpha.value).toFixed(2);
    ctx.changed();
  };
  enabled.addEventListener('change', applyTint);
  color.addEventListener('input', applyTint);
  alpha.addEventListener('input', applyTint);
  enabled.checked = Boolean(spec.tint);
  color.disabled = !enabled.checked;
  alpha.disabled = !enabled.checked;

  const toggle = el('label', 'check-row');
  toggle.append(enabled, document.createTextNode(` ${EDITOR.art.tintEnable}`));
  wrap.appendChild(toggle);
  wrap.appendChild(row(EDITOR.art.tintColor, color));
  const alphaRow = el('div', 'range-row');
  alphaRow.append(alpha, alphaValue);
  wrap.appendChild(row(EDITOR.art.tintAlpha, alphaRow));
  return wrap;
}

function roomToolOptions(roomKey: RoomKey): { value: RoomTool; label: string }[] {
  const base: RoomTool[] = ['floor', 'wall', 'pick', 'spawnFromOther'];
  const tavern: RoomTool[] = ['spawn', 'keeper', 'keeperTalk', 'counter', 'door', 'doorPoint'];
  const basement: RoomTool[] = ['exit', 'exitPoint', 'ratSpawn'];
  const tools = roomKey === 'tavern' ? [...base, ...tavern] : [...base, ...basement];
  return tools.map((value) => ({ value, label: EDITOR.rooms.tools[value] }));
}

export function buildRoomsPanel(ctx: EditorContext): HTMLElement {
  const wrap = el('div', 'panel');
  const roomButtons = el('div', 'row-buttons');
  for (const key of ['tavern', 'basement'] as const) {
    roomButtons.appendChild(
      button(
        EDITOR.rooms[key],
        () => {
          ctx.state.room = key;
          ctx.state.roomTool = 'floor';
          ctx.rerender();
        },
        {
          className: `tab-btn${ctx.state.room === key ? ' active' : ''}`,
          testId: `room-${key}`,
        },
      ),
    );
  }
  wrap.append(section(EDITOR.rooms.title), roomButtons);

  const roomKey = ctx.state.room;
  const room = roomKey === 'tavern' ? ctx.draft.rooms.tavern : ctx.draft.rooms.basement;

  const floorSelect = selectEl(
    FLOOR_ROLES.map((role) => ({ value: role, label: EDITOR.art.roleLabels[role] })),
    room.floorRole,
    (value) => {
      room.floorRole = value;
      ctx.changed();
    },
    'room-floor-role',
  );
  const wallSelect = selectEl(
    WALL_ROLES.map((role) => ({ value: role, label: EDITOR.art.roleLabels[role] })),
    room.wallRole,
    (value) => {
      room.wallRole = value;
      ctx.changed();
    },
    'room-wall-role',
  );
  wrap.appendChild(row(EDITOR.rooms.floorRole, floorSelect));
  wrap.appendChild(row(EDITOR.rooms.wallRole, wallSelect));

  const tintInput = textInput(
    room.floorTintAlt ?? '',
    (value) => {
      const text = value.trim();
      if (text === '') {
        room.floorTintAlt = null;
        ctx.changed();
      } else if (/^#[0-9a-fA-F]{6}$/.test(text)) {
        room.floorTintAlt = text;
        ctx.changed();
      }
    },
    { testId: 'room-floor-tint' },
  );
  tintInput.placeholder = '#e6d2b8';
  wrap.appendChild(row(EDITOR.rooms.floorTint, tintInput, EDITOR.rooms.noTint));

  const toolSelect = selectEl(
    roomToolOptions(roomKey),
    ctx.state.roomTool,
    (value) => {
      ctx.state.roomTool = value;
      ctx.rerender();
    },
    'room-tool',
  );
  wrap.appendChild(row(EDITOR.rooms.tools[ctx.state.roomTool], toolSelect));

  const hintText =
    ctx.state.roomTool === 'ratSpawn'
      ? EDITOR.rooms.hintRat
      : ctx.state.roomTool === 'pick'
        ? EDITOR.rooms.hintPick
        : ctx.state.roomTool === 'floor' || ctx.state.roomTool === 'wall'
          ? EDITOR.rooms.hintBrush
          : EDITOR.rooms.hintPoint;
  wrap.appendChild(el('div', 'hint', hintText));

  if (roomKey === 'tavern') {
    const tavern = ctx.draft.rooms.tavern;
    wrap.appendChild(
      row(
        EDITOR.rooms.counterWidth,
        numberInput(tavern.counter.width, { min: 48, step: 48 }, (value) => {
          tavern.counter.width = value;
          ctx.changed();
        }),
      ),
    );
    wrap.appendChild(
      row(
        EDITOR.rooms.counterHeight,
        numberInput(tavern.counter.height, { min: 1, step: 12 }, (value) => {
          tavern.counter.height = value;
          ctx.changed();
        }),
      ),
    );
    wrap.appendChild(
      row(
        EDITOR.rooms.keeperMarker,
        numberInput(tavern.keeperMarkerOffsetY, { min: 0, step: 4 }, (value) => {
          tavern.keeperMarkerOffsetY = value;
          ctx.changed();
        }),
      ),
    );
  } else {
    const basement = ctx.draft.rooms.basement;
    wrap.appendChild(section(EDITOR.rooms.ratList));
    wrap.appendChild(el('div', 'hint', EDITOR.rooms.ratCountHint(basement.ratSpawns.length)));
    basement.ratSpawns.forEach((spawn, index) => {
      const item = el('div', 'list-item');
      item.appendChild(
        el(
          'span',
          undefined,
          `${EDITOR.rooms.markerRat} ${index + 1}: (${Math.round(spawn.x)}, ${Math.round(spawn.y)})`,
        ),
      );
      const remove = button(
        EDITOR.actions.remove,
        () => {
          basement.ratSpawns.splice(index, 1);
          ctx.rerender();
        },
        { className: 'btn small', testId: `rat-remove-${index}` },
      );
      remove.disabled = basement.ratSpawns.length <= 1;
      item.appendChild(remove);
      wrap.appendChild(item);
    });
  }

  return wrap;
}

export function buildBalancePanel(ctx: EditorContext): HTMLElement {
  const wrap = el('div', 'panel');
  const balance = ctx.draft.balance;
  const fields = EDITOR.balance.fields;

  const numberRow = (
    label: string,
    value: number,
    options: { min?: number; max?: number; step?: number; testId?: string },
    onChange: (value: number) => void,
  ): HTMLElement =>
    row(
      label,
      numberInput(value, options, (next) => {
        onChange(next);
        ctx.changed();
      }),
    );

  wrap.appendChild(section(EDITOR.balance.hero));
  wrap.appendChild(
    numberRow(
      fields.interactRadius,
      balance.interactRadius,
      { min: 1, step: 4, testId: 'bal-interactRadius' },
      (v) => {
        balance.interactRadius = v;
      },
    ),
  );
  wrap.appendChild(
    numberRow(
      fields.speed,
      balance.hero.speed,
      { min: 1, step: 10, testId: 'bal-hero-speed' },
      (v) => {
        balance.hero.speed = v;
      },
    ),
  );
  wrap.appendChild(
    numberRow(
      fields.attackDamage,
      balance.hero.attackDamage,
      { min: 0, step: 1, testId: 'bal-hero-damage' },
      (v) => {
        balance.hero.attackDamage = v;
      },
    ),
  );
  wrap.appendChild(
    numberRow(
      fields.attackRange,
      balance.hero.attackRange,
      { min: 1, step: 1, testId: 'bal-hero-range' },
      (v) => {
        balance.hero.attackRange = v;
      },
    ),
  );
  wrap.appendChild(
    numberRow(
      fields.attackHalfAngleDeg,
      balance.hero.attackHalfAngleDeg,
      { min: 1, max: 180, step: 1, testId: 'bal-hero-angle' },
      (v) => {
        balance.hero.attackHalfAngleDeg = v;
      },
    ),
  );
  wrap.appendChild(
    numberRow(
      fields.attackCooldownMs,
      balance.hero.attackCooldownMs,
      { min: 0, step: 10, testId: 'bal-hero-cooldown' },
      (v) => {
        balance.hero.attackCooldownMs = v;
      },
    ),
  );
  wrap.appendChild(
    numberRow(
      fields.invulnerableMs,
      balance.hero.invulnerableMs,
      { min: 0, step: 50, testId: 'bal-hero-invulnerable' },
      (v) => {
        balance.hero.invulnerableMs = v;
      },
    ),
  );

  wrap.appendChild(section(EDITOR.balance.characters));
  for (const id of CHARACTER_IDS) {
    const spec = balance.characters[id as CharacterId];
    const name = ctx.draft.texts.characters[id].name;
    const block = el('div', 'sub-block');
    block.appendChild(el('div', 'sub-title', name));
    const derived = el('div', 'hint');
    const refreshDerived = (): void => {
      const stats = characterStats(id, ctx.draft);
      derived.textContent = EDITOR.balance.derived(stats.damage, stats.cooldownMs);
    };
    refreshDerived();

    const charNumber = (
      label: string,
      value: number,
      options: { min?: number; step?: number; testId?: string },
      onChange: (value: number) => void,
    ): HTMLElement =>
      row(
        label,
        numberInput(value, options, (next) => {
          onChange(next);
          refreshDerived();
          ctx.changed();
        }),
      );

    block.appendChild(
      charNumber(fields.maxHp, spec.maxHp, { min: 1, step: 5, testId: `bal-${id}-maxHp` }, (v) => {
        spec.maxHp = v;
      }),
    );
    block.appendChild(
      charNumber(
        fields.damageMultiplier,
        spec.damageMultiplier,
        { min: 0.01, step: 0.05, testId: `bal-${id}-damageMultiplier` },
        (v) => {
          spec.damageMultiplier = v;
        },
      ),
    );
    block.appendChild(
      charNumber(
        fields.attackSpeedMultiplier,
        spec.attackSpeedMultiplier,
        { min: 0.01, step: 0.05, testId: `bal-${id}-attackSpeedMultiplier` },
        (v) => {
          spec.attackSpeedMultiplier = v;
        },
      ),
    );
    block.appendChild(
      row(
        fields.attackKind,
        selectEl(
          [
            { value: 'melee', label: fields.melee },
            { value: 'fireball', label: fields.fireballKind },
          ],
          spec.attackKind,
          (value) => {
            spec.attackKind = value;
            refreshDerived();
            ctx.changed();
          },
          `bal-${id}-attackKind`,
        ),
      ),
    );
    block.appendChild(derived);
    wrap.appendChild(block);
  }

  wrap.appendChild(section(EDITOR.balance.rat));
  const ratRows: [string, keyof typeof balance.rat, number][] = [
    [fields.maxHp, 'maxHp', 1],
    [fields.speed, 'speed', 0],
    [fields.contactDamage, 'contactDamage', 0],
    [fields.hitStunMs, 'hitStunMs', 0],
    [fields.knockback, 'knockback', 0],
  ];
  for (const [label, key, min] of ratRows) {
    wrap.appendChild(
      numberRow(label, balance.rat[key], { min, step: 1, testId: `bal-rat-${key}` }, (v) => {
        balance.rat[key] = v;
      }),
    );
  }

  wrap.appendChild(section(EDITOR.balance.fireball));
  const fireballRows: [string, keyof typeof balance.fireball, number][] = [
    [fields.speed, 'speed', 1],
    [fields.lifetimeMs, 'lifetimeMs', 1],
    [fields.spawnOffset, 'spawnOffset', 0],
    [fields.chestOffset, 'chestOffset', 0],
    [fields.hitRadius, 'hitRadius', 0],
  ];
  for (const [label, key, min] of fireballRows) {
    wrap.appendChild(
      numberRow(
        label,
        balance.fireball[key],
        { min, step: 1, testId: `bal-fireball-${key}` },
        (v) => {
          balance.fireball[key] = v;
        },
      ),
    );
  }

  return wrap;
}

export function buildTextsPanel(ctx: EditorContext): HTMLElement {
  const wrap = el('div', 'panel');
  const texts = ctx.draft.texts;
  const labels = EDITOR.texts.labels;

  const field = (
    label: string,
    get: () => string,
    set: (value: string) => void,
    multiline = false,
  ): HTMLElement =>
    row(
      label,
      textInput(
        get(),
        (value) => {
          set(value);
          ctx.changed();
        },
        multiline ? { multiline: true, rows: 3 } : {},
      ),
    );

  const group = (title: string, fields: HTMLElement[]): HTMLElement => {
    const details = el('details', 'group') as HTMLDetailsElement;
    details.open = true;
    details.appendChild(el('summary', undefined, title));
    fields.forEach((item) => details.appendChild(item));
    return details;
  };

  wrap.appendChild(
    group(EDITOR.texts.groups.hud, [
      field(
        labels.hp,
        () => texts.hp,
        (v) => (texts.hp = v),
      ),
      field(
        labels.hint,
        () => texts.hint,
        (v) => (texts.hint = v),
        true,
      ),
      field(
        labels.defeat,
        () => texts.defeat,
        (v) => (texts.defeat = v),
      ),
      field(
        labels.restart,
        () => texts.restart,
        (v) => (texts.restart = v),
      ),
      field(
        labels.changeHero,
        () => texts.changeHero,
        (v) => (texts.changeHero = v),
      ),
      field(
        labels.questComplete,
        () => texts.questComplete,
        (v) => (texts.questComplete = v),
      ),
      field(
        labels.mobileMove,
        () => texts.mobile.move,
        (v) => (texts.mobile.move = v),
      ),
      field(
        labels.mobileAttack,
        () => texts.mobile.attack,
        (v) => (texts.mobile.attack = v),
      ),
      field(
        labels.mobileAction,
        () => texts.mobile.action,
        (v) => (texts.mobile.action = v),
      ),
      field(
        labels.mobileRestart,
        () => texts.mobile.restart,
        (v) => (texts.mobile.restart = v),
      ),
      field(
        labels.mobileHeroes,
        () => texts.mobile.heroes,
        (v) => (texts.mobile.heroes = v),
      ),
    ]),
  );

  wrap.appendChild(
    group(EDITOR.texts.groups.items, [
      field(
        labels.doorLocked,
        () => texts.doorLocked,
        (v) => (texts.doorLocked = v),
      ),
      field(
        labels.keyReceived,
        () => texts.keyReceived,
        (v) => (texts.keyReceived = v),
      ),
      field(
        labels.aleReceived,
        () => texts.aleReceived,
        (v) => (texts.aleReceived = v),
      ),
      field(
        labels.itemKey,
        () => texts.items.key,
        (v) => (texts.items.key = v),
      ),
      field(
        labels.itemAle,
        () => texts.items.ale,
        (v) => (texts.items.ale = v),
      ),
      field(
        labels.promptTalk,
        () => texts.prompts.talk,
        (v) => (texts.prompts.talk = v),
      ),
      field(
        labels.promptOpenDoor,
        () => texts.prompts.openDoor,
        (v) => (texts.prompts.openDoor = v),
      ),
      field(
        labels.promptExit,
        () => texts.prompts.exitBasement,
        (v) => (texts.prompts.exitBasement = v),
      ),
    ]),
  );

  wrap.appendChild(
    group(EDITOR.texts.groups.world, [
      field(
        labels.locTavern,
        () => texts.locations.tavern,
        (v) => (texts.locations.tavern = v),
      ),
      field(
        labels.locBasement,
        () => texts.locations.basement,
        (v) => (texts.locations.basement = v),
      ),
      field(
        labels.objTalk,
        () => texts.objectives.talkToKeeper,
        (v) => (texts.objectives.talkToKeeper = v),
      ),
      field(
        labels.objBasement,
        () => texts.objectives.goToBasement,
        (v) => (texts.objectives.goToBasement = v),
      ),
      field(
        labels.objRats,
        () => texts.objectives.ratsLeft,
        (v) => (texts.objectives.ratsLeft = v),
      ),
      field(
        labels.objReturn,
        () => texts.objectives.returnToKeeper,
        (v) => (texts.objectives.returnToKeeper = v),
      ),
      field(
        labels.objDone,
        () => texts.objectives.done,
        (v) => (texts.objectives.done = v),
      ),
    ]),
  );

  wrap.appendChild(
    group(EDITOR.texts.groups.select, [
      field(
        labels.selectTitle,
        () => texts.select.title,
        (v) => (texts.select.title = v),
      ),
      field(
        labels.selectSubtitle,
        () => texts.select.subtitle,
        (v) => (texts.select.subtitle = v),
      ),
      field(
        labels.selectHint,
        () => texts.select.hint,
        (v) => (texts.select.hint = v),
      ),
      field(
        labels.selectHp,
        () => texts.select.hp,
        (v) => (texts.select.hp = v),
      ),
      field(
        labels.selectDamage,
        () => texts.select.damage,
        (v) => (texts.select.damage = v),
      ),
      field(
        labels.selectAttackSpeed,
        () => texts.select.attackSpeed,
        (v) => (texts.select.attackSpeed = v),
      ),
      field(
        labels.selectAttack,
        () => texts.select.attack,
        (v) => (texts.select.attack = v),
      ),
      field(
        labels.selectMelee,
        () => texts.select.attackKinds.melee,
        (v) => (texts.select.attackKinds.melee = v),
      ),
      field(
        labels.selectFireball,
        () => texts.select.attackKinds.fireball,
        (v) => (texts.select.attackKinds.fireball = v),
      ),
    ]),
  );

  const charLabels: Record<CharacterId, string> = {
    knight: labels.charKnight,
    greatsword: labels.charGreatsword,
    rogue: labels.charRogue,
    wizard: labels.charWizard,
  };
  const charFields: HTMLElement[] = [];
  for (const id of CHARACTER_IDS) {
    const entry = texts.characters[id];
    charFields.push(
      field(
        `${charLabels[id]} · ${labels.name}`,
        () => entry.name,
        (v) => (entry.name = v),
      ),
      field(
        `${charLabels[id]} · ${labels.tagline}`,
        () => entry.tagline,
        (v) => (entry.tagline = v),
      ),
    );
  }
  wrap.appendChild(group(EDITOR.texts.groups.characters, charFields));

  const dialogueFields: HTMLElement[] = [
    field(
      labels.speakerKeeper,
      () => texts.speakerKeeper,
      (v) => (texts.speakerKeeper = v),
    ),
    field(
      labels.dialogueNext,
      () => texts.dialogueNext,
      (v) => (texts.dialogueNext = v),
    ),
  ];
  const dialogueLabels: Record<keyof typeof texts.dialogues, string> = {
    offer: labels.offer,
    waiting: labels.waiting,
    reward: labels.reward,
    thanks: labels.thanks,
  };
  for (const id of ['offer', 'waiting', 'reward', 'thanks'] as const) {
    const area = textInput(
      texts.dialogues[id].join('\n'),
      (value) => {
        texts.dialogues[id] = value.split('\n');
        ctx.changed();
      },
      { multiline: true, rows: 3, testId: `text-dialogue-${id}` },
    );
    dialogueFields.push(row(dialogueLabels[id], area));
  }
  wrap.appendChild(group(EDITOR.texts.groups.dialogues, dialogueFields));
  return wrap;
}

export function buildJsonPanel(ctx: EditorContext): HTMLElement {
  const wrap = el('div', 'panel');
  wrap.appendChild(section(EDITOR.common.jsonTitle));
  wrap.appendChild(el('div', 'hint', EDITOR.stageHint.json));

  const area = el('textarea', 'input json-area');
  area.rows = 26;
  area.spellcheck = false;
  area.dataset.testid = 'json-area';
  area.value = JSON.stringify(ctx.draft, null, 2);
  wrap.appendChild(area);

  wrap.appendChild(
    button(
      EDITOR.actions.applyJson,
      () => {
        try {
          const parsed = parseContent(JSON.parse(area.value) as unknown);
          ctx.replaceDraft(parsed);
          ctx.setStatus(EDITOR.status.appliedJson);
        } catch (error) {
          ctx.setStatus(`${EDITOR.status.errorPrefix}${errorMessage(error)}`, true);
        }
      },
      { className: 'btn primary', testId: 'apply-json' },
    ),
  );
  return wrap;
}
