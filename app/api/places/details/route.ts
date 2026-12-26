import { NextRequest } from "next/server";

export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  const placeId = request.nextUrl.searchParams.get("placeId")?.trim() ?? "";
  if (!placeId || placeId.length > 255) return Response.json({ error: "A valid place selection is required." }, { status: 400 });
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return Response.json({ error: "Global place search is not configured yet." }, { status: 503 });
  const response = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, { headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "id,displayName,formattedAddress,location,primaryType,types" }, cache: "no-store" });
  if (!response.ok) return Response.json({ error: "Unable to retrieve this place's map location." }, { status: 502 });
  const place = await response.json();
  if (!Number.isFinite(place.location?.latitude) || !Number.isFinite(place.location?.longitude)) return Response.json({ error: "This place has no mappable coordinates." }, { status: 404 });
  return Response.json({ place: { placeId: place.id, name: place.displayName?.text ?? "", address: place.formattedAddress ?? "", latitude: place.location.latitude, longitude: place.location.longitude, primaryType: place.primaryType ?? null, types: place.types ?? [] } });
}
