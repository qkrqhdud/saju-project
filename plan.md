# 십성(十星) 분석 결과 화면 렌더링 구현 계획 (Plan)

## 1. 목표와 범위

### 목표
- 현재 `ten_gods`를 단순 key/value 표로 노출하는 상태에서, 사용자에게 의미 있는 **십성 분석 패널**을 제공한다.
- 기존 엔진 계산 결과를 최대한 재사용하고, UI 계층에서 해석 가공을 최소화한다.

### 범위 (이번 계획 기준)
- 엔진 결과에 `ten_gods_analysis`(요약/분포/핵심포인트) 구조를 추가
- 화면에 `십성 분석 카드/배지/요약문` 렌더링
- 기존 `ten_gods` 표는 유지(하위 호환)

### 비범위
- 대운/세운/신살 신규 계산
- 전문가급 명리 규칙(지장간 십성 전개, 합충형해 등) 전면 도입

---

## 2. 수정/생성 파일 경로 (정확 경로)

## 수정 예정
- `/home/dbsgh5579/saju-project/src/engine/types/result.ts`
- `/home/dbsgh5579/saju-project/src/engine/core/calculateSaju.ts`
- `/home/dbsgh5579/saju-project/src/app/page.tsx`
- `/home/dbsgh5579/saju-project/src/app/page.module.css`

## 신규 생성 예정
- `/home/dbsgh5579/saju-project/src/engine/core/tenGodAnalysis.ts`
- `/home/dbsgh5579/saju-project/src/engine/tables/tenGodAnalysisRules.ts`

## (선택) 테스트 보강
- `/home/dbsgh5579/saju-project/src/engine/tests/tenGodAnalysis.smoke.ts`

---

## 3. 접근 방식 상세 (수도코드 포함)

## 3-1. 엔진 계층에서 분석 결과 생성

핵심 아이디어:
- 기존 `ten_gods`(연/월/일/시 천간 기반)를 입력으로 받아
- 십성 그룹 카운트, 지배 그룹, 균형도, 핵심 문구를 계산
- 결과를 `EngineResult`에 추가 필드로 넣는다.

### 신규 타입 설계 (result.ts)
```ts
type TenGodGroup = "관성" | "재성" | "식상" | "인성" | "비겁";

type TenGodAnalysis = {
  dominant_group: TenGodGroup;
  group_counts: Record<TenGodGroup, number>; // 합계 4
  balance: "balanced" | "skewed";          // ex. 최대-최소 >= 2
  highlights: string[];                      // 요약 bullet
  cautions: string[];                        // 주의점 bullet
};

// EngineResult 확장
ten_gods_analysis: TenGodAnalysis | null;
```

### 분석 로직 (tenGodAnalysis.ts)
```ts
function analyzeTenGods(tenGodSummary, seed): TenGodAnalysis {
  // 1) 십성 -> 그룹 변환
  // 2) 그룹 카운트 집계 (관성/재성/식상/인성/비겁)
  // 3) dominant_group 결정 (동률 시 고정 우선순위)
  // 4) balance 판정 (max-min 임계값)
  // 5) rules 테이블 + seed로 highlights/cautions 선택
  // 6) 구조체 반환
}
```

### `calculateSajuInternal` 연결 (calculateSaju.ts)
```ts
const dayTenGods = {...}; // 기존 유지
const tenGodAnalysis = analyzeTenGods(dayTenGods, seed);

return {
  ...baseResult,
  ten_gods: dayTenGods,
  ten_gods_analysis: tenGodAnalysis,
  structures: { interpretation: interpret(baseResult, seed) },
};
```

주의:
- `interpret(baseResult, seed)`가 `baseResult`를 입력으로 받는 구조이므로,
  `ten_gods_analysis`를 `interpret`에 직접 의존시키지 않거나,
  필요시 `interpret` 시그니처를 바꾸지 않는 방향이 안전.

---

## 3-2. 룰 테이블 분리 (tenGodAnalysisRules.ts)

목적:
- 분석 문구를 로직 코드와 분리해 유지보수/로컬라이징 용이성 확보

```ts
export const TEN_GOD_ANALYSIS_RULES = {
  dominant: {
    관성: { highlights: [...], cautions: [...] },
    재성: { highlights: [...], cautions: [...] },
    식상: { highlights: [...], cautions: [...] },
    인성: { highlights: [...], cautions: [...] },
    비겁: { highlights: [...], cautions: [...] },
  },
  balance: {
    balanced: [...],
    skewed: [...],
  },
};
```

