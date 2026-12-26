import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const memories = await prisma.memory.findMany({
    where: { userId: session.user.id },
    orderBy: [{ happenedAt: "desc" }, { createdAt: "desc" }],
    take: 100,
  });
  return Response.json({ memories });
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let body: { title?: unknown; note?: unknown; location?: unknown; mood?: unknown; happenedAt?: unknown; latitude?: unknown; longitude?: unknown; placeId?: unknown; placeType?: unknown; isPublic?: unknown };
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON body." }, { status: 400 }); }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const note = typeof body.note === "string" ? body.note.trim() : "";
  const location = typeof body.location === "string" ? body.location.trim() : "";
  const mood = typeof body.mood === "string" ? body.mood.trim() : "";
  const happenedAt = typeof body.happenedAt === "string" ? new Date(body.happenedAt) : new Date();
  const latitude = body.latitude === null || body.latitude === undefined ? null : Number(body.latitude);
  const longitude = body.longitude === null || body.longitude === undefined ? null : Number(body.longitude);
  const placeId = typeof body.placeId === "string" ? body.placeId.trim() : "";
  const placeType = typeof body.placeType === "string" ? body.placeType.trim() : "";
  const isPublic = body.isPublic === true;

  if (!title || title.length > 100) return Response.json({ error: "Give this memory a title (up to 100 characters)." }, { status: 400 });
  if (note.length > 1000 || location.length > 120 || mood.length > 32 || placeId.length > 255 || placeType.length > 80) return Response.json({ error: "One of the memory fields is too long." }, { status: 400 });
  if ((latitude === null) !== (longitude === null) || latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) || longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)) return Response.json({ error: "Choose a valid map pin." }, { status: 400 });
  if (isPublic && latitude === null) return Response.json({ error: "Add a map pin before sharing this memory." }, { status: 400 });
  if (Number.isNaN(happenedAt.getTime()) || happenedAt.getTime() > Date.now() + 86400000) return Response.json({ error: "Choose a valid memory date." }, { status: 400 });

  const memory = await prisma.memory.create({
    data: { userId: session.user.id, title, note: note || null, location: location || null, placeId: placeId || null, placeType: placeType || null, mood: mood || null, happenedAt, latitude, longitude, isPublic },
  });
  return Response.json({ memory }, { status: 201 });
}
