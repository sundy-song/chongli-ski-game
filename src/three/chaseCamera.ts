export type ChaseCamera =
  | 'chase'
  | 'first'
  | 'tip'
  | 'snow'
  | 'overhead'
  | 'left'
  | 'right'
  | 'front'
  | 'tele';

export const CHASE_CAMERAS: { id: ChaseCamera; label: string }[] = [
  { id: 'chase', label: '追尾' },
  { id: 'first', label: '第一人称' },
  { id: 'tip', label: '雪板尖' },
  { id: 'snow', label: '贴雪' },
  { id: 'overhead', label: '俯瞰' },
  { id: 'left', label: '左侧' },
  { id: 'right', label: '右侧' },
  { id: 'front', label: '正面' },
  { id: 'tele', label: '远摄' },
];
