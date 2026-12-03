import { describe, expect, it } from 'vitest';
import { listForSession } from '../../core/exerciseLists';
import { createSession } from '../../core/session';
import {
  PRACTICE_EXERCISES,
  TUTORIAL_START,
  type TutorialEvent,
  type TutorialState,
  aimInstructions,
  bowInstructions,
  VR_PAUSE_HINT,
  isPracticeAnswerRight,
  nextTutorialState,
  shootInstructions,
} from './tutorialSteps';

const run = (events: readonly TutorialEvent[], from: TutorialState = TUTORIAL_START) =>
  events.reduce(nextTutorialState, from);

describe('tutorial steps', () => {
  it('goes offer, aim, shoot, two practice multiplications, ready and then the game', () => {
    const steps: string[] = [];
    let state = TUTORIAL_START;
    for (const event of ['watch', 'aimed', 'shot', 'answered', 'answered', 'start'] as const) {
      state = nextTutorialState(state, event);
      steps.push(`${state.step}${state.step === 'practice' ? state.practice : ''}`);
    }
    expect(steps).toEqual(['aim', 'shoot', 'practice0', 'practice1', 'ready', 'play']);
  });

  it('can be skipped from every step', () => {
    const states = [
      TUTORIAL_START,
      run(['watch']),
      run(['watch', 'aimed']),
      run(['watch', 'aimed', 'shot']),
      run(['watch', 'aimed', 'shot', 'answered', 'answered']),
    ];
    for (const state of states) {
      expect(nextTutorialState(state, 'skip').step).toBe('play');
    }
  });

  it('ignores events that do not belong to the current step', () => {
    expect(run(['shot', 'answered', 'start'])).toEqual(TUTORIAL_START);
    expect(run(['watch', 'shot']).step).toBe('aim');
    expect(run(['watch', 'aimed', 'answered']).step).toBe('shoot');
  });
});

describe('practice', () => {
  it('uses easy multiplications with their answer among the options', () => {
    expect(PRACTICE_EXERCISES.length).toBeGreaterThanOrEqual(1);
    expect(PRACTICE_EXERCISES.length).toBeLessThanOrEqual(2);
    for (const { factorA, factorB, answer, options } of PRACTICE_EXERCISES) {
      expect(answer).toBe(factorA * factorB);
      expect(options).toContain(answer);
      expect(new Set(options).size).toBe(4);
    }
  });

  it('checks answers without a clock or a session', () => {
    const [first] = PRACTICE_EXERCISES;
    expect(isPracticeAnswerRight(first, first.answer)).toBe(true);
    expect(
      isPracticeAnswerRight(
        first,
        first.options.find((o) => o !== first.answer)!,
      ),
    ).toBe(false);
  });

  it('does not count: the session that starts afterwards has no answers', () => {
    run(['watch', 'aimed', 'shot', 'answered', 'answered', 'start']);
    const session = createSession(listForSession('2-5-10', 1));
    expect(session.answers).toHaveLength(0);
    expect(session.status).toBe('inProgress');
    expect(session.questionShownAt).toBeUndefined();
  });
});

describe('instructions', () => {
  it('explain the input in use', () => {
    expect(aimInstructions('mouse').join(' ')).toMatch(/mouse/);
    expect(aimInstructions('touch').join(' ')).toMatch(/joystick/);
    expect(aimInstructions('xr').join(' ')).toMatch(/control/);
    expect(shootInstructions('mouse').join(' ')).toMatch(/clic/);
    expect(shootInstructions('touch').join(' ')).toMatch(/Disparar/);
    expect(shootInstructions('xr').join(' ')).toMatch(/gatillo/);
  });

  it('mention pinching the fingers in VR, for hand tracking', () => {
    expect(shootInstructions('xr').join(' ')).toMatch(/dedos/);
    expect(aimInstructions('xr').join(' ')).toMatch(/manos/);
  });
});

describe('bow instructions (immersive mode)', () => {
  it('say how to take the string with the drawing hand, pull back, look and let go', () => {
    expect(bowInstructions('aim', 'right').join(' ')).toMatch(/mano derecha/);
    expect(bowInstructions('aim', 'left').join(' ')).toMatch(/mano izquierda/);
    expect(bowInstructions('aim', 'right').join(' ')).toMatch(/dedos/);
    const shoot = bowInstructions('shoot', 'right').join(' ');
    expect(shoot).toMatch(/Jala hacia atrás/);
    expect(shoot).toMatch(/línea/);
    expect(shoot).toMatch(/suelta/);
  });
});

describe('pause hint (immersive mode)', () => {
  it('names the face buttons, not the trigger that draws the string', () => {
    for (const name of ['A', 'B', 'X', 'Y']) {
      expect(VR_PAUSE_HINT).toContain(name);
    }
    expect(VR_PAUSE_HINT).not.toMatch(/gatillo/);
  });
});
