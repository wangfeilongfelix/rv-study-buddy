import { WordRootEntry } from '../types';
import { WORD_ROOTS_TRAVEL } from './wordRootsTravel';
import { WORD_ROOTS_PART_1 } from './wordRootsPart1';
import { WORD_ROOTS_PART_2 } from './wordRootsPart2';

export const DEFAULT_WORD_ROOTS: WordRootEntry[] = [
  ...WORD_ROOTS_TRAVEL,
  ...WORD_ROOTS_PART_1,
  ...WORD_ROOTS_PART_2,
];

export const ROOT_CATEGORIES = [
  '全部',
  '旅游探索',
  '动作感知',
  '方向移动',
  '表达思维',
  '构建变化',
  '自然人文',
] as const;
