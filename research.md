# SAJU-PROJECT 리서치 보고서

## 1. 프로젝트의 현재 구조

### 1-1. 전체 아키텍처 요약
- **프론트(UI)**: Next.js App Router 기반 단일 페이지에서 입력을 받아 엔진을 직접 호출  
  - [src/app/page.tsx:1](/home/dbsgh5579/saju-project/src/app/page.tsx:1)
- **도메인 엔진**: `@/engine` 단일 진입점으로 사주 계산 수행  
  - [src/engine/index.ts:6](/home/dbsgh5579/saju-project/src/engine/index.ts:6)
- **룰/데이터 테이블**: 천간/지지, 오행 관계, 지장간, 절기 테이블, 해석 문구 테이블
  - [src/engine/tables](/home/dbsgh5579/saju-project/src/engine/tables)
- **절기 생성 스크립트**:
  - KASI API 기반 생성기: [scripts/generateSolarTerms.mjs](/home/dbsgh5579/saju-project/scripts/generateSolarTerms.mjs)
  - 오프라인 알고리즘 생성기(현재 런타임 사용 데이터 생성): [scripts/generateSolarTermsAlgorithmic.mjs](/home/dbsgh5579/saju-project/scripts/generateSolarTermsAlgorithmic.mjs)
- **검증 스크립트**:
  - 절기/경계/엔진 스모크: [scripts/smokeSolarTerms.mjs](/home/dbsgh5579/saju-project/scripts/smokeSolarTerms.mjs)
  - 해석 RULES QA 검증: [scripts/verifyRules.mjs](/home/dbsgh5579/saju-project/scripts/verifyRules.mjs)
  - 해석 결정론 추적(trace) 디버그: [scripts/debugInterpretation.mjs](/home/dbsgh5579/saju-project/scripts/debugInterpretation.mjs)
  - 엔진 단위 스모크 파일들: [src/engine/tests](/home/dbsgh5579/saju-project/src/engine/tests)

### 1-2. 폴더 단위 역할
- `src/app`: 화면 입력/결과 렌더링
- `src/engine/core`: 계산 핵심 로직(연/월/일/시주, 오행, 신강약, 십성, 해석)
- `src/engine/tables`: 도메인 상수/룰/절기 시각 데이터
- `src/engine/types`: 입출력/결과 타입
- `scripts`: 데이터 생성/검증 도구

### 1-3. 경계 규칙(의존성)
- UI에서 `@/engine`만 사용하도록 ESLint로 강제 (`core/tables/types` 직접 import 금지)
  - [eslint.config.mjs:11](/home/dbsgh5579/saju-project/eslint.config.mjs:11)

---

## 2. 주요 함수와 데이터 흐름

### 2-1. 런타임 계산 플로우 (사용자 입력 → 결과)
1. UI 입력(`birthDate`, `birthTime`, `gender`)  
   - [src/app/page.tsx:24](/home/dbsgh5579/saju-project/src/app/page.tsx:24)
2. `calculateSaju(input)` 호출  
   - [src/engine/index.ts:6](/home/dbsgh5579/saju-project/src/engine/index.ts:6)
3. `buildFourPillars(input)`에서 사주 4주 생성  
   - [src/engine/core/buildPillars.ts:19](/home/dbsgh5579/saju-project/src/engine/core/buildPillars.ts:19)
4. `calculateSajuInternal(pillars, seed)`에서 오행/신강약/십성/해석 계산  
   - [src/engine/core/calculateSaju.ts:40](/home/dbsgh5579/saju-project/src/engine/core/calculateSaju.ts:40)
5. UI가 `four_pillars`, `five_elements`, `ten_gods`, `structures.interpretation` 표시  
   - [src/app/page.tsx:111](/home/dbsgh5579/saju-project/src/app/page.tsx:111)

### 2-2. 4주 계산 상세
- **일주**: `1984-02-02 UTC = 갑자` 기준으로 날짜 차이 mod 60  
  - [src/engine/core/dayPillar.ts:253](/home/dbsgh5579/saju-project/src/engine/core/dayPillar.ts:253)
