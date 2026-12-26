import { prisma } from "@/lib/prisma";

export async function GET() {
  const memories = await prisma.memory.findMany({
    where: { isPublic: true, latitude: { not: null }, longitude: { not: null } },
    select: { id: true, title: true, note: true, location: true, mood: true, latitude: true, longitude: true, happenedAt: true },
    orderBy: { happenedAt: "desc" },
    take: 500,
  });
  return Response.json({ memories }, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } });
}
