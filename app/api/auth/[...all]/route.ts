import { getAuth } from "@/lib/auth";

/** Masuk, keluar, dan baca sesi; alamatnya ditentukan Better Auth. */
const handler = (request: Request) => getAuth().handler(request);

export { handler as GET, handler as POST };