- **시주**:
  - 시지: 시간대별 매핑 테이블(`0,23시=자`)  
    - [src/engine/tables/hourPillarRules.ts:16](/home/dbsgh5579/saju-project/src/engine/tables/hourPillarRules.ts:16)
  - 시간: 일간 + 시지 인덱스 계산
    - [src/engine/core/hourPillar.ts:289](/home/dbsgh5579/saju-project/src/engine/core/hourPillar.ts:289)
- **연주**:
  - 입춘 KST 시각 기준으로 연도 절단 (`birthKstIso < ipchun ? year-1 : year`)
  - [src/engine/core/yearPillar.ts:116](/home/dbsgh5579/saju-project/src/engine/core/yearPillar.ts:116)
- **월주**:
  - 12개 절기 경계(`입춘~소한`) 구간에 따라 월지 결정
  - 연간→인월 시작천간 테이블로 월간 계산
  - [src/engine/core/monthPillar.ts:174](/home/dbsgh5579/saju-project/src/engine/core/monthPillar.ts:174)

### 2-3. 절기 데이터 접근
- 런타임은 `SOLAR_TERMS_1900_2050` 정적 테이블만 읽음  
  - [src/engine/core/solarTerms.ts:340](/home/dbsgh5579/saju-project/src/engine/core/solarTerms.ts:340)
- 실제 파일은 1900~2051 포함(다음해 소한 참조 목적)  
  - [src/engine/tables/solarTerms_1900_2050.ts:83](/home/dbsgh5579/saju-project/src/engine/tables/solarTerms_1900_2050.ts:83)

### 2-4. 오행/신강약/십성/해석
- **오행 집계**: 4주 천간(가중치1.0) + 지장간(1.0/0.5/0.3)  
  - [src/engine/core/elementCounter.ts:174](/home/dbsgh5579/saju-project/src/engine/core/elementCounter.ts:174)
- **신강약**: `support = 일간오행 + 생조오행`, `pressure = 극받는오행`, `support>=pressure => strong`  
  - [src/engine/core/strengthCalculator.ts:136](/home/dbsgh5579/saju-project/src/engine/core/strengthCalculator.ts:136)
- **십성**: 일간 vs 각 기둥 천간의 오행 생극+음양으로 판정  
  - [src/engine/core/tenGods.ts:220](/home/dbsgh5579/saju-project/src/engine/core/tenGods.ts:220)
- **해석문 생성**:
  - seed 해시 기반 deterministic 선택
  - `debugTrace` 옵션 활성화 시, 선택 과정(`conditionKey`, `ruleId`, `selectedIndex`, `offset`)을 기록
  - 오행 편차(`max-min >= 1.5`)로 balanced/skewed 분기
  - 결과를 섹션(요약/성향/일학업/관계/조언/운세)으로 매핑
  - [src/engine/core/interpretationEngine.ts:93](/home/dbsgh5579/saju-project/src/engine/core/interpretationEngine.ts:93)
  - 결과 타입: `EngineResult.debugTrace?` optional 필드로 노출
  - [src/engine/types/result.ts:16](/home/dbsgh5579/saju-project/src/engine/types/result.ts:16)

---

## 3. 절기 데이터 생성/검증 흐름

### 3-1. KASI API 생성기
- 기본 범위: 1990~2035  
  - [scripts/generateSolarTerms.mjs:6](/home/dbsgh5579/saju-project/scripts/generateSolarTerms.mjs:6)
- 환경변수: `DATA_GO_KR_SERVICE_KEY` 우선, `KASI_SERVICE_KEY` fallback  
  - [scripts/generateSolarTerms.mjs:111](/home/dbsgh5579/saju-project/scripts/generateSolarTerms.mjs:111)
- 월별 API 응답(JSON/XML) 정규화 후 `ipchunKST.ts`, `jeolgiBoundariesKST.ts` 생성  
  - [scripts/generateSolarTerms.mjs:475](/home/dbsgh5579/saju-project/scripts/generateSolarTerms.mjs:475)

