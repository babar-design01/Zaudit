import type { Post } from '../blog';
import * as clickable from './clickable-div-keyboard-accessibility';
import * as contrast from './color-contrast-ratio-wcag';
import * as fullpage from './full-page-ux-audit-above-the-fold';
import * as goals from './ux-audit-goals-and-the-score';
import * as manual from './what-automated-ux-audits-cant-check';
import * as scoring from './how-ux-audit-score-is-calculated';
import * as layoutshift from './cumulative-layout-shift-fix';
import * as heuristics from './heuristic-evaluation-website';
import * as targets from './tap-target-size-guidelines';
import * as wcag22 from './wcag-2-2-new-success-criteria';
import * as zeeframes from './zeeframes-ux-audit-to-redesign';
import * as bounce from './why-is-my-bounce-rate-high';

/*
 * Articles kept one per file, each exporting its `post`. Listed newest first;
 * blog.ts puts them ahead of the older articles it holds itself.
 */
const FILES: { post: Post }[] = [bounce, scoring, goals, manual, fullpage, clickable, zeeframes, heuristics, layoutshift, targets, contrast, wcag22];

export const NEW_POSTS: Post[] = FILES.map((f) => f.post);
