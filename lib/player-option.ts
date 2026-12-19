/** Pemain yang bisa dipilih untuk disambungkan ke akun. */
export type ClaimablePlayer = {
  id: number;
  name: string;
  /** Tim liga saat ini; kosong untuk pemain umum. */
  teamName: string | null;
};

/** Teks pilihan pemain: nama, ditambah tim liga bila ada sebagai pembeda. */
export const playerOptionLabel = (player: ClaimablePlayer) =>
  player.teamName ? `${player.name} (${player.teamName})` : player.name;
