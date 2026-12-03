import type { Exercise } from '../../core/types';
import type { InputModality } from '../../input/modality';

/**
 * The tutorial as a small state machine, apart from the 3D scene so it can be tested. It
 * never touches a game session: the practice is not recorded and has no timer.
 */
export type TutorialStep = 'offer' | 'aim' | 'shoot' | 'practice' | 'ready' | 'play';

export interface TutorialState {
  readonly step: TutorialStep;
  /** Which practice multiplication is on screen (0 or 1). */
  readonly practice: number;
}

export type TutorialEvent =
  | 'watch' // "Ver tutorial"
  | 'skip' // "Omitir", available at every step
  | 'aimed' // the reticle rested on the practice target
  | 'shot' // the practice target was hit
  | 'answered' // the feedback of a practice multiplication ended
  | 'start'; // "¡A jugar!"

/** Easy multiplications for practice only; they are never part of a session. */
export const PRACTICE_EXERCISES: readonly Exercise[] = [
  { factorA: 2, factorB: 2, answer: 4, options: [2, 4, 6, 8] },
  { factorA: 5, factorB: 2, answer: 10, options: [10, 15, 5, 20] },
];

export const TUTORIAL_START: TutorialState = { step: 'offer', practice: 0 };

export function nextTutorialState(state: TutorialState, event: TutorialEvent): TutorialState {
  if (event === 'skip') {
    return { ...state, step: 'play' };
  }
  switch (state.step) {
    case 'offer':
      return event === 'watch' ? { ...state, step: 'aim' } : state;
    case 'aim':
      return event === 'aimed' ? { ...state, step: 'shoot' } : state;
    case 'shoot':
      return event === 'shot' ? { step: 'practice', practice: 0 } : state;
    case 'practice':
      if (event !== 'answered') {
        return state;
      }
      return state.practice + 1 < PRACTICE_EXERCISES.length
        ? { ...state, practice: state.practice + 1 }
        : { ...state, step: 'ready' };
    case 'ready':
      return event === 'start' ? { ...state, step: 'play' } : state;
    case 'play':
      return state;
  }
}

/** Whether the chosen option is right; no time is measured in the practice. */
export function isPracticeAnswerRight(exercise: Exercise, chosen: number): boolean {
  return chosen === exercise.answer;
}

/** How to move the reticle, in words for children of 8 or 9, for the input in use. */
export function aimInstructions(modality: InputModality): string[] {
  switch (modality) {
    case 'mouse':
      return ['Mueve el mouse para mover la mira.', 'Pon la mira sobre la diana.'];
    case 'touch':
      return ['Mueve el joystick de la derecha', 'para mover la mira hasta la diana.'];
    case 'xr':
      return [
        'Apunta con el control para mover la mira.',
        'Si usas las manos, apunta con la mano.',
      ];
  }
}

export function shootInstructions(modality: InputModality): string[] {
  switch (modality) {
    case 'mouse':
      return ['¡Muy bien! Ahora haz clic', 'para disparar a la diana.'];
    case 'touch':
      return ['¡Muy bien! Ahora toca el botón', 'Disparar para lanzar la flecha.'];
    case 'xr':
      return ['¡Muy bien! Jala el gatillo para disparar.', 'Con las manos, junta los dedos.'];
  }
}

const HAND_WORDS = { right: 'derecha', left: 'izquierda' } as const;

/**
 * The same two first steps with the immersive bow: take the string with the drawing hand
 * (the main hand of the settings), then pull back, look at the line and let go.
 */
export function bowInstructions(step: 'aim' | 'shoot', drawingHand: 'right' | 'left'): string[] {
  const hand = HAND_WORDS[drawingHand];
  return step === 'aim'
    ? [`Acerca tu mano ${hand} a la cuerda del arco`, 'y aprieta el gatillo (o junta los dedos).']
    : ['¡Muy bien! Jala hacia atrás, mira la línea', 'blanca y suelta el gatillo para disparar.'];
}

/** One line in the immersive tutorial on how to pause with the controllers. */
export const VR_PAUSE_HINT = 'Para pausar, aprieta A, B, X o Y.';
