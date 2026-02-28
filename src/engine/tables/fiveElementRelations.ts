import type { Element } from "@/engine/tables/basics";

export const ELEMENT_GENERATES: Record<Element, Element> = {
  목: "화",
  화: "토",
  토: "금",
  금: "수",
  수: "목",
};

export const ELEMENT_CONTROLS: Record<Element, Element> = {
  목: "토",
  화: "금",
  토: "수",
  금: "목",
  수: "화",
};

export const ELEMENT_GENERATED_BY: Record<Element, Element> = {
  목: "수",
  화: "목",
  토: "화",
  금: "토",
  수: "금",
};

export const ELEMENT_CONTROLLED_BY: Record<Element, Element> = {
  목: "금",
  화: "수",
  토: "목",
  금: "화",
  수: "토",
};
