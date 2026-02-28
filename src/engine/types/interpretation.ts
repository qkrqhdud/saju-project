export type InterpretationSection =
  | "요약"
  | "성향"
  | "일/학업"
  | "관계"
  | "조언"
  | "운세";

export type InterpretationItem = {
  section: InterpretationSection;
  text: string;
  tags?: string[];
};

export type InterpretationResult = {
  items: InterpretationItem[];
};
