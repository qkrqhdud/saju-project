"use client";

import { useState } from "react";
import { calculateSaju } from "@/engine";
import styles from "./page.module.css";

const INTERPRETATION_SECTIONS = [
  "요약",
  "성향",
  "일/학업",
  "관계",
  "조언",
  "운세",
] as const;
const INTERPRETATION_HIGHLIGHTS = ["요약", "조언", "운세"] as const;
const INTERPRETATION_DETAILS = ["성향", "일/학업", "관계"] as const;

export default function Home() {
  type SajuResult = ReturnType<typeof calculateSaju>;
  type InterpretationItem = NonNullable<
    NonNullable<SajuResult["structures"]>["interpretation"]
  >["items"][number];

  const [birthDate, setBirthDate] = useState("1990-01-01");
  const [birthTime, setBirthTime] = useState("12:00");
  const [gender, setGender] = useState<"M" | "F">("M");
  const [result, setResult] = useState<SajuResult | null>(null);

  const formatted =
    result == null
      ? null
      : Object.fromEntries(
          Object.entries(result.five_elements).map(([k, v]) => [
            k,
            Math.round(Number(v) * 10) / 10,
          ]),
        );
  const tenGodRows = result == null ? [] : Object.entries(result.ten_gods);
  const interpretationItems: InterpretationItem[] =
    result?.structures?.interpretation?.items ?? [];
  const interpretationBySection =
    INTERPRETATION_SECTIONS.reduce<Record<(typeof INTERPRETATION_SECTIONS)[number], string[]>>(
      (acc, section) => {
        acc[section] = interpretationItems
          .filter((item) => item.section === section)
          .map((item) => item.text);
        return acc;
      },
      {
        요약: [],
        성향: [],
        "일/학업": [],
        관계: [],
        조언: [],
        운세: [],
      },
    );

  function handleAnalyze(): void {
    setResult(
      calculateSaju({
        birthDate,
        birthTime,
        gender,
      }),
    );
  }

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.intro}>
          <h1>Saju Engine Preview</h1>
        </div>

        <div className={styles.form}>
          <label className={styles.field}>
            <span>Birth Date</span>
            <input
              type="date"
              value={birthDate}
              onChange={(event) => setBirthDate(event.target.value)}
            />
          </label>

          <label className={styles.field}>
            <span>Birth Time</span>
            <input
              type="time"
              value={birthTime}
              onChange={(event) => setBirthTime(event.target.value)}
            />
          </label>

          <label className={styles.field}>
            <span>Gender</span>
            <select
              value={gender}
              onChange={(event) => setGender(event.target.value as "M" | "F")}
            >
              <option value="M">M</option>
              <option value="F">F</option>
            </select>
          </label>

          <button type="button" className={styles.analyzeButton} onClick={handleAnalyze}>
            분석하기
          </button>
        </div>

        {result != null && formatted != null ? (
          <section className={styles.result}>
            <p>
              <strong>strength:</strong> {result.strength}
            </p>

            <table className={styles.table}>
              <thead>
                <tr>
                  <th>사주</th>
                  <th>천간</th>
                  <th>지지</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>year</td>
                  <td>{result.four_pillars.year.stem}</td>
                  <td>{result.four_pillars.year.branch}</td>
                </tr>
                <tr>
                  <td>month</td>
                  <td>{result.four_pillars.month.stem}</td>
                  <td>{result.four_pillars.month.branch}</td>
                </tr>
                <tr>
                  <td>day</td>
                  <td>{result.four_pillars.day.stem}</td>
                  <td>{result.four_pillars.day.branch}</td>
                </tr>
                <tr>
                  <td>hour</td>
                  <td>{result.four_pillars.hour.stem}</td>
                  <td>{result.four_pillars.hour.branch}</td>
                </tr>
              </tbody>
            </table>

            <table className={styles.table}>
              <thead>
                <tr>
                  <th>오행</th>
                  <th>값</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(formatted).map(([element, value]) => (
                  <tr key={element}>
                    <td>{element}</td>
                    <td>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <table className={styles.table}>
              <thead>
                <tr>
                  <th>ten_gods</th>
                  <th>값</th>
                </tr>
              </thead>
              <tbody>
                {tenGodRows.map(([key, value]) => (
                  <tr key={key}>
                    <td>{key}</td>
                    <td>{String(value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {result.structures?.interpretation?.items ? (
              <section className={styles.interpretation}>
                <div className={styles.highlightGrid}>
                  {INTERPRETATION_HIGHLIGHTS.map((section) => (
                    <article key={section} className={styles.highlightCard}>
                      <h3>{section}</h3>
                      <p>{(interpretationBySection[section] ?? [])[0] ?? "-"}</p>
                    </article>
                  ))}
                </div>

                {INTERPRETATION_DETAILS.map((section) => (
                  <article key={section} className={styles.interpretationCard}>
                    <h3>{section}</h3>
                    <ul>
                      {(interpretationBySection[section] ?? []).map((text) => (
                        <li key={`${section}-${text}`}>{text}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </section>
            ) : null}
          </section>
        ) : null}
      </main>
    </div>
  );
}