### 3-2. 오프라인 알고리즘 생성기
- 기본 범위: 1900~2051 (2052 참조 없이 월경계 계산 가능한 최소 trailing year 반영)  
  - [scripts/generateSolarTermsAlgorithmic.mjs:6](/home/dbsgh5579/saju-project/scripts/generateSolarTermsAlgorithmic.mjs:6)
- 태양 황경 근사 + bracket + bisection으로 24절기 UTC/KST 생성  
  - [scripts/generateSolarTermsAlgorithmic.mjs](/home/dbsgh5579/saju-project/scripts/generateSolarTermsAlgorithmic.mjs)

### 3-3. 현재 런타임과의 연결 상태
- **중요**: 런타임은 `solarTerms_1900_2050.ts`만 사용.
- `src/engine/tables/solarTerms/ipchunKST.ts`, `jeolgiBoundariesKST.ts`는 현재 참조되지 않음(사실상 비활성 경로).  
  - [src/engine/tables/solarTerms/ipchunKST.ts](/home/dbsgh5579/saju-project/src/engine/tables/solarTerms/ipchunKST.ts)
  - [src/engine/tables/solarTerms/jeolgiBoundariesKST.ts](/home/dbsgh5579/saju-project/src/engine/tables/solarTerms/jeolgiBoundariesKST.ts)

### 3-4. 해석 RULES QA 검증 체인
- 목적: 심리 70 / 운세 30 방향으로 RULES 문구를 확장할 때 품질 회귀(빈 텍스트/중복/충돌 후보/다양성 저하)를 사전에 탐지.
- 스크립트: [scripts/verifyRules.mjs](/home/dbsgh5579/saju-project/scripts/verifyRules.mjs)
- 검증 항목:
  - 필수 필드(`section`, `text`) 누락/타입 오류
  - 공백/빈 문자열 텍스트
  - 동일 condition group 내 완전 중복 문장
  - 동일 group 내 다중 section 혼재(충돌 후보, WARN)
  - 선택지 1개 그룹(다양성 부족) 리포트
- 운영 커맨드:
  - `npm run verify:rules`
  - JSON 리포트 필요 시: `node scripts/verifyRules.mjs --out scripts/_debug/rules_report.json`

### 3-5. Deterministic Debug Trace
- 목적: 동일 입력에서 동일 해석이 **왜** 선택되었는지 재현 가능/설명 가능하게 만드는 운영 디버깅 도구.
- 원칙: `debugTrace` on/off는 해석 결과(`structures.interpretation.items`)를 바꾸지 않으며, 추적 정보만 추가한다.

스키마 요약:
- `EngineResult.debugTrace?` (optional)
- `InterpretationDebugTrace` 주요 필드:
  - `seed`, `seedHash`
  - 입력 기반 요약: `dominantElement`, `lackElement`, `balanceKey`, `dominantTenGodGroup`
  - `steps` (7단계): `summary`, `dominant`, `balance`, `tenGod`, `lack`, `advice`, `fortune`
  - 각 step 기록: `conditionKey`, `ruleId`, `offset`, `selectedIndex`, `poolSize`, `section`, `text`

운영 커맨드:
- 기본 입력(생년월일/시간/성별)
  - `npm run debug:interpretation -- --birthDate 1998-02-04 --birthTime 09:30 --gender M`
- MBTI 포함 입력
  - `npm run debug:interpretation -- --birthDate 1998-02-04 --birthTime 09:30 --gender M --mbti INTJ`
- 출력 형식: JSON
- 활용 용도: 버그 리포트 첨부, 선택 경로 재현, QA 비교(동일 입력 회귀 확인)

---

## 4. 만세력/캘린더 연동 시 고려해야 할 기존 로직 제약

1. **유효 지원 시점이 “연도”가 아니라 “경계 시각” 기준**
- 데이터 연도 키는 1900~2051이지만, 실제 계산 가능 구간은 월주 로직 때문에 제한됨.
- 실측 결과:
  - `1900-01-20` 실패 (`Missing solar terms table for year: 1899`)
  - `2051-01-10` 실패 (`Missing solar terms table for year: 2052`)
