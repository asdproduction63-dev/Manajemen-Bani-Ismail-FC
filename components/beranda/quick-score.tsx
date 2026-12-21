"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Field } from "@/components/admin/field";
import { ScoreForm, type ScoreFormValues } from "@/components/admin/score-form";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import { sendAdmin, type SaveResult } from "@/lib/admin-api";
import { formatShortDay, formatTime, todayInJakarta } from "@/lib/format";
import { MAX_ID } from "@/lib/id";
import { toLocalInput } from "@/lib/local-time";
import type { GoalInput } from "@/lib/match-goals";
import { MATCH_STATUS_LABEL, matchOutcome } from "@/lib/match-status";
import type { Transfer } from "@/lib/transfers";
import type {
  AdminMatch,
  Match,
  MatchGoal,
  SquadPlayer,
  Team,
} from "@/lib/types";

/** Id sementara untuk laga baru yang belum tersimpan; tidak pernah dikirim. */
const DRAFT_ID = MAX_ID;

type Step =
  | { kind: "pick" }
  | { kind: "existing"; id: number }
  | { kind: "new"; match: Match };

const matchName = (match: Match) =>
  `${match.homeTeam.name} lawan ${match.awayTeam.name}`;

/**
 * Laga yang biasanya dicatat admin di lapangan: semua laga hari ini, ditambah
 * laga hari sebelumnya yang masih berlangsung atau belum ada hasilnya.
 */
function matchesToRecord(matches: Match[], now: string): Match[] {
  const today = todayInJakarta(new Date(now));
  const started = (match: Match) =>
    Date.parse(match.matchDate) <= Date.parse(now);
  return matches
    .filter(
      (match) =>
        match.status !== "cancelled" &&
        (todayInJakarta(new Date(match.matchDate)) === today ||
          match.status === "live" ||
          (match.status === "scheduled" && started(match))),
    )
    .sort(
      (a, b) => Date.parse(a.matchDate) - Date.parse(b.matchDate) || a.id - b.id,
    );
}

const ACTION = {
  scheduled: "Isi skor",
  live: "Ubah skor",
  finished: "Koreksi",
} as const;

