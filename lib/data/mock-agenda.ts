import type { AgendaItem } from "@/lib/types";

/** Contoh kegiatan, dihitung dari hari ini supaya selalu ada yang akan datang. */
export function mockAgendaItems(today: string): AgendaItem[] {
  const at = (days: number, time: string) => {
    const date = new Date(`${today}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return `${date.toISOString().slice(0, 10)}T${time}:00+07:00`;
  };
  return [
    {
      id: 1,
      title: "Latihan contoh",
      description: null,
      category: "training",
      startAt: at(0, "19:30"),
      endAt: at(0, "21:00"),
      location: "Lapangan contoh",
    },
    {
      id: 2,
      title: "Kumpul tim contoh",
      description: "Bahas susunan pemain",
      category: "meeting",
      startAt: at(5, "20:00"),
      endAt: null,
      location: "Tempat contoh",
    },
    {
      id: 3,
      title: "Penutupan musim contoh",
      description: null,
      category: "event",
      startAt: at(45, "16:00"),
      endAt: at(45, "21:00"),
      location: null,
    },
  ];
}
