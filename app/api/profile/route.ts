import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const [user, memoryCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, name: true, email: true, username: true, image: true, bio: true, location: true, createdAt: true },
    }),
    prisma.memory.count({ where: { userId: session.user.id } }),
  ]);
  if (!user) return Response.json({ error: "Profile not found." }, { status: 404 });
  return Response.json({ profile: user, stats: { memories: memoryCount } });
}

export async function PATCH(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let body: { name?: unknown; username?: unknown; bio?: unknown; location?: unknown; image?: unknown };
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON body." }, { status: 400 }); }

  const name = typeof body.name === "string" ? body.name.trim() : undefined;
  const username = typeof body.username === "string" ? body.username.trim().toLowerCase().replace(/^@/, "") : undefined;
  const bio = typeof body.bio === "string" ? body.bio.trim() : undefined;
  const location = typeof body.location === "string" ? body.location.trim() : undefined;

  if (name !== undefined && (name.length < 2 || name.length > 60)) return Response.json({ error: "Name must be between 2 and 60 characters." }, { status: 400 });
  if (username !== undefined && username && !/^[a-z0-9_]{3,24}$/.test(username)) return Response.json({ error: "Username must be 3–24 characters using letters, numbers or underscores." }, { status: 400 });
  if (bio !== undefined && bio.length > 180 || location !== undefined && location.length > 80) return Response.json({ error: "Bio or location is too long." }, { status: 400 });

  let image: string | null | undefined;
  if (Object.prototype.hasOwnProperty.call(body, "image")) {
    if (body.image === null || body.image === "") {
      image = null;
    } else if (typeof body.image === "string") {
      image = body.image;
      // Profile avatars are resized in the browser and stored as compact JPEG data URLs.
      if (image.length > 1_000_000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image)) {
        return Response.json({ error: "Profile photo must be a JPEG image smaller than 750 KB after processing." }, { status: 400 });
      }
    } else {
      return Response.json({ error: "Invalid profile photo." }, { status: 400 });
    }
  }

  try {
    const data = {
      ...(name !== undefined ? { name } : {}),
      ...(username !== undefined ? { username: username || null } : {}),
      ...(bio !== undefined ? { bio: bio || null } : {}),
      ...(location !== undefined ? { location: location || null } : {}),
      ...(image !== undefined ? { image } : {}),
    };
    if (!Object.keys(data).length) return Response.json({ error: "No profile changes were provided." }, { status: 400 });

    const profile = await prisma.user.update({
      where: { id: session.user.id },
      data,
      select: { id: true, name: true, email: true, username: true, image: true, bio: true, location: true, createdAt: true },
    });
    return Response.json({ profile });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "That username is already taken." }, { status: 409 });
    }
    console.error("LUMO profile update failed", error);
    return Response.json({ error: "Unable to update your profile right now." }, { status: 500 });
  }
}