---

## 3-3. UI 렌더링 구조 (page.tsx / page.module.css)

현재 상태:
- `ten_gods`를 문자열 테이블로만 출력

개선안:
- 기존 테이블 아래에 `십성 분석` 섹션 추가
- 표시 항목:
  - 지배 그룹 (badge)
  - 그룹 분포 (5개 칩 + count)
  - 핵심 포인트(highlights)
  - 유의 포인트(cautions)

```tsx
const tenGodAnalysis = result?.ten_gods_analysis;

{tenGodAnalysis ? (
  <section className={styles.tenGodAnalysis}>
    <h3>십성 분석</h3>
    <p>지배 성향: <strong>{tenGodAnalysis.dominant_group}</strong></p>

    <div className={styles.groupChips}>
      {Object.entries(tenGodAnalysis.group_counts).map(([group, count]) => (
        <span key={group} className={styles.groupChip}>{group} {count}</span>
      ))}
    </div>

    <ul>{tenGodAnalysis.highlights.map(...)}</ul>
    <ul>{tenGodAnalysis.cautions.map(...)}</ul>
  </section>
) : null}
```

스타일 포인트:
- 기존 카드 스타일 재사용 (`border`, `radius`, `padding` 일관)
- 모바일에서 칩 wrap 처리
- 시각적 강조는 `dominant_group` 배지 한 곳에만 집중

---

## 3-4. 테스트/검증 계획

최소 검증:
- `npm run lint`
- `npm run smoke:solar-terms` (회귀 확인용)
- 신규 smoke(선택): `analyzeTenGods` 결과 구조/합계/동률 우선순위 검증

신규 smoke 예시:
```ts
assert(sum(group_counts) === 4);
assert(dominant_group in [관성, 재성, 식상, 인성, 비겁]);
assert(["balanced","skewed"].includes(balance));
```

---

## 4. 예상 부작용 / 트레이드오프

1. **타입 변경 파급**
- `EngineResult` 확장으로, 결과 타입을 직접 가정한 코드에서 컴파일 영향 가능
- 완화: `ten_gods_analysis`를 nullable로 추가해 점진적 적용

2. **해석 중복 가능성**
- 기존 `structures.interpretation`과 신규 `ten_gods_analysis` 문구가 의미 중복될 수 있음
- 완화: 십성 섹션은 "구조적 요약" 위주로, 기존 해석은 "서술형" 유지

3. **클라이언트 번들 증가**
- 룰 테이블이 커질수록 번들 증가
- 완화: 룰 텍스트 최소화, 필요시 서버 컴포넌트 분리 검토

4. **정확도 기대치 상승 리스크**
- UI가 풍부해질수록 사용자는 고급 명리 정확도를 기대할 수 있음
- 완화: 문구 톤을 "경향/참고"로 유지하고 결정론적 진단처럼 보이지 않게 설계

5. **동률 처리 정책 논쟁 가능성**
- dominant group 동률 시 우선순위 고정은 해석 논쟁 여지
- 완화: 우선순위를 상수로 명시하고 문서화

---

## 5. 단계별 체크리스트

- [ ] `TenGodAnalysis` 타입을 `result.ts`에 추가하고 `EngineResult` 확장
- [ ] `tenGodAnalysisRules.ts` 생성 (지배그룹별 highlights/cautions 문구 정의)
- [ ] `tenGodAnalysis.ts` 생성 (집계/우선순위/균형판정/seed선택 로직)
- [ ] `calculateSaju.ts`에서 `ten_gods_analysis` 계산 및 결과 포함
- [ ] `page.tsx`에 십성 분석 섹션 렌더링 추가
- [ ] `page.module.css`에 분석 섹션 스타일 추가
- [ ] (선택) `tenGodAnalysis.smoke.ts` 작성
- [ ] `npm run lint` 실행
- [ ] `npm run smoke:solar-terms` 실행
- [ ] 경계 케이스(동률, 특정 그룹 편중, 결과 null 방어) 수동 점검

---

## 6. 구현 순서 제안

1. 엔진 타입/로직(백엔드 성격) 먼저 안정화
2. UI 표시 추가
3. 테스트/검증으로 회귀 확인
4. 문구 품질/톤 조정

이 순서가 안전한 이유:
- 계산 결과 스키마가 먼저 고정되어야 UI가 흔들리지 않음
- 기존 화면/엔진 경계(`@/engine` 단일 import 정책)도 자연스럽게 유지 가능