- 즉, 사실상 **1900년 입춘 이후 ~ 2050년 말** 중심으로 봐야 안전.

2. **시간대가 KST(+09:00)로 고정**
- 연주/월주 경계 비교는 `YYYY-MM-DDTHH:mm:00+09:00` 문자열 비교로 처리.
- 입력이 다른 시간대/UTC 기준이면 오판정 가능.
- 캘린더 연동 시 내부 표준시를 KST로 강제하거나 명시 변환 필요.

3. **시간 입력은 `HH:mm`만 허용, 초 단위 없음**
- 경계 직전/직후 정밀 판정(초 단위)에는 한계.
- 실제 절기 테이블은 초 포함인데 입력은 분 단위로 truncation됨.

4. **야자시(23시) 일주 교체 규칙 미반영**
- 시지는 23시=자로 처리하지만, 일주 계산은 `birthDate`만 사용(자시 일자 교체 전통 규칙 미적용).
- 전통 규칙을 요구하는 서비스라면 day rollover 정책 확장이 필요.

5. **신강약/십성 모델 단순화**
- 신강약: support vs pressure 1축 비교만 사용.
- 십성: 천간 4개만 요약, 지지/지장간 십성 분해 없음.
- 만세력 고급 해석(격국/용신/대운/세운) 연결 전에 모델 확장 필요.

6. **해석(문구) 엔진은 deterministic이지만 점술 규칙기반이라기보다 선택기반**
- seed(`birthDate|birthTime|gender|mbti`)로 문구 선택.
- `mbti`는 계산값에 영향 없고 해석 텍스트 선택에만 영향.
- `운세`는 현재 항상 `관성` 그룹에서 선택됨(지배 그룹과 무관).
  - [src/engine/core/interpretationEngine.ts:115](/home/dbsgh5579/saju-project/src/engine/core/interpretationEngine.ts:115)

7. **KASI API 생성 경로와 런타임 경로가 분리**
- 운영에서 KASI 최신값 반영이 필요하면 `solarTerms_1900_2050.ts` 생성/교체 파이프라인을 명확히 통합해야 함.
- 현재는 KASI 생성 스크립트 결과가 런타임 미사용.

8. **클라이언트 번들 크기 리스크**
- `page.tsx`가 `"use client"` + `@/engine` 직접 import 구조이므로 절기 대형 테이블이 클라이언트 번들에 포함될 가능성이 큼.
- 캘린더 기능 확장 시 초기 로딩/메모리 영향 점검 필요.

---

## 5. 검증 결과(실행 기반)

- `npm run smoke:solar-terms` 통과
- `npm run lint` 통과
- `npm run verify:rules` 통과
- `npm run debug:interpretation -- --birthDate 1998-02-04 --birthTime 09:30 --gender M` 실행 확인
- debugTrace on/off 해석 텍스트 동일성 확인(`same-interpretation-items`)
- `npm run build` 실패: 네트워크 제한으로 Google Fonts(Geist) fetch 실패  
  - 코드 로직 오류라기보다 환경(외부 접속) 이슈

권장 체크리스트(검증 레이어):
- 정적 품질: `npm run lint`
- 절기/엔진 회귀: `npm run smoke:solar-terms`
- RULES 품질: `npm run verify:rules`
- 해석 추적 동일성: debugTrace on/off 결과의 `structures.interpretation.items` 동일 여부 확인

---

## 6. 결론

현재 SAJU-PROJECT는 **“입력 즉시 클라이언트에서 4주+기초 해석을 계산하는 엔진”** 구조이며, 핵심 정확도는 **절기 경계 테이블 품질 + KST 경계 처리**에 크게 의존합니다.  
만세력/캘린더 연동을 확장할 때는 특히 아래 3개를 우선 정비해야 합니다.

1. **지원 구간 명세화**: “1900 입춘 이후 ~ 2050년 말” 식으로 API/UX에서 명확화  
2. **시간 규칙 명세화**: KST 고정, 자시 일자 교체 정책(적용/미적용) 결정  
3. **데이터 파이프라인 일원화**: KASI 생성 데이터와 런타임 테이블 연결 전략 확정