/** Panel admin di beranda: pilih laga atau dua tim, lalu skor dan pencetak gol. */
export function QuickScore({
  initialMatches,
  teams,
  players,
  transfers,
  initialGoals,
  now,
}: {
  initialMatches: AdminMatch[];
  teams: Team[];
  players: SquadPlayer[];
  transfers: Transfer[];
  initialGoals: MatchGoal[];
  /** Waktu server saat halaman dibuka, ISO 8601. */
  now: string;
}) {
  const router = useRouter();
  const [matches, setMatches] = useState<Match[]>(initialMatches);
  const [goals, setGoals] = useState(initialGoals);
  const [step, setStep] = useState<Step>({ kind: "pick" });
  const [message, setMessage] = useState("");
  const [home, setHome] = useState("");
  const [away, setAway] = useState("");
  const [teamError, setTeamError] = useState("");
  /** Laga baru yang sudah dibuat tetapi skornya gagal tersimpan; dipakai ulang saat mencoba lagi. */
  const createdId = useRef<number | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const list = matchesToRecord(matches, now);
  const todayVenue =
    list.find(
      (match) =>
        match.venue && todayInJakarta(new Date(match.matchDate)) === todayInJakarta(new Date(now)),
    )?.venue ?? null;

  function backToList(text: string) {
    setStep({ kind: "pick" });
    setMessage(text);
    createdId.current = null;
    headingRef.current?.focus();
  }

  function startNew() {
    const homeTeam = teams.find(({ id }) => String(id) === home);
    const awayTeam = teams.find(({ id }) => String(id) === away);
    if (!homeTeam || !awayTeam) {
      setTeamError("Pilih dua tim yang main.");
      return;
    }
    if (homeTeam.id === awayTeam.id) {
      setTeamError("Pilih dua tim yang berbeda.");
      return;
    }
    setTeamError("");
    setMessage("");
    // Jam mulai dicatat sebagai menit ini, WIB.
    const startedAt = `${toLocalInput(new Date().toISOString())}:00+07:00`;
    setStep({
      kind: "new",
      match: {
        id: DRAFT_ID,
        homeTeam,
        awayTeam,
        matchDate: startedAt,
        venue: todayVenue,
        status: "scheduled",
        homeScore: null,
        awayScore: null,
      },
    });
  }

  async function saveScore(
    target: Match,
    values: ScoreFormValues,
    matchGoals: GoalInput[],
  ): Promise<SaveResult> {
    let id = target.id;
    if (id === DRAFT_ID) {
      if (createdId.current === null) {
        const created = await sendAdmin<{ match: AdminMatch }>(
          "POST",
          "pertandingan",
          {
            homeTeamId: String(target.homeTeam.id),
            awayTeamId: String(target.awayTeam.id),
            matchDate: toLocalInput(target.matchDate),
            venue: target.venue ?? "",
            status: "scheduled",
            notes: "",
          },
        );
        if (!created.ok) return created.failure;
        const createdMatch = created.data.match;
        createdId.current = createdMatch.id;
        // Laga sudah ada di server; tampilkan di daftar walau skornya gagal tersimpan.
        setMatches((current) => [...current, createdMatch]);
      }
      id = createdId.current;
    }
    const result = await sendAdmin<{ match: Match; goals: MatchGoal[] }>(
      "PUT",
      `pertandingan/${id}/skor`,
      { ...values, goals: matchGoals },
    );
    if (!result.ok) return result.failure;
    const saved = { ...target, ...result.data.match, id };
    setGoals((current) => [
      ...current.filter(({ matchId }) => matchId !== id),
      ...result.data.goals,
    ]);
    setMatches((current) => [
      ...current.filter((match) => match.id !== id),
      saved,
    ]);
    router.refresh();
    backToList(`Tersimpan. ${matchName(saved)}: ${matchOutcome(saved)}.`);
    return null;
  }

  const editing =
    step.kind === "existing"
      ? (matches.find(({ id }) => id === step.id) ?? null)
      : step.kind === "new"
        ? step.match
        : null;

  return (
    <section
      aria-labelledby="judul-panel-admin"
      className="border-b-2 border-navy bg-white"
    >
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2
            id="judul-panel-admin"
            ref={headingRef}
            tabIndex={-1}
            className="title-section"
          >
            Catat laga
          </h2>
          <Link
            href="/admin/pertandingan"
            className="inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4"
          >
            Semua jadwal laga
          </Link>
        </div>
        <p className="mt-1 text-muted">
          Hanya admin yang melihat panel ini.
        </p>
        <p aria-live="polite" className="mt-2 min-h-6 font-semibold text-navy">
          {message}
        </p>

        {editing ? (
          <div className="mt-2">
            <ScoreForm
              key={`${step.kind}-${editing.id}`}
              match={editing}
              teams={teams}
              matches={
                step.kind === "new" ? [...matches, editing] : matches
              }
              now={new Date().toISOString()}
              players={players}
              transfers={transfers}
              goals={goals.filter(({ matchId }) => matchId === editing.id)}
              onSave={(values, matchGoals) =>
                saveScore(editing, values, matchGoals)
              }
              onCancel={() => backToList("")}
            />
          </div>
        ) : (
          <div className="mt-2 grid gap-x-10 gap-y-8 lg:grid-cols-[3fr_2fr]">
            <div>
              <h3 className="font-semibold">Perlu dicatat</h3>
              {list.length > 0 ? (
                <ul className="mt-2 border-t border-line">
                  {list.map((match) => {
                    const outcome = matchOutcome(match);
                    return (
                      <li
                        key={match.id}
                        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line py-3"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold">
                            {outcome ?? matchName(match)}
                          </p>
                          <p className="text-sm text-muted">
                            {formatShortDay(match.matchDate)},{" "}
                            {formatTime(match.matchDate)} WIB.{" "}
                            {MATCH_STATUS_LABEL[match.status]}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setMessage("");
                            setStep({ kind: "existing", id: match.id });
                          }}
                          aria-label={`${ACTION[match.status as keyof typeof ACTION]} ${matchName(match)}`}
                          className={
                            match.status === "finished"
                              ? secondaryButton
                              : primaryButton
                          }
                        >
                          {ACTION[match.status as keyof typeof ACTION]}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-2 border-y border-line py-4 text-muted">
                  Tidak ada laga terjadwal hari ini. Pilih dua tim di samping
                  untuk mencatat laga baru.
                </p>
              )}
            </div>

            <form
              aria-labelledby="judul-laga-baru"
              onSubmit={(event) => {
                event.preventDefault();
                startNew();
              }}
            >
              <h3 id="judul-laga-baru" className="font-semibold">
                Laga baru, tanpa jadwal
              </h3>
              <p className="text-sm text-muted">
                Pilih tim yang main. Jam mulainya dicatat saat Anda menekan Lanjut isi skor.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-4">
                {(
                  [
                    ["homeTeamId", "Tim pertama", home, setHome],
                    ["awayTeamId", "Tim kedua", away, setAway],
                  ] as const
                ).map(([name, label, value, set]) => (
                  <Field
                    key={name}
                    name={name}
                    label={label}
                    error={
                      teamError && (name === "awayTeamId" || !value)
                        ? teamError
                        : undefined
                    }
                  >
                    {(props) => (
                      <select
                        {...props}
                        value={value}
                        onChange={(event) => set(event.target.value)}
                      >
                        <option value="">Pilih tim</option>
                        {teams.map((team) => (
                          <option key={team.id} value={team.id}>
                            {team.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </Field>
                ))}
              </div>
              <button type="submit" className={`${primaryButton} mt-4`}>
                Lanjut isi skor
              </button>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
