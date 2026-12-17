"use client";

import { useState } from "react";

import { Field } from "@/components/admin/field";
import { BILL_SCOPE_LABEL } from "@/lib/bill-form";
import { formatTime } from "@/lib/format";
import { groupByDay } from "@/lib/match-groups";
import type { Match } from "@/lib/types";

/** Kaitan tagihan: satu musim penuh, atau satu pertandingan tertentu. */
export function BillScopeField({
  matches,
  initialScope,
  initialMatchId,
  error,
}: {
  matches: Match[];
  initialScope: string;
  initialMatchId: string;
  error?: string;
}) {
  const [scope, setScope] = useState(initialScope);
  const hasMatches = matches.length > 0;

  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 font-semibold">Untuk</legend>
      <div className="flex flex-wrap gap-x-6">
        {Object.entries(BILL_SCOPE_LABEL).map(([value, label]) => {
          const isDisabled = value === "match" && !hasMatches;
          return (
            <label
              key={value}
              className={`flex min-h-11 items-center gap-2 ${isDisabled ? "cursor-not-allowed text-muted" : "cursor-pointer"}`}
            >
              <input
                type="radio"
                name="scope"
                value={value}
                checked={scope === value}
                disabled={isDisabled}
                onChange={() => setScope(value)}
                className="size-5 accent-navy"
              />
              {label}
            </label>
          );
        })}
      </div>
      {hasMatches ? null : (
        <p className="text-sm text-muted">
          Belum ada pertandingan di musim ini.
        </p>
      )}
      {scope === "match" ? (
        <div className="mt-2">
          <Field name="matchId" label="Pertandingan" error={error}>
            {(props) => (
              <select {...props} defaultValue={initialMatchId}>
                <option value="">Pilih pertandingan</option>
                {groupByDay(matches).map((day) => (
                  <optgroup key={day.label} label={day.label}>
                    {day.matches.map((match) => (
                      <option key={match.id} value={match.id}>
                        {formatTime(match.matchDate)} {match.homeTeam.name}{" "}
                        lawan {match.awayTeam.name}
                        {match.status === "cancelled" ? " (batal)" : ""}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            )}
          </Field>
        </div>
      ) : null}
    </fieldset>
  );
}
